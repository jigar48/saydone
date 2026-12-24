// Runs the picking-out step and marks it.   node bench/read.mjs tune [--words | --heard file.json] [--show] [--only id]
import { readFileSync } from "node:fs";
import * as ort from "onnxruntime-web";
import { makeMarker, KINDS, TAGS } from "../src/read/marks.ts";
import { readNote } from "../src/read/note.ts";
import { tokens } from "../src/read/tokens.ts";
import { FIELDS, scoreNote, table, tally } from "./score.mjs";
const set = process.argv[2],
  arg = (k) => process.argv.includes(k) && (process.argv[process.argv.indexOf(k) + 1] ?? true),
  dir = new URL("../public/models/language/", import.meta.url),
  only = arg("--only");
const notes = JSON.parse(readFileSync(new URL(`${set}/notes.json`, import.meta.url))).filter((n) => !only || n.id.startsWith(only)),
  heardFile = arg("--heard"),
  heard = heardFile ? JSON.parse(readFileSync(heardFile)) : null;
ort.env.wasm.numThreads = 1;
const mark = await makeMarker(
    ort,
    readFileSync(arg("--model") || new URL("model.bin", dir)),
    readFileSync(new URL("vocab.txt", dir), "utf8"),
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
  const jobs = await readNote(words, n.recorded, mark),
    s = scoreNote(n, jobs);
  scored.push(s);
  if (process.argv.includes("--show")) {
    console.log(`\n## ${n.id} ${n.recorded}\n${words.map((x) => x.t).join(" ")}`);
    if (only) {
      const t = tokens(words),
        m = await mark(t),
        top = (v) => v.indexOf(Math.max(...v));
      console.log(
        t
          .map(
            (x, i) =>
              `${m[i].job > 0.5 ? "\n=====" : ""}${m[i].clause > 0.5 ? `\n  ${KINDS[top(m[i].kind)]}: ` : ""}${top(m[i].tag) ? `[${TAGS[top(m[i].tag)]} ${x.raw}]` : x.raw}${x.end}`,
          )
          .join(" "),
      );
    }
    for (const f of FIELDS)
      for (const r of s.fields[f])
        if (r[0] !== "correct") console.log(`  ${r[0].toUpperCase().padEnd(8)} ${f}: ${r[1] ?? "-"} => ${r[2] ?? "-"}`);
    for (const m of s.money) if (m[0] !== "correct") console.log("  TOTAL", ...m);
  }
}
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
