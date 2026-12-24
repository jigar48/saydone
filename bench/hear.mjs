// Runs the app's own hearing step on the test sound, outside the browser.   node bench/hear.mjs <list.json> <out.json> [part/parts]
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import * as ort from "onnxruntime-web";
import { makeEar } from "../src/hear/ear.ts";
import { Splitter } from "../src/hear/split.ts";
const [, , list, out, part = "0/1"] = process.argv,
  [p, of] = part.split("/").map(Number),
  dir = new URL("../public/models/speech/", import.meta.url);
ort.env.wasm.numThreads = 1;
const model = Buffer.concat(
  readdirSync(dir)
    .filter((f) => f.startsWith("model.bin"))
    .sort()
    .map((f) => readFileSync(new URL(f, dir))),
);
const ear = await makeEar(
    ort,
    model,
    JSON.parse(readFileSync(new URL("pieces.json", dir))),
    readFileSync(new URL("words.txt", dir), "utf8"),
  ),
  done = {};
for (const [i, file] of JSON.parse(readFileSync(list)).entries()) {
  if (i % of !== p) continue;
  const raw = execFileSync("ffmpeg", ["-loglevel", "error", "-i", file, "-f", "f32le", "-ar", "16000", "-ac", "1", "-"], {
      maxBuffer: 1e9,
    }),
    sound = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
  const t = performance.now(),
    split = new Splitter(),
    words = [];
  for (const piece of [...split.add(sound), ...split.end()]) words.push(...(await ear(piece.sound, piece.at)));
  done[file] = { s: (performance.now() - t) / 1000, d: sound.length / 16000, text: words.map((w) => w.t).join(" "), words };
}
writeFileSync(out, JSON.stringify(done));
