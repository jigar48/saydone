// Turns the marked notes into training samples, using the app's own way of tidying words.   node train/samples.mjs <out.jsonl>
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tokens } from "../src/read/tokens.ts";
const here = new URL("./", import.meta.url),
  TAGS = "-cpdhmqaerfgkxnu",
  out = [];
let bad = 0;
/** One marked note: its words, and for each word the mark, the clause letter and where things begin. */
export function parse(block) {
  const lines = block.split("\n"),
    id = lines.shift().replace(/^#\s*/, "").split("|")[0].trim(),
    words = [];
  let job = 1;
  for (const line of lines) {
    if (!line.trim()) continue;
    if (/^-{3,}\s*$/.test(line)) {
      job = 1;
      continue;
    }
    const m = /^([wbt$o]) (.+)$/.exec(line.trim());
    if (!m) {
      bad++;
      continue;
    }
    let mark = "-",
      begin = 0,
      clause = 1;
    // A mark next to other letters ("[n I]'ll") still belongs to the whole word.
    for (const bit of m[2]
      .replace(/\[(\w) /g, " \u0001$1")
      .replace(/\]/g, "\u0002")
      .split(/\s+/)
      .filter(Boolean)) {
      let w = bit;
      if (w.startsWith("\u0001")) {
        mark = w[1];
        if (!TAGS.includes(mark)) {
          bad++;
          mark = "-";
        }
        begin = 1;
        w = w.slice(2);
      }
      const ends = w.includes("\u0002");
      w = w.replace(/[\u0001\u0002]/g, "");
      if (w) {
        words.push({ t: w, tag: TAGS.indexOf(mark), b: begin, c: "wbt$o".indexOf(m[1]), cb: clause, j: job });
        begin = clause = job = 0;
      }
      if (ends) mark = "-";
    }
  }
  return { id, words };
}
/** The same words after tidying (no "um", no stutters), with their marks. */
export function sample({ id, words }) {
  const t = tokens(words.map((w, i) => ({ t: w.t, s: i * 0.3, e: i * 0.3 + 0.25, p: 1 })));
  let last = -1;
  const row = t.map((x) => {
    const between = words.slice(last + 1, x.i + 1),
      w = words[x.i],
      again = x.i === last;
    last = x.i;
    return {
      w: x.w,
      cap: x.cap ? 1 : 0,
      end: x.end,
      tag: w.tag,
      b: !again && between.some((y) => y.b && y.tag === w.tag) ? 1 : 0,
      c: w.c,
      cb: between.some((y) => y.cb) ? 1 : 0,
      j: between.some((y) => y.j) ? 1 : 0,
    };
  });
  return { id, row };
}
if (process.argv[1]?.endsWith("samples.mjs")) {
  for (const f of readdirSync(here)
    .filter((f) => /^[a-z]\.txt$/.test(f))
    .sort())
    for (const b of readFileSync(new URL(f, here), "utf8").split(/\n(?=# )/)) if (b.trim()) out.push(sample(parse(b.trim())));
  writeFileSync(process.argv[2], out.map((x) => JSON.stringify(x)).join("\n"));
  const count = {};
  for (const s of out) for (const x of s.row) if (x.b) count[TAGS[x.tag]] = (count[TAGS[x.tag]] ?? 0) + 1;
  console.log(
    out.length,
    "notes",
    out.reduce((n, s) => n + s.row.length, 0),
    "words, marks",
    count,
    "lines not understood",
    bad,
  );
}
