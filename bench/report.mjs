// Marks what the app made of a set and writes the report.   node bench/report.mjs tune|final [heard.json] [--dry]
import { readFileSync, writeFileSync } from "node:fs";
import { FIELDS, scoreNote, tally } from "./score.mjs";
// Add --as <name> to write the report under another name.
const set = process.argv[2],
  from = process.argv[3]?.endsWith(".json") ? process.argv[3] : new URL(`../reports/${set}-heard.json`, import.meta.url);
const as = process.argv.includes("--as") ? process.argv[process.argv.indexOf("--as") + 1] : set;
const run = JSON.parse(readFileSync(from)),
  notes = JSON.parse(readFileSync(new URL(`${set}/notes.json`, import.meta.url))).filter((n) => run.notes[n.id]);
const info = (id) => JSON.parse(readFileSync(new URL(`${set}/audio/${id}.json`, import.meta.url)));

// Word errors: wrong, missing and extra words, after writing numbers, titles and spelling of "okay" one way.
const ONES =
    "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(
      " ",
    ),
  TENS = "- - twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
const spell = (n) =>
  n < 20
    ? ONES[n]
    : n < 100
      ? TENS[Math.floor(n / 10)] + (n % 10 ? ` ${ONES[n % 10]}` : "")
      : n < 1000
        ? `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` ${spell(n % 100)}` : ""}`
        : `${spell(Math.floor(n / 1000))} thousand${n % 1000 ? ` ${spell(n % 1000)}` : ""}`;
const SAME = {
  mrs: "missus",
  misses: "missus",
  mr: "mister",
  dr: "doctor",
  st: "saint",
  okay: "ok",
  grey: "gray",
  colour: "color",
  labour: "labor",
  metres: "meters",
  metre: "meter",
  litres: "liters",
  tyres: "tires",
  centre: "center",
};
const plain = (s) =>
  s
    .replace(/\[pause [\d.]+\]/g, " ")
    .toLowerCase()
    .replace(/[’]/g, "'")
    .replace(/(\d),(?=\d{3})/g, "$1")
    .replace(/\d+/g, (d) => ` ${spell(Number(d))} `)
    .replace(/-/g, " ")
    .replace(/[^a-z' ]/g, " ")
    .replace(/'/g, "")
    .split(/\s+/)
    .filter((w) => w && !["um", "uh", "er", "erm", "ah", "mm", "hmm", "and"].includes(w))
    .map((w) => SAME[w] ?? w);
function apart(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  a.forEach((x, i) => {
    const next = [i + 1];
    b.forEach((y, j) => next.push(Math.min(next[j] + 1, row[j + 1] + 1, row[j] + (x === y ? 0 : 1))));
    row = next;
  });
  return row[b.length];
}

const marked = notes.map((n) => {
  const got = run.notes[n.id],
    said = plain(n.say);
  return {
    ...scoreNote(n, got.jobs),
    id: n.id,
    group: n.group ?? n.id.replace(/-\d+$/, ""),
    voice: info(n.id).voice,
    words: said.length,
    errors: apart(said, plain(got.words.map((w) => w.t).join(" "))),
    seconds: got.seconds,
    length: got.length,
  };
});
const NAMES = {
  customer: "Customer",
  place: "Place",
  date: "Date",
  hours: "Hours",
  work: "Work done",
  problems: "Problems found",
  parts: "Parts used",
  quantity: "Part quantity",
  price: "Part price",
  tasks: "Task",
  who: "Task: who",
  due: "Task: by when",
  rate: "Price per hour",
  fixed: "Fixed price",
  fees: "Other charges",
  tax: "Tax rate",
  currency: "Currency",
};
const pct = (a, b) => (b ? `${Math.round((100 * a) / b)}%` : "-"),
  sum = (l, f) => l.reduce((s, x) => s + f(x), 0),
  flags = (rows, kinds) => {
    const r = rows.filter((x) => kinds.includes(x[0]));
    return `${r.filter((x) => x[3]).length} of ${r.length}`;
  };
const line = (name, rows) => {
  const c = tally(rows),
    all = c.correct + c.wrong + c.missed;
  return `| ${name} | ${all} | ${c.correct} (${pct(c.correct, all)}) | ${c.wrong} | ${c.missed} | ${c.invented} | ${flags(rows, ["wrong", "invented"])} | ${flags(rows, ["correct"])} |`;
};
const every = marked.flatMap((m) => FIELDS.flatMap((f) => m.fields[f])),
  money = marked.flatMap((m) => m.money),
  wer = (l) => `${((100 * sum(l, (m) => m.errors)) / sum(l, (m) => m.words)).toFixed(1)}%`;
const times = marked.map((m) => m.seconds).sort((a, b) => a - b),
  groups = [...new Set(marked.map((m) => m.group))],
  KIND = {
    clear: "Clear speech",
    noise: "Background noise",
    accent: "Accents",
    fast: "Fast talking",
    pauses: "Pauses and “um”",
    corrections: "Corrections",
    missing: "Details left out",
    several: "Several jobs",
    numbers: "Similar-sounding numbers",
    nothing: "Nothing useful",
  };
const out = [
  `# ${{ final: "First final test, version 1", final2: as.endsWith("v1") ? "The new test notes, with the old version 1" : "Final test, version 2", tune: "Tuning set", more: "Extra practice set" }[set] ?? set}`,
  "",
  `${marked.length} notes, ${Math.round(sum(marked, (m) => m.length) / 60)} minutes of computer-made speech. ${run.machine}, Chromium ${run.browser}.`,
  "",
  `- Words heard right: **${(100 - (100 * sum(marked, (m) => m.errors)) / sum(marked, (m) => m.words)).toFixed(1)}%** (word error rate ${wer(marked)}, ${sum(marked, (m) => m.words)} words)`,
  `- Time per note: **${times[Math.floor(times.length / 2)].toFixed(1)} s** in the middle, ${times[times.length - 1].toFixed(1)} s at most, for notes of ${(sum(marked, (m) => m.length) / marked.length).toFixed(0)} s on average. Loading the models took ${run.load.toFixed(1)} s.${run.remark ? ` ${run.remark}` : ""}`,
  "",
  "| Field | Said in the notes | Correct | Wrong | Missed | Invented | Wrong or invented, but flagged “please check” | Correct, flagged anyway |",
  "|---|---|---|---|---|---|---|---|",
  ...FIELDS.map((f) =>
    line(
      NAMES[f] ?? f,
      marked.flatMap((m) => m.fields[f]),
    ),
  ),
  line("**All fields**", every),
  line("Invoice total", money),
  "",
  "| Kind of note | Notes | Word error rate | Correct | Wrong | Missed | Invented |",
  "|---|---|---|---|---|---|---|",
  ...groups.map((g) => {
    const l = marked.filter((m) => m.group === g),
      c = tally(l.flatMap((m) => FIELDS.flatMap((f) => m.fields[f]))),
      all = c.correct + c.wrong + c.missed;
    return `| ${KIND[g] ?? g} | ${l.length} | ${wer(l)} | ${c.correct} of ${all}${all ? ` (${pct(c.correct, all)})` : ""} | ${c.wrong} | ${c.missed} | ${c.invented} |`;
  }),
  "",
  "## Every invented detail",
  "",
  "“Invented” means the paper shows something the note did not say in that place. Often the words were spoken but put under the wrong heading, or a misheard part name is counted once as missed and once as invented.",
  "",
  ...marked.flatMap((m) =>
    FIELDS.flatMap((f) =>
      m.fields[f].filter((r) => r[0] === "invented").map((r) => `- ${m.id}, ${NAMES[f] ?? f}: “${r[2]}”${r[3] ? " (flagged)" : ""}`),
    ),
  ),
  "",
  "## Every wrong detail",
  "",
  ...marked.flatMap((m) =>
    FIELDS.flatMap((f) =>
      m.fields[f]
        .filter((r) => r[0] === "wrong")
        .map((r) => `- ${m.id}, ${NAMES[f] ?? f}: said “${String(r[1]).split(",")[0]}”, shown “${r[2]}”${r[3] ? " (flagged)" : ""}`),
    ),
  ),
  "",
].join("\n");
const all = tally(every),
  short = out.split("## Every invented")[0];
if (!process.argv.includes("--dry")) {
  writeFileSync(new URL(`../reports/${as}.md`, import.meta.url), out);
  const numbers = {
    notes: marked.length,
    details: all.correct + all.wrong + all.missed,
    correct: all.correct,
    wrong: all.wrong,
    missed: all.missed,
    invented: all.invented,
    wordErrorRate: wer(marked),
    secondsPerNote: Number(times[Math.floor(times.length / 2)].toFixed(1)),
  };
  writeFileSync(new URL(`../reports/${as}.json`, import.meta.url), JSON.stringify(numbers, null, 2) + "\n");
}
console.log(short);
