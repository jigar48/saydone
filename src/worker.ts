// The AI runs here, away from the page, so the page never freezes. Sound comes in; words and filled-in jobs go out.
import * as ort from "onnxruntime-web/wasm";
import { makeEar } from "./hear/ear.ts";
import { Splitter } from "./hear/split.ts";
import { makeMind, makeSorter } from "./read/mind.ts";
import { readNote } from "./read/note.ts";
import type { Weights } from "./read/sorter.ts";
import type { Job, Word } from "./types.ts";

export type ToWorker =
  | { do: "load"; base: string }
  | { do: "sound"; note: number; sound: Float32Array }
  | { do: "end"; note: number }
  | { do: "start"; note: number; recorded: string }
  | { do: "date"; note: number; recorded: string };
export type FromWorker =
  | { is: "loading"; done: number; all: number }
  | { is: "ready" }
  | { is: "words"; note: number; words: Word[]; upTo: number }
  | { is: "jobs"; note: number; jobs: Job[]; final: boolean; seconds: number }
  | { is: "trouble"; note: number; where: "load" | "note"; message: string };

const say = (m: FromWorker) => postMessage(m);
const PARTS = 4,
  SIZE = { speech: 131652171, mind: 34014426, words: 2846066, other: 200000 };
let ear: Awaited<ReturnType<typeof makeEar>>, sort: ReturnType<typeof makeSorter>;

async function load(base: string) {
  const all = Object.values(SIZE).reduce((a, b) => a + b);
  let done = 0,
    told = 0;
  const get = async (path: string): Promise<Uint8Array<ArrayBuffer>> => {
    const r = await fetch(base + path);
    if (!r.ok || !r.body) throw new Error(`Could not get ${path}`);
    const pieces: Uint8Array[] = [];
    for (let reader = r.body.getReader(), next = await reader.read(); !next.done; next = await reader.read()) {
      pieces.push(next.value);
      done += next.value.length;
      if (done - told > 5e5) say({ is: "loading", done: (told = done), all });
    }
    const out = new Uint8Array(pieces.reduce((n, p) => n + p.length, 0));
    let at = 0;
    for (const p of pieces) {
      out.set(p, at);
      at += p.length;
    }
    return out;
  };
  const text = async (path: string) => new TextDecoder().decode(await get(path)),
    json = async <T>(path: string) => JSON.parse(await text(path)) as T;
  ort.env.wasm.wasmPaths = `${base}engine/`;
  ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, Math.max(1, navigator.hardwareConcurrency - 1 || 1)) : 1;
  const model = new Uint8Array(SIZE.speech);
  let at = 0;
  for (let i = 0; i < PARTS; i++) {
    const part = await get(`models/speech/model.bin.${i}`);
    model.set(part, at);
    at += part.length;
  }
  ear = await makeEar(ort, model, await json("models/speech/pieces.json"), await text("models/speech/words.txt"));
  const mind = await makeMind(ort, await get("models/language/model.bin"), await text("models/language/vocab.txt"));
  const weights: Weights = {
    ...(await json<Weights>("models/language/sorter.json")),
    data: new Int8Array((await get("models/language/sorter.bin")).buffer),
  };
  // The same sentence is looked at again each time more words arrive, so remember it.
  const seen = new Map<string, Float32Array>();
  sort = makeSorter(async (s) => {
    const kept = seen.get(s) ?? (await mind(s));
    seen.set(s, kept);
    return kept;
  }, weights);
  say({ is: "ready" });
}

let note = 0,
  recorded = "",
  words: Word[] = [],
  splitter = new Splitter(),
  heard = 0,
  seconds = 0;

async function hear(pieces: { sound: Float32Array; at: number }[], final: boolean) {
  const mine = note,
    began = performance.now();
  for (const p of pieces) {
    const more = await ear(p.sound, p.at);
    if (mine !== note) return;
    words.push(...more);
    heard = p.at + p.sound.length / 16000;
    say({ is: "words", note, words: more, upTo: heard });
    if (!(final && p === pieces[pieces.length - 1])) await read(false);
  }
  seconds += (performance.now() - began) / 1000;
  if (final) await read(true);
}
async function read(final: boolean) {
  const mine = note,
    began = performance.now(),
    jobs = await readNote(words, recorded, sort);
  if (final) seconds += (performance.now() - began) / 1000;
  if (mine === note) say({ is: "jobs", note, jobs, final, seconds });
}

// One thing at a time, in the order it was asked.
let queue: Promise<unknown> = Promise.resolve();
self.onmessage = ({ data }: MessageEvent<ToWorker>) => {
  if (data.do === "start") note = data.note; // At once, so work on an older note stops.
  queue = queue
    .then(async () => {
      if (data.do === "load") return load(data.base);
      if (data.note !== note) return;
      if (data.do === "start") {
        words = [];
        splitter = new Splitter();
        heard = seconds = 0;
        recorded = data.recorded;
      } else if (data.do === "sound") await hear(splitter.add(data.sound), false);
      else if (data.do === "end") await hear(splitter.end(), true);
      else {
        recorded = data.recorded;
        await read(true);
      }
    })
    .catch((e: unknown) =>
      say({ is: "trouble", note, where: data.do === "load" ? "load" : "note", message: e instanceof Error ? e.message : String(e) }),
    );
};
