// Checks that a set of notes follows GUIDE.md, without printing what is in it.   node bench/check.mjs tune
import { readFileSync } from "node:fs";
const set = process.argv[2],
  notes = JSON.parse(readFileSync(new URL(`./${set}/notes.json`, import.meta.url)));
const bad = [],
  say = (n, m) => bad.push(`${n.id}: ${m}`),
  iso = /^\d{4}-\d\d-\d\d$/;
const groups = ["clear", "noise", "accent", "fast", "pauses", "corrections", "missing", "several", "numbers", "nothing"];
const ids = new Set();
for (const n of notes) {
  if (ids.has(n.id)) say(n, "id used twice");
  ids.add(n.id);
  if (!groups.includes(n.group)) say(n, "unknown group");
  if (!iso.test(n.recorded)) say(n, "recorded date");
  const text = n.say.replace(/\[pause [\d.]+\]/g, " ");
  if (/[\d£$€%&\[\]*()]/.test(text)) say(n, "digits or symbols in say");
  const words = ` ${text.toLowerCase().replace(/[^a-z']+/g, " ")} `;
  if ((n.group === "nothing") !== (n.jobs.length === 0)) say(n, "jobs and group disagree");
  if (n.group === "several" && n.jobs.length < 2) say(n, "needs two jobs");
  for (const j of n.jobs) {
    for (const k of ["customer", "place"])
      if (j[k] !== null && !(Array.isArray(j[k]) && j[k].length)) say(n, `${k} must be a list or null`);
    if (j.date !== null && !iso.test(j.date)) say(n, "date");
    for (const k of ["hours", "rate", "fixed", "tax"])
      if (j[k] !== null && typeof j[k] !== "number") say(n, `${k} must be a number or null`);
    if (![null, "GBP", "USD", "EUR"].includes(j.currency)) say(n, "currency");
    for (const k of ["work", "problems", "parts", "tasks", "fees", "optional"]) {
      if (!Array.isArray(j[k])) {
        say(n, `${k} must be a list`);
        continue;
      }
      for (const i of j[k])
        for (const need of i.need ?? [say(n, `${k} item without need`)].filter(Boolean))
          if (!need.split("|").some((w) => words.includes(` ${w}`))) say(n, `${k}: "${need}" is not in the words`);
    }
    for (const p of j.parts ?? [])
      if (typeof p.each !== "boolean" || [p.qty, p.price].some((v) => v !== null && typeof v !== "number")) say(n, "part");
    for (const t of j.tasks ?? []) if (t.who === undefined || t.due === undefined) say(n, "task needs who and due");
  }
}
const count = Object.fromEntries(groups.map((g) => [g, notes.filter((n) => n.group === g).length]));
console.log(
  notes.length,
  "notes",
  JSON.stringify(count),
  "average words",
  Math.round(notes.reduce((s, n) => s + n.say.split(/\s+/).length, 0) / notes.length),
);
console.log(bad.length ? bad.join("\n") : "all fine");
process.exitCode = bad.length ? 1 : 0;
