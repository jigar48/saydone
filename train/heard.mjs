// Lets the app's own ear listen to the training notes read aloud, and moves the hand-made marks onto the words it heard.
// node train/heard.mjs <audio folder> <out.jsonl> [part/parts]
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import * as ort from "onnxruntime-web";
import { makeEar } from "../src/hear/ear.ts";
import { Splitter } from "../src/hear/split.ts";
import { parse, sample } from "./samples.mjs";

const plain = (w) => w.toLowerCase().replace(/[^a-z0-9]/g, "");
/** How unlike two words are, from 0 to 1. */
function apart(a, b) {
  if (a === b) return 0;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 0; i < a.length; i++) {
    const next = [i + 1];
    for (let j = 0; j < b.length; j++) next.push(Math.min(next[j] + 1, row[j + 1] + 1, row[j] + (a[i] === b[j] ? 0 : 1)));
    row = next;
  }
  return row[b.length] / Math.max(a.length, b.length, 1);
}
/** The heard words with the marks of the words they stand for. */
export function carry(said, heard) {
  const A = said.map((x) => plain(x.t)),
    B = heard.map((x) => plain(x.t)),
    cost = [Float32Array.from({ length: B.length + 1 }, (_, j) => j * 0.75)];
  for (let i = 1; i <= A.length; i++) {
    const r = new Float32Array(B.length + 1);
    r[0] = i * 0.75;
    for (let j = 1; j <= B.length; j++)
      r[j] = Math.min(cost[i - 1][j] + 0.75, r[j - 1] + 0.75, cost[i - 1][j - 1] + 1.4 * apart(A[i - 1], B[j - 1]));
    cost.push(r);
  }
  const pair = Array(B.length).fill(-1);
  for (let i = A.length, j = B.length; i > 0 && j > 0;) {
    if (Math.abs(cost[i][j] - (cost[i - 1][j - 1] + 1.4 * apart(A[i - 1], B[j - 1]))) < 1e-4) pair[--j] = --i;
    else if (Math.abs(cost[i][j] - (cost[i - 1][j] + 0.75)) < 1e-4) i--;
    else j--;
  }
  let last = -1;
  const out = [];
  for (let j = 0; j < B.length; j++) {
    const i = pair[j],
      before = said[Math.max(last, 0)];
    if (i < 0) {
      // An extra word: inside a marked stretch it belongs to it, otherwise it means nothing.
      const next = pair.slice(j + 1).find((x) => x >= 0),
        same =
          last >= 0 &&
          next !== undefined &&
          before.tag &&
          said[next].tag === before.tag &&
          !said.slice(last + 1, next + 1).some((x) => x.b);
      out.push({ t: heard[j].t, tag: same ? before.tag : 0, b: 0, c: before.c, cb: 0, j: 0 });
      continue;
    }
    const gone = said.slice(last + 1, i + 1),
      x = said[i];
    out.push({
      t: heard[j].t,
      tag: x.tag,
      b: gone.some((y) => y.b && y.tag === x.tag) ? 1 : 0,
      c: x.c,
      cb: gone.some((y) => y.cb) ? 1 : 0,
      j: gone.some((y) => y.j) ? 1 : 0,
    });
    last = i;
  }
  if (out[0]) out[0].cb = out[0].j = 1;
  return out;
}
if (process.argv[1]?.endsWith("heard.mjs")) {
  const [, , folder, file, part = "0/1"] = process.argv,
    [p, of] = part.split("/").map(Number),
    dir = new URL("../public/models/speech/", import.meta.url),
    text = (f) => readFileSync(new URL(f, dir), "utf8"),
    out = [];
  ort.env.wasm.numThreads = 1;
  const model = Buffer.concat(
      readdirSync(dir)
        .filter((f) => f.startsWith("model.bin"))
        .sort()
        .map((f) => readFileSync(new URL(f, dir))),
    ),
    ear = await makeEar(ort, model, JSON.parse(text("pieces.json")), text("words.txt"));
  const marked = "abcd"
    .split("")
    .flatMap((f) => readFileSync(new URL(`${f}.txt`, import.meta.url), "utf8").split(/\n(?=# )/))
    .filter((b) => b.trim())
    .map((b) => parse(b.trim()));
  for (const [i, n] of marked.entries()) {
    const f = `${folder}/${n.id}.ogg`;
    if (i % of !== p || !existsSync(f)) continue;
    const raw = execFileSync("ffmpeg", ["-loglevel", "error", "-i", f, "-f", "f32le", "-ar", "16000", "-ac", "1", "-"], { maxBuffer: 1e9 }),
      sound = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)),
      split = new Splitter(),
      heard = [];
    for (const x of [...split.add(sound), ...split.end()]) heard.push(...(await ear(x.sound, x.at)));
    if (heard.length > 5) out.push(JSON.stringify(sample({ id: n.id, words: carry(n.words, heard) })));
  }
  writeFileSync(file, out.join("\n"));
  console.log(out.length, "notes heard");
}
