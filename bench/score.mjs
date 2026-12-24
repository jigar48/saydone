// Compares what the app filled in with the answers, as set out in GUIDE.md.
//   node bench/score.mjs tune            the app, from sound
//   node bench/score.mjs tune --words    the picking-out step alone, given the exact words
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { invoice } from "../src/invoice.ts";

export const FIELDS = [
  "customer",
  "place",
  "date",
  "hours",
  "work",
  "problems",
  "parts",
  "quantity",
  "price",
  "tasks",
  "who",
  "due",
  "rate",
  "fixed",
  "fees",
  "tax",
  "currency",
];
const LABEL = {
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
const flat = (s) =>
  ` ${String(s)
    .toLowerCase()
    .replace(/['’]s\b/g, "s")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()} `;
const TITLE = / (mr|mrs|miss|ms|mister|missus|misses|the|family|house) /g;
const name = (s) => {
  let t = flat(s);
  for (let i = 0; i < 3; i++) t = t.replace(TITLE, " ");
  return t.replace(/\s+/g, " ");
};
const has = (text, need) => need.every((n) => n.split("|").some((w) => flat(text).includes(` ${w.toLowerCase().replace(/['’]/g, "")}`)));
const one = (list, answer, raw, same) => {
  const got = raw && typeof raw === "object" ? raw.value : raw,
    asked = Boolean(raw?.check);
  if (answer === null || answer === undefined) return void (got !== null && list.push(["invented", null, got, asked]));
  list.push([got === null ? "missed" : same(answer, got) ? "correct" : "wrong", answer, got, asked]);
};
const v = (x) => (x ? x.value : null),
  num = (a, b) => Math.abs(a - b) < 0.005;
const sameName = (a, g) => a.some((x) => name(x) === name(g));
const samePlace = (a, g) =>
  a.some((x) => {
    const n = name(x),
      t = name(g);
    return n === t || (t.includes(n) && t.trim().split(" ").length <= n.trim().split(" ").length + 4);
  });

/** Pairs a list with its answers. One item may cover two answers; an item of more than 25 words covers none. */
function pair(answers, got, text) {
  const fits = (a, g) => flat(text(g)).trim().split(" ").length <= 25 && has(text(g), a.need);
  const taken = new Map(),
    pairs = answers.map((a) => {
      const free = got
        .filter((g) => fits(a, g))
        .sort((x, y) => (taken.get(x) ?? 0) - (taken.get(y) ?? 0) || text(x).length - text(y).length)[0];
      if (free) taken.set(free, (taken.get(free) ?? 0) + 1);
      return [a, free ?? null];
    });
  return { pairs, extra: got.filter((g) => !taken.has(g)) };
}
export function scoreNote(note, jobs) {
  const out = Object.fromEntries(FIELDS.map((f) => [f, []])),
    left = [...jobs],
    money = [];
  const near = (a, j) =>
    (a.customer && j.customer && sameName(a.customer, v(j.customer)) ? 4 : 0) +
    (a.place && j.place && samePlace(a.place, v(j.place)) ? 3 : 0) +
    a.work.filter((w) => j.work.some((g) => has(v(g.text), w.need))).length;
  const pairs = note.jobs.map((a, i) => {
    const best = left.map((j) => [near(a, j) - Math.abs(jobs.indexOf(j) - i) * 0.5, j]).sort((x, y) => y[0] - x[0])[0];
    if (best) left.splice(left.indexOf(best[1]), 1);
    return [a, best?.[1] ?? null];
  });
  const none = {
    customer: null,
    place: null,
    date: null,
    hours: null,
    work: [],
    problems: [],
    parts: [],
    tasks: [],
    rate: null,
    fixed: null,
    fees: [],
    tax: null,
    currency: null,
    optional: [],
  };
  for (const [a, j0] of [...pairs, ...left.map((j) => [none, j])]) {
    const j = j0 ?? none,
      spare = [...a.optional],
      ok = (t) => spare.some((o) => has(t, o.need));
    one(out.customer, a.customer, j.customer, sameName);
    one(out.place, a.place, j.place, samePlace);
    one(out.date, a.date, j.date, (x, y) => x === y);
    for (const f of ["hours", "rate", "fixed", "tax"]) one(out[f], a[f], j[f], num);
    one(out.currency, a.currency, j.currency, (x, y) => x === y);
    for (const f of ["work", "problems"]) {
      const { pairs, extra } = pair(a[f], j[f], (g) => v(g.text));
      for (const [x, g] of pairs) out[f].push([g ? "correct" : "missed", x.text, g && v(g.text), Boolean(g?.text.check)]);
      for (const g of extra) if (!ok(v(g.text))) out[f].push(["invented", null, v(g.text), Boolean(g.text.check)]);
    }
    const parts = pair(a.parts, j.parts, (g) => v(g.name));
    for (const [x, g] of parts.pairs) {
      out.parts.push([g ? "correct" : "missed", x.name, g && v(g.name), Boolean(g?.name.check)]);
      one(out.quantity, x.qty, g ? g.qty : null, num);
      one(out.price, x.price, g ? g.price : null, (p, q) => num(p, q) && ((x.qty ?? 1) === 1 || x.each === g.each));
    }
    for (const g of parts.extra)
      if (!ok(v(g.name))) {
        out.parts.push(["invented", null, v(g.name), Boolean(g.name.check)]);
        if (g.price) out.price.push(["invented", null, v(g.price), Boolean(g.price.check)]);
      }
    const tasks = pair(a.tasks, j.tasks, (g) => v(g.text)),
      who = (x, g) =>
        flat(x) === flat(g) ||
        flat(x)
          .trim()
          .split(" ")
          .some((w) => w.length > 2 && !["mrs", "the"].includes(w) && flat(g).includes(` ${w} `));
    for (const [x, g] of tasks.pairs) {
      out.tasks.push([g ? "correct" : "missed", x.text, g && v(g.text), Boolean(g?.text.check)]);
      one(out.who, x.who, g ? g.who : null, who);
      one(
        out.due,
        x.due,
        g ? g.due : null,
        (p, q) => p === q || (!/^\d{4}-/.test(p) && (flat(q).includes(flat(p)) || flat(p).includes(flat(q)))),
      );
    }
    for (const g of tasks.extra) if (!ok(v(g.text))) out.tasks.push(["invented", null, v(g.text), Boolean(g.text.check)]);
    const fees = pair(a.fees, j.fees, (g) => v(g.name));
    for (const [x, g] of fees.pairs)
      one(out.fees, `${x.name} ${x.price}`, g ? `${v(g.name)} ${v(g.price)}` : null, () => g && num(x.price, v(g.price) ?? -1));
    for (const g of fees.extra) out.fees.push(["invented", null, `${v(g.name)} ${v(g.price)}`]);
    // The total: the same sums, once with the answers and once with what the app filled in.
    const s = (x) => (x === null || x === undefined ? null : { value: x, said: [] });
    const right = invoice({
      ...none,
      hours: s(a.hours),
      rate: s(a.rate),
      fixed: s(a.fixed),
      tax: s(a.tax),
      parts: a.parts.map((p) => ({ name: s(p.name), qty: s(p.qty), price: s(p.price), each: p.each })),
      fees: a.fees.map((f) => ({ name: s(f.name), price: s(f.price) })),
    });
    const mine = invoice(j);
    if (!right.empty || !mine.empty)
      money.push([
        right.empty ? "invented" : mine.empty ? "missed" : num(right.total, mine.total) ? "correct" : "wrong",
        right.empty ? null : right.total,
        mine.empty ? null : mine.total,
      ]);
  }
  return { fields: out, money, jobs: note.jobs.length === jobs.length };
}
const KINDS = ["correct", "wrong", "missed", "invented"],
  pct = (a, b) => (b ? `${Math.round((100 * a) / b)}%` : "-");
export const tally = (rows) => Object.fromEntries(KINDS.map((k) => [k, rows.filter((r) => r[0] === k).length]));
export function table(scored) {
  const line = (label, rows, bold) => {
    const t = tally(rows),
      said = t.correct + t.wrong + t.missed,
      b = bold ? "**" : "";
    return `| ${b}${label}${b} | ${b}${said}${b} | ${b}${t.correct} (${pct(t.correct, said)})${b} | ${b}${t.wrong}${b} | ${b}${t.missed}${b} | ${b}${t.invented}${b} |`;
  };
  const all = (f) => scored.flatMap((s) => s.fields[f]);
  return [
    "| Field | Said in the notes | Correct | Wrong | Missed | Invented |",
    "|---|---|---|---|---|---|",
    ...FIELDS.map((f) => line(LABEL[f], all(f))),
    line("All fields", FIELDS.flatMap(all), true),
    line(
      "Invoice total",
      scored.flatMap((s) => s.money),
    ),
  ].join("\n");
}
