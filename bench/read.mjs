// Runs the picking-out step and marks it.   node bench/read.mjs tune [--words | --heard file.json] [--show] [--only id]
import { readFileSync, writeFileSync } from "node:fs";
import * as ort from "onnxruntime-web";
import { makeMind, makeSorter } from "../src/read/mind.ts";
import { prepare, readNote } from "../src/read/note.ts";
import { FIELDS, scoreNote, table, tally } from "./score.mjs";
const set = process.argv[2],
  arg = (k) => process.argv.includes(k) && (process.argv[process.argv.indexOf(k) + 1] ?? true),
  dir = new URL("../public/models/language/", import.meta.url),
  only = arg("--only");
const notes = JSON.parse(readFileSync(new URL(`${set}/notes.json`, import.meta.url))).filter((n) => !only || n.id.startsWith(only)),
  heardFile = arg("--heard"),
  heard = heardFile ? JSON.parse(readFileSync(heardFile)) : null;
const cacheFile = `/tmp/saydone-vectors-${set}.json`;
let cache = {};
try {
  cache = JSON.parse(readFileSync(cacheFile));
} catch {}
ort.env.wasm.numThreads = 1;
const mind = await makeMind(ort, readFileSync(new URL("model.bin", dir)), readFileSync(new URL("vocab.txt", dir), "utf8")),
  w = { ...JSON.parse(readFileSync(new URL("sorter.json", dir))), data: new Int8Array(readFileSync(new URL("sorter.bin", dir))) };
const sort = makeSorter(
    async (s) => (cache[s] ? Float32Array.from(cache[s]) : ((cache[s] = Array.from(await mind(s))), Float32Array.from(cache[s]))),
    w,
  ),
  scored = [];
for (const n of notes) {
  let words;
  if (heard) {
    const k = Object.keys(heard).find((f) => f.endsWith(`/${n.id}.ogg`));
    if (!k) continue;
    words = heard[k].words;
  } else {
    let at = 0;
    words = n.say
      .split(/\s+/)
      .filter(Boolean)
      .flatMap((x, i, all) => {
        if (x === "[pause") {
          at += Number(all[i + 1].slice(0, -1));
          return [];
        }
        if (all[i - 1] === "[pause") return [];
        at += 0.3;
        return [{ t: x, s: at - 0.25, e: at, p: 1 }];
      });
  }
  const jobs = await readNote(words, n.recorded, sort),
    s = scoreNote(n, jobs);
  scored.push(s);
  if (process.argv.includes("--show")) {
    console.log(`\n## ${n.id} ${n.recorded}\n${words.map((x) => x.t).join(" ")}`);
    if (only) {
      const p = prepare(words),
        l = await sort(p.clauses.map((c) => c.text));
      p.clauses.forEach((c, i) =>
        console.log(
          "   -",
          Object.entries(l[i])
            .sort((a, b) => b[1] - a[1])
            .slice(0, 2)
            .map(([k, v]) => `${k} ${v.toFixed(2)}`)
            .join(" "),
          "|",
          c.text,
        ),
      );
    }
    for (const f of FIELDS)
      for (const r of s.fields[f])
        if (r[0] !== "correct") console.log(`  ${r[0].toUpperCase().padEnd(8)} ${f}: ${r[1] ?? "-"} => ${r[2] ?? "-"}`);
    for (const m of s.money) if (m[0] !== "correct") console.log("  TOTAL", ...m);
  }
}
writeFileSync(cacheFile, JSON.stringify(cache));
console.log(`\n${scored.length} notes`);
console.log(table(scored));
const all = tally(FIELDS.flatMap((f) => scored.flatMap((s) => s.fields[f])));
console.log(all);
if (process.argv.includes("--flags"))
  for (const f of FIELDS) {
    const c = {};
    for (const s of scored)
      for (const r of s.fields[f])
        if (r[0] !== "missed") {
          const k = r[0] === "correct" ? "right" : "bad";
          c[k] ??= [0, 0];
          c[k][0]++;
          if (r[3]) c[k][1]++;
        }
    console.log(
      f.padEnd(12),
      Object.entries(c)
        .map(([k, [n, a]]) => `${k} ${n}, asked ${a}`)
        .join(" | "),
    );
  }
