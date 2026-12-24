// Turns the words of a note into jobs. The model in marks.ts says which words matter; this file is plain code that works out
// numbers, dates and corrections, and fills in the papers. Every value keeps the position of the words it came from.
import { emptyJob, type Currency, type Fee, type Job, type Maybe, type Part, type Said, type Span, type Word } from "../types.ts";
import { content, isDone, quote, trim } from "./clauses.ts";
import { dates, type When } from "./dates.ts";
import { HOMES, PEOPLE, STREETS, TITLES } from "./lexicon.ts";
import { KINDS, TAGS, type Kind, type Mark, type Marker, type Tag } from "./marks.ts";
import { numbers, type Num } from "./numbers.ts";
import { single, things } from "./parts.ts";
import { cues, repairNumbers } from "./repair.ts";
import { sentences, tokens, type Token } from "./tokens.ts";

/** How sure the model must be. Set on the practice notes. */
export const LIMIT = { tag: 0.5, ask: 0.75, begin: 0.5, clause: 0.5, stop: 0.3, job: 0.5, item: 0.45, askItem: 0.6 };

interface Run {
  from: number;
  to: number;
  sure: number;
}
interface Clause extends Run {
  kind: Kind;
}
const said = <T>(value: T, ...at: ({ from: number; to: number } | [number, number] | null | undefined)[]): Said<T> => ({
  value,
  said: at.filter(Boolean).map((p) => (Array.isArray(p) ? p : [p!.from, p!.to]) as Span),
});
const ask = <T>(s: Said<T>, sure: number): Said<T> => (sure < LIMIT.ask && !s.check ? { ...s, check: "Not sure this belongs here" } : s);
const top = (v: Float32Array) => v.reduce((b, x, i) => (x > v[b]! ? i : b), 0);

/** Marked stretches of one tag. */
function runs(t: Token[], m: Mark[], tag: Tag, from: number, to: number): Run[] {
  const k = TAGS.indexOf(tag),
    out: Run[] = [];
  for (let i = from; i <= to; i++) {
    if (top(m[i]!.tag) !== k || m[i]!.tag[k]! < LIMIT.tag * 0.7) continue;
    let b = i,
      sum = m[i]!.tag[k]!;
    while (b < to && top(m[b + 1]!.tag) === k && m[b + 1]!.begins < LIMIT.begin && t[b]!.end !== ".") sum += m[++b]!.tag[k]!;
    const sure = sum / (b - i + 1);
    if (sure >= LIMIT.tag) out.push({ from: i, to: b, sure });
    i = b;
  }
  return out;
}
/** Parts of the note that each say one thing. */
function clausesOf(t: Token[], m: Mark[]): Clause[] {
  const out: Clause[] = [];
  let from = 0;
  for (let i = 1; i <= t.length; i++) {
    const x = m[i];
    if (x && x.job < LIMIT.job && x.clause < (t[i - 1]!.end === "." ? LIMIT.stop : LIMIT.clause)) continue;
    const sum = new Float32Array(KINDS.length);
    for (let k = from; k < i; k++) m[k]!.kind.forEach((v, n) => (sum[n]! += v / (i - from)));
    const n = top(sum);
    out.push({ from, to: i - 1, kind: KINDS[n]!, sure: sum[n]! });
    from = i;
  }
  return out;
}
const own = (w: string) => w.replace(/['’](s|ll|d)$|(?<=s)['’]$/, "");
/** A name as it should look on paper. */
function nameText(t: Token[], a: number, b: number): [string, number, number] {
  while (a < b && /^(the|a|an|my|our|this|at|for|by)$/.test(t[a]!.w)) a++;
  const words = t.slice(a, b + 1).map((x, i, l) => {
    const raw = i === l.length - 1 ? own(x.raw) : x.raw;
    return i && /^(and|of|the|on|at|in)$/.test(x.w) ? x.w : raw.replace(/^[a-z]/, (c) => c.toUpperCase());
  });
  return [words.join(" "), a, b];
}
const nameKey = (s: string) =>
  s
    .toLowerCase()
    .replace(/['’]s\b|['’]/g, "")
    .split(/\s+/)
    .filter((w) => !TITLES.has(w) && !/^(the|and|of|a)$/.test(w));
const house = (n: Num) => (n.pair ? (n.pair[0] === n.pair[1] ? n.pair[0] : n.pair[0] * 100 + n.pair[1]) : n.value);
/** An address with its numbers as digits: "flat six, twenty two Mill Lane" is "Flat 6, 22 Mill Lane". */
function placeText(t: Token[], nums: Num[], r: Run): string {
  let out = "",
    [, a] = nameText(t, r.from, r.to);
  for (let i = a; i <= r.to; i++) {
    const n = nums.find((x) => x.from <= i && i <= x.to && x.to <= r.to),
      last = n ? n.to : i;
    let w: string;
    if (n && n.from >= a && n.kind !== "ordinal" && Number.isInteger(house(n))) w = String(house(n));
    else
      w =
        nameText(t, i, i)[0] === "The"
          ? "the"
          : i > a && /^(of|and|the|on|at|in|to|by)$/.test(t[i]!.w)
            ? t[i]!.w
            : (i === r.to ? own(t[i]!.raw) : t[i]!.raw).replace(/^[a-z]/, (c) => c.toUpperCase());
    if (n && n.from >= a && n.kind !== "ordinal") i = last;
    const letter = /^[A-H]$/.test(w) && /\d$/.test(out);
    out += (out && !letter ? " " : "") + w + (i < r.to && t[i]!.end === "," ? "," : "");
  }
  return out;
}

export async function readNote(words: Word[], recorded: string, mark: Marker): Promise<Job[]> {
  const t = tokens(words);
  if (t.length < 4) return [];
  const m = await mark(t),
    marks = cues(t),
    raw = numbers(t),
    fixed = repairNumbers(t, raw, marks),
    nums = fixed.nums,
    was = fixed.from,
    list = sentences(t),
    clauses = clausesOf(t, m),
    due = TAGS.indexOf("due"),
    days = [dates(t, nums, recorded, () => true), dates(t, nums, recorded, () => false)] as const;

  // Where each customer's job begins.
  let parts: [number, number][] = [];
  let from = 0;
  for (let i = 1; i <= t.length; i++)
    if (i === t.length || m[i]!.job >= LIMIT.job) {
      parts.push([from, i - 1]);
      from = i;
    }
  const named = ([a, b]: [number, number]) => [...runs(t, m, "customer", a, b), ...runs(t, m, "place", a, b)];
  // A part that names nobody and nowhere belongs to the one before it, or, at the start, to the one after it.
  for (let i = 0; i < parts.length && parts.length > 1;) {
    if (named(parts[i]!).length) {
      i++;
      continue;
    }
    if (i) parts.splice(i - 1, 2, [parts[i - 1]![0], parts[i]![1]]);
    else parts.splice(0, 2, [parts[0]![0], parts[1]![1]]);
  }
  const jobs = parts.map(([a, b]) => fill(a, b)).filter((j): j is { job: Job; from: number } => Boolean(j));
  if (!jobs.length) return [];
  if (jobs.length > 1) share(jobs);
  return jobs.map((j) => locate(j.job, t, words));

  /** What a marked stretch is worth as a number, following corrections. */
  function worth(r: Run): { n: Num; at: Num[] } | null {
    const inside = (n: Num) => n.from <= r.to && n.to >= r.from,
      n = nums.filter(inside).sort((a, b) => b.to - b.from - (a.to - a.from))[0];
    if (n) return { n, at: was.has(n) ? [was.get(n)!, n] : [n] };
    const old = raw.find(inside);
    for (const [now, before] of was) if (before === old) return { n: now, at: [before, now] };
    return old ? { n: old, at: [old] } : null;
  }
  function amount(n: Num, part: boolean): { v: number; other?: number } {
    if (!n.pair) return { v: n.value };
    const whole = n.pair[0] * 100 + n.pair[1],
      split = Math.round((n.pair[0] + n.pair[1] / 100) * 100) / 100;
    if (n.kind === "money" && n.value !== whole) return { v: n.value };
    if (!part) return { v: whole, ...(n.pair[0] >= 10 ? { other: split } : {}) };
    return n.pair[0] <= 2 ? { v: whole, ...(n.currency ? {} : { other: split }) } : { v: split, other: whole };
  }
  function cash(r: Run, part = false): Said<number> | null {
    const w = worth(r);
    if (!w || w.n.kind === "percent" || w.n.kind === "clock") return null;
    const o = amount(w.n, part),
      s = said(o.v, ...w.at);
    return o.other === undefined ? ask(s, r.sure) : { ...s, check: "This can be heard in two ways", options: [o.v, o.other] };
  }
  function when(r: Run, future: boolean): When | null {
    const hits = days[future ? 1 : 0].filter((d) => d.from <= r.to && d.to >= r.from);
    return hits.find((d) => d.day) ?? hits[0] ?? null;
  }

  function fill(from: number, to: number): { job: Job; from: number } | null {
    const job = emptyJob(),
      get = (tag: Tag) => runs(t, m, tag, from, to),
      mine = clauses.filter((c) => c.from >= from && c.to <= to),
      clauseAt = (i: number) => mine.find((c) => c.from <= i && i <= c.to),
      who = get("customer"),
      where = get("place");

    // The customer: the name the model is surest of, counting every time it is said, written in its fullest form.
    const people = who.map((r) => {
      const [text, a, b] = nameText(t, r.from, r.to);
      return { r: { ...r, from: a, to: b }, text, key: nameKey(text) };
    });
    const same = (a: string[], b: string[]) => a.some((w) => b.includes(w)),
      score = (p: (typeof people)[0]) =>
        people.filter((q) => same(p.key, q.key)).reduce((s, q) => s + q.r.sure, 0) - people.indexOf(p) * 0.05;
    const best = [...people].sort((a, b) => score(b) - score(a))[0];
    if (best) {
      const full = people
        .filter((p) => same(p.key, best.key))
        .sort((a, b) => b.text.split(" ").length - a.text.split(" ").length || b.r.sure - a.r.sure)[0]!;
      job.customer = ask(said(full.text, full.r), Math.max(best.r.sure, full.r.sure));
    }
    // The place: stretches said close together make one address.
    const spots: Run[][] = [];
    for (const r of where) {
      const last = spots[spots.length - 1];
      if (last && r.from - last[last.length - 1]!.to <= 7) last.push(r);
      else spots.push([r]);
    }
    const spot = spots.sort((a, b) => weight(b) - weight(a))[0];
    if (spot) {
      const texts: string[] = [];
      for (const r of spot) {
        const x = placeText(t, nums, r);
        if (!texts.some((y) => y.toLowerCase().includes(x.toLowerCase()))) texts.push(x);
      }
      job.place = ask(said(texts.join(", "), ...spot), Math.min(...spot.map((r) => r.sure)));
    }
    function weight(l: Run[]) {
      return (
        l.reduce((s, r) => s + r.sure, 0) +
        (nums.some((n) => l.some((r) => n.from >= r.from && n.to <= r.to)) ? 1 : 0) +
        (l.some((r) => t.slice(r.from, r.to + 1).some((x) => STREETS.has(own(x.w)) || HOMES.has(own(x.w)))) ? 0.5 : 0)
      );
    }

    // The day.
    for (const r of get("date").sort((a, b) => b.sure - a.sure)) {
      const d = when(r, false);
      if (d?.day && !job.date) job.date = ask(said(d.day, d), r.sure);
    }
    hours(get("hours"));
    const rate = get("rate").sort((a, b) => b.sure - a.sure)[0],
      flat = get("fixed").sort((a, b) => b.sure - a.sure)[0];
    if (rate) job.rate = cash(rate);
    if (flat) job.fixed = cash(flat);
    // Tax.
    for (const r of get("tax")) {
      const w = worth(r),
        no = /\b(no|free|zero|exempt|without|not)\b/.test(
          t
            .slice(Math.max(from, r.from - 1), Math.min(to, r.to + 1) + 1)
            .map((x) => x.w)
            .join(" "),
        );
      if (w && w.n.value <= 40 && (w.n.kind === "percent" || w.n.kind === "plain")) job.tax = ask(said(w.n.value, ...w.at), r.sure);
      else if (!w && no) job.tax = ask(said(0, r), r.sure);
    }
    // Other charges.
    const names = get("feeFor");
    for (const r of get("fee")) {
      const price = cash(r),
        near = names
          .map((k) => ({ k, far: k.from > r.to ? k.from - r.to : r.from - k.to + 1 }))
          .filter((x) => x.far < 14)
          .sort((a, b) => a.far - b.far)[0]?.k;
      if (!price) continue;
      if (near) names.splice(names.indexOf(near), 1);
      const [text, a, b] = near ? nameText(t, near.from, near.to) : ["Other charge", r.from, r.to];
      job.fees.push({ name: said(text[0]!.toUpperCase() + text.slice(1).toLowerCase(), [a, b] as [number, number]), price } satisfies Fee);
    }
    goods();
    // The currency said most often.
    const count: Record<string, number> = {};
    for (const n of nums) if (n.from >= from && n.to <= to && n.currency) count[n.currency] = (count[n.currency] ?? 0) + 1;
    const cur = Object.entries(count).sort((a, b) => b[1] - a[1])[0]?.[0] as Currency | undefined;
    if (cur)
      job.currency = said(
        cur,
        nums.find((n) => n.from >= from && n.currency === cur),
      );
    items();

    // Is this a job at all, or just someone talking?
    const solid = mine.filter((c) => c.kind === "work" && c.sure > 0.55).length,
      evidence =
        (best ? best.r.sure : 0) +
        (spot ? 0.8 : 0) +
        Math.min(2, solid) * 0.8 +
        (job.rate || job.fixed || job.parts.some((p) => p.price) ? 0.7 : 0) +
        (job.hours ? 0.5 : 0) +
        (job.problems.length ? 0.4 : 0) +
        (job.tasks.length ? 0.4 : 0);
    return evidence >= 1.5 ? { job, from } : null;

    function hours(list: Run[]) {
      type Bit = { r: Run; n: Num; at: Num[] };
      const found: Bit[] = [];
      for (const r of list)
        for (const n of nums.filter((x) => x.from <= r.to && x.to >= r.from && !x.currency))
          if (!found.some((f) => f.n === n)) found.push({ r, n, at: was.has(n) ? [was.get(n)!, n] : [n] });
      if (!found.length)
        for (const r of list) {
          const w = worth(r);
          if (w) found.push({ r, ...w });
        }
      const clock = (n: Num) =>
        n.kind === "clock"
          ? n.value
          : n.kind !== "plain"
            ? null
            : n.pair && n.pair[1] < 60 && n.pair[0] <= 12
              ? n.pair[0] + n.pair[1] / 60
              : n.value <= 12 && Number.isInteger(n.value)
                ? n.value
                : null;
      const spans = found.filter((f) => f.n.kind === "hours"),
        times = found.filter((f) => clock(f.n) !== null);
      let value: Said<number> | null = null;
      const sure = Math.min(1, ...found.map((f) => f.r.sure));
      if (spans.length) {
        const different = spans.filter((f, i) => spans.findIndex((g) => g.n.value === f.n.value) === i),
          last = spans[spans.length - 1]!,
          total = different.slice(0, -1).reduce((s, f) => s + f.n.value, 0);
        if (different.length === 1 || Math.abs(total - last.n.value) < 0.01) value = said(last.n.value, ...last.at);
        else {
          const sum = Math.round(different.reduce((s, f) => s + f.n.value, 0) * 100) / 100;
          value = {
            ...said(sum, ...different.flatMap((f) => f.at)),
            check: "Several times were said. Are these to be added up?",
            options: [sum, last.n.value],
          };
        }
      } else if (times.length >= 2) {
        let sum = 0;
        for (let i = 0; i + 1 < times.length; i += 2) {
          let d = clock(times[i + 1]!.n)! - clock(times[i]!.n)!;
          if (d <= 0) d += 12;
          sum += d;
        }
        if (sum > 0 && sum <= 16) value = said(Math.round(sum * 100) / 100, ...times.flatMap((f) => f.at));
      } else if (found[0]?.n.kind === "plain" && !found[0].n.pair && found[0].n.value <= 24)
        value = { ...said(found[0].n.value, ...found[0].at) };
      if (value) job.hours = ask(value, sure);
    }

    function goods() {
      const last = (a: number, b: number) => single(own(t[b]!.w)) || t[a]!.w,
        here = get("part").filter((r) => clauseAt(r.from)?.kind !== "task"),
        list: { r: Run; head: string; part: Part; said: Run[] }[] = [];
      for (const r of here) {
        let b = r.to;
        const [, a] = nameText(t, r.from, r.to);
        while (b > a && /^(and|or|of|the|too|as|well)$/.test(t[b]!.w)) b--;
        const head = last(a, b),
          known = list.find((x) => x.head === head);
        if (known) {
          known.said.push(r);
          if (b - a > known.r.to - known.r.from) known.part.name = said(quote(t, a, b), [a, b]);
          continue;
        }
        list.push({
          r: { ...r, from: a, to: b },
          head,
          said: [r],
          part: { name: ask(said(quote(t, a, b), [a, b]), r.sure), qty: null, price: null, each: false },
        });
      }
      // How many.
      for (const q of get("count")) {
        const next = list
            .map((x) => ({ x, at: x.said.map((s) => s.from).filter((i) => i > q.to && i - q.to <= 7)[0] }))
            .filter((x) => x.at !== undefined)
            .sort((a, b) => a.at! - b.at!)[0]?.x,
          prior = [...list].filter((x) => x.r.to < q.from && q.from - x.r.to < 16).sort((a, b) => b.r.to - a.r.to)[0],
          x = next ?? prior;
        if (!x) continue;
        const w = worth(q),
          word = t[q.to]!.w,
          v =
            w && w.n.kind !== "money"
              ? w.n.pair
                ? w.n.pair[0] * 100 + w.n.pair[1]
                : w.n.value
              : /^(a|an|one|another|the)$/.test(word) || (/^(a|an|one|another)$/.test(t[q.from]!.w) && !/^(couple|pair|few)$/.test(word))
                ? 1
                : /^(couple|pair|both|two)$/.test(word)
                  ? 2
                  : null;
        if (v === null || (x.part.qty && !(x.part.qty.value === 1 && v > 1))) continue;
        x.part.qty = ask(said(v, ...(w && v !== 1 ? w.at : [q])), q.sure);
      }
      // What it cost.
      const prices = [...get("price").map((r) => ({ r, each: false })), ...get("each").map((r) => ({ r, each: true }))].sort(
        (a, b) => a.r.from - b.r.from,
      );
      let edge = from;
      for (const { r, each } of prices) {
        const price = cash(r, true);
        if (!price) continue;
        const n = worth(r)!.n;
        let x: (typeof list)[0] | undefined;
        for (let i = r.from - 1; i >= Math.max(edge, r.from - 14) && !x; i--) x = list.find((y) => single(own(t[i]!.w)) === y.head);
        const after = list.filter((y) => y.r.from > r.to && y.r.from - r.to <= 5 && /^(for|on|worth)$/.test(t[r.to + 1]?.w ?? ""))[0];
        x =
          after ??
          x ??
          [...list].filter((y) => y.r.to < r.from && !y.part.price).sort((a, b) => b.r.to - a.r.to)[0] ??
          list.filter((y) => !y.part.price && y.r.from > r.to && y.r.from - r.to < 14)[0];
        edge = r.to + 1;
        if (!x) {
          // A price for something the model did not mark: the last thing named before it.
          const thing = things(t, nums, Math.max(from, r.from - 14), r.from - 1).pop();
          if (!thing) continue;
          x = {
            r: { ...thing, sure: 0 },
            head: thing.head,
            said: [],
            part: {
              name: { ...said(quote(t, thing.from, thing.to), [thing.from, thing.to]), check: "Is this what the price was for?" },
              qty: thing.qty && thing.qtyFrom ? said(thing.qty, thing.qtyFrom) : null,
              price: null,
              each: false,
            },
          };
          list.push(x);
        }
        if (x.part.price && !was.has(n)) continue;
        x.part.price = price;
        x.part.each = each || (n.per !== undefined && n.per !== "hour");
      }
      job.parts = list.map((x) => x.part);
    }

    function items() {
      const seen = new Set<string>();
      for (const [k, c] of mine.entries()) {
        if (c.sure < LIMIT.item || c.kind === "other" || c.kind === "money") continue;
        const subject = c.kind === "work",
          [a, b] = trim(t, c.from, c.to, subject),
          text = quote(t, a, b);
        if (b < a || !t.slice(a, b + 1).some((x) => content(x.w)) || seen.has(text.toLowerCase())) continue;
        if (b === a && !(c.kind === "work" && isDone(t[a]!.w))) continue;
        seen.add(text.toLowerCase());
        const doubt = c.sure < LIMIT.askItem ? { check: c.kind === "task" ? "Not sure this is a task" : "Not sure this belongs here" } : {};
        if (c.kind === "task") {
          task(c, a, b, doubt, k);
          continue;
        }
        // "It's rusted right through": say what "it" is, using the last thing that was named.
        const it =
          /^(it|it's|they|they're|that's)$/.test(t[a]!.w) && c.kind === "problem" && k
            ? things(t, nums, mine[k - 1]!.from, a - 1)[0]
            : undefined;
        const s =
          it && a - it.to < 16
            ? said(`${quote(t, it.from, it.to)}: ${text[0]!.toLowerCase()}${text.slice(1)}`, [it.from, it.to] as [number, number], [a, b])
            : said(text, [a, b]);
        (c.kind === "work" ? job.work : job.problems).push({ text: { ...s, ...doubt } });
      }
    }
    function task(c: Clause, a: number, b: number, doubt: { check?: string }, k: number) {
      const w = t.slice(a, b + 1).map((x) => x.w),
        lead =
          /^((i|we|i've|we've|i'm|we're|i'll|we'll|i'd|remind me|gotta|need to|got to|must|have to)( (will|still|also|just|then|now|really|probably|am|are|need|have|has|got|going|gonna|gotta|supposed|want|must|should|ought|better|to))*) (?=\w)/.exec(
            w.join(" "),
          );
      const n = lead ? lead[1]!.split(" ").length : 0,
        start = a + n < b ? a + n : a;
      // The person and the day may be in the next clause: "somebody has to ring him, probably Dave, by Friday".
      const next = mine[k + 1],
        reach = next && next.kind !== "work" && next.kind !== "task" && next.to - next.from < 9 ? next.to : c.to,
        r = runs(t, m, "who", c.from, c.to)[0] ?? runs(t, m, "who", c.from, reach)[0];
      let who: Maybe<string> = null;
      if (r) {
        const word = own(t[r.from]!.w).replace(/^(i|we|he|she|they)'.*$/, "$1");
        if (r.from === r.to && /^(i|we|me|us|myself|ourselves)$/.test(word)) who = said("Me", r);
        else if (r.from === r.to && /^(he|she|they|him|her)$/.test(word)) {
          const role = [...Array(24).keys()].map((x) => r.from - 1 - x).find((x) => x >= from && PEOPLE.has(own(t[x]!.w))),
            earlier = [
              ...runs(t, m, "who", from, r.from - 1).filter((x) => !/^(i|we|me|he|she|they)$/.test(own(t[x.from]!.w))),
              ...people.map((p) => p.r).filter((x) => x.to < r.from),
            ].sort((x, y) => y.to - x.to)[0];
          const hit =
            role !== undefined && (!earlier || role > earlier.to)
              ? { from: /^(the|her|his|their|my)$/.test(t[role - 1]?.w ?? "") ? role - 1 : role, to: role, sure: 1 }
              : earlier;
          if (hit)
            who = { ...said(nameText(t, hit.from, hit.to)[0], hit, r), check: `“${t[r.from]!.raw}” was said. Is this the right person?` };
        } else {
          let end = r.to;
          while (end > r.from && /^(will|is|has|to|needs|said|and|can|could|should)$/.test(t[end]!.w)) end--;
          who = ask(said(quote(t, r.from, end).replace(/['’](s|ll|d)$/, ""), [r.from, end]), r.sure);
        }
      }
      let by: Maybe<string> = null;
      for (const u of runs(t, m, "due", c.from, reach)) {
        const d = when(u, true);
        if (d?.day) {
          by = ask(said(d.day, d), u.sure);
          break;
        }
        by ??= ask(
          said(
            quote(t, u.from, u.to).replace(/^./, (x) => x.toLowerCase()),
            u,
          ),
          u.sure,
        );
      }
      // "By Friday if you can" alone is not a task: it says when the last one is due.
      const rest = t.slice(start, b + 1).filter((x, i) => content(x.w) && top(m[start + i]!.tag) !== due);
      const before = job.tasks[job.tasks.length - 1];
      if (!rest.length) {
        if (before && !before.due && by) before.due = by;
        return;
      }
      job.tasks.push({ text: { ...said(quote(t, start, b), [start, b]), ...doubt }, who, due: by });
    }
  }

  /** "Both jobs at twenty six an hour", "all three were yesterday". */
  function share(all: { job: Job; from: number }[]) {
    const line = (s: Said<unknown>) => {
      const [a, b] = list.find(([x, y]) => x <= s.said[0]![0] && s.said[0]![0] <= y)!;
      return t
        .slice(a, b + 1)
        .map((x) => x.w)
        .join(" ");
    };
    const every =
      /\b(both|all (three|two|four|of|my|jobs)|everybody|everyone|each (job|of them)|same rate|every (job|one)|either|same for|across)\b/;
    for (const f of ["rate", "date"] as const) {
      const from = all.find((j) => j.job[f] && every.test(line(j.job[f]!)));
      const lead =
          f === "date" &&
          all[0]!.job.date &&
          all[0]!.job.date.said[0]![0] < (runs(t, m, "customer", all[0]!.from, t.length - 1)[0]?.from ?? 0)
            ? all[0]
            : undefined,
        source = from ?? lead;
      if (!source) continue;
      for (const j of all) {
        if (f === "rate" && !j.job.fixed) j.job.rate ??= source.job.rate;
        if (f === "date") j.job.date ??= source.job.date;
      }
    }
    const cur = all.find((j) => j.job.currency)?.job.currency;
    if (cur)
      for (const { job } of all) if (job.rate || job.fixed || job.fees.length || job.parts.some((p) => p.price)) job.currency ??= cur;
  }
}

const TEENS: Record<string, string> = {
  thirteen: "thirty",
  fourteen: "forty",
  fifteen: "fifty",
  sixteen: "sixty",
  seventeen: "seventy",
  eighteen: "eighty",
  nineteen: "ninety",
};
const PAIRS = new Map(
  Object.entries(TEENS).flatMap(
    ([teen, ty], i) =>
      [
        [teen, [13 + i, (3 + i) * 10]],
        [ty, [(3 + i) * 10, 13 + i]],
      ] as [string, [number, number]][],
  ),
);
/** How sure the speech model must be before a value is shown without asking. Set on the tuning notes. */
const SURE = { teen: 0.8, name: 0.7, number: 0.6, part: 0.6, text: 0.4 };
type Sort = "name" | "part" | "text" | "value";

/** Swaps positions in the tidied words for positions in the note, and flags what was heard unclearly. */
function locate(job: Job, t: Token[], words: Word[]): Job {
  const bare = (w: Word) => w.t.toLowerCase().replace(/[^a-z']/g, "");
  const fix = <T>(s: Maybe<T>, sort: Sort = "value"): Maybe<T> => {
    if (!s) return null;
    const said = s.said.map(([a, b]) => [t[a]!.i, t[b]!.i] as Span),
      number = typeof s.value === "number";
    const limit = (w: Word) => (number ? (PAIRS.has(bare(w)) ? SURE.teen : SURE.number) : sort === "value" ? 0 : SURE[sort]);
    const weak = said.flatMap(([a, b]) => words.slice(a, b + 1)).filter((w) => w.p < limit(w));
    if (s.check || !weak.length) return { ...s, said };
    const out: Said<T> = { ...s, said, check: `Not heard clearly: “${weak.map((w) => w.t.replace(/[.,]$/, "")).join(" ")}”` };
    // "Fifteen" and "fifty" sound alike: offer both.
    const twin = number && PAIRS.get(bare(weak.find((w) => PAIRS.has(bare(w))) ?? weak[0]!));
    if (twin && !out.options && (s.value as number) % 100 === twin[0]) {
      const other = (s.value as number) - twin[0] + twin[1];
      out.check = `Was that ${s.value} or ${other}?`;
      out.options = [s.value, other as T];
    }
    return out;
  };
  const must = <T>(s: Said<T>, sort: Sort = "text") => fix(s, sort)!;
  return {
    customer: fix(job.customer, "name"),
    place: fix(job.place, "name"),
    date: fix(job.date),
    hours: fix(job.hours),
    rate: fix(job.rate),
    fixed: fix(job.fixed),
    tax: fix(job.tax),
    currency: fix(job.currency),
    work: job.work.map((x) => ({ text: must(x.text) })),
    problems: job.problems.map((x) => ({ text: must(x.text) })),
    parts: job.parts.map((p) => ({ name: must(p.name, "part"), qty: fix(p.qty), price: fix(p.price), each: p.each })),
    fees: job.fees.map((f) => ({ name: must(f.name), price: fix(f.price) })),
    tasks: job.tasks.map((x) => ({ text: must(x.text), who: fix(x.who, "name"), due: fix(x.due) })),
  };
}
