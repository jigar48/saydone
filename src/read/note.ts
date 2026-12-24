// Turns the words of a note into jobs. The model in marks.ts says which words matter; this file is plain code that works out
// numbers, dates and corrections, and fills in the papers. Every value keeps the position of the words it came from.
import { emptyJob, type Currency, type Fee, type Job, type Maybe, type Part, type Said, type Span, type Word } from "../types.ts";
import { content, isDone, quote, trim } from "./clauses.ts";
import { dates, type When } from "./dates.ts";
import { HOMES, PEOPLE, STREETS, SUBJECT, TITLES } from "./lexicon.ts";
import { KINDS, TAGS, type Kind, type Mark, type Marker, type Tag } from "./marks.ts";
import { numbers, type Num } from "./numbers.ts";
import { FEW, NOT_THING, single, things } from "./parts.ts";
import { cues, repairNumbers } from "./repair.ts";
import { settle } from "./settle.ts";
import { sentences, tokens, type Token } from "./tokens.ts";

/** How sure the model must be. Set on the practice notes. */
export const LIMIT = { tag: 0.5, ask: 0.9, begin: 0.5, clause: 0.5, stop: 0.3, job: 0.5, item: 0.45, askItem: 0.8 };

/** Words that can say when something is to be done. */
const TIMELY =
  /\b(before|after|when|once|until|till|next|this|end|soon|week|weeks|weekend|month|months|day|days|morning|afternoon|evening|tonight|today|tomorrow|night|spring|summer|autumn|fall|winter|year|years|asap|straight|urgent|urgently|immediately|first thing|now|christmas|easter|early|late|later|january|february|march|april|may|june|july|august|september|october|november|december|monday|tuesday|wednesday|thursday|friday|saturday|sunday|hour|hours|fortnight|quarter|due|time|while|away|point|whenever|visit)\b/;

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
    let a = i;
    if (tag === "feeFor" || tag === "part")
      while (a > from && !t[a - 1]!.end && content(t[a - 1]!.w) && m[a - 1]!.tag[k]! > 0.2 && [0, k].includes(top(m[a - 1]!.tag))) a--;
    if (sure >= LIMIT.tag) out.push({ from: a, to: b, sure });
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
    if (
      t.slice(from, i).some((_, k) => top(m[from + k]!.tag) === TAGS.indexOf("due")) &&
      t.slice(from, i).some((_, k) => top(m[from + k]!.tag) === TAGS.indexOf("who"))
    )
      sum[KINDS.indexOf("task")]! += 0.25;
    const n = top(sum);
    out.push({ from, to: i - 1, kind: KINDS[n]!, sure: Math.min(1, sum[n]!) });
    from = i;
  }
  return out;
}
const own = (w: string) => w.replace(/['’](s|ll|d)$|(?<=s)['’]$/, "");
/** A name as it should look on paper. */
function nameText(t: Token[], a: number, b: number): [string, number, number] {
  while (a < b && (/^(the|a|an|my|our|this|at|for|by|on|in|over|up)$/.test(t[a]!.w) || (t[a]!.w === "old" && !t[a]!.cap))) a++;
  while (b > a && /^(over|at|on|in|and|for|of|the|just|was|is|here|client|customer)$/.test(t[b]!.w)) b--;
  while (b > a && /^(place|job|garden|pool|house|home|residence|gaff|flat|kitchen|yard)$/.test(t[b]!.w) && !t[b]!.cap && t[b - 1]!.cap) b--;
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
  const marks = cues(t),
    raw = numbers(t),
    m = settle(t, await mark(t), raw),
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
      where = get("place").filter((r) =>
        t.slice(r.from, r.to + 1).some((x) => content(x.w) || nums.some((n) => n.from >= r.from && n.to <= r.to)),
      );

    // The customer: the name the model is surest of, counting every time it is said, written in its fullest form.
    const people = who
      .filter((r) => t.slice(r.from, r.to + 1).some((x) => content(x.w)))
      .map((r) => {
        const [text, a, b] = nameText(t, r.from, r.to);
        return { r: { ...r, from: a, to: b }, text, key: nameKey(text) };
      });
    const same = (a: string[], b: string[]) => a === b || a.some((w) => b.includes(w)),
      score = (p: (typeof people)[0]) =>
        people.filter((q) => same(p.key, q.key)).reduce((s, q) => s + q.r.sure, 0) - people.indexOf(p) * 0.05;
    const best = [...people].sort((a, b) => score(b) - score(a))[0];
    if (best) {
      const full =
        people
          .filter((p) => same(p.key, best.key))
          .sort((a, b) => b.text.split(" ").length - a.text.split(" ").length || b.r.sure - a.r.sure)[0] ?? best;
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
      // "Harrow Rise, number seventy three" is 73 Harrow Rise.
      const no = texts.length === 2 && /^(?:number )?(\d+[A-H]?)$/i.exec(texts[1]!);
      if (no && !/\d/.test(texts[0]!)) texts.splice(0, 2, `${no[1]} ${texts[0]}`);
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
    if (!job.date)
      for (const d of days[0]) {
        // "It's Tuesday, by the way": the model was not sure, but nothing else can be meant.
        const c = clauseAt(d.from);
        if (d.from < from || d.to > to || !d.day || d.day > recorded || !c || c.kind === "task" || c.kind === "problem") continue;
        const none = m[d.to]!.tag[0]! + m[d.to]!.tag[due]!;
        if (none < 0.6 && !job.date) job.date = ask(said(d.day, d), 0.8 - none / 2);
      }
    hours(get("hours"));
    if (!job.hours) {
      // "Two hours" was said and nothing else claims it: offer it, but ask.
      const loose = nums.filter((n) => {
        const c = n.from >= from && n.to <= to && n.kind === "hours" && n.value >= 0.25 && n.value <= 16 ? clauseAt(n.from) : undefined;
        return (
          c &&
          c.kind !== "task" &&
          c.kind !== "problem" &&
          [0, TAGS.indexOf("hours")].includes(top(m[n.from]!.tag)) &&
          !/^(ago|late|later|early|away|drive|notice|before|earlier|sleep|from|of)$/.test(t[n.to + 1]?.w ?? "")
        );
      });
      if (loose.length === 1)
        job.hours = {
          ...said(loose[0]!.value, ...(was.has(loose[0]!) ? [was.get(loose[0]!)!, loose[0]!] : [loose[0]!])),
          check: "Is this how long the job took?",
        };
    }
    const hourly = (r: Run) => (worth(r)?.n.per === "hour" ? 1 : 0),
      rate = get("rate").sort((a, b) => hourly(b) - hourly(a) || b.sure - a.sure)[0],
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
    const names: Run[] = [];
    for (const r of get("feeFor")) {
      const last = names[names.length - 1];
      if (last && r.from - last.to <= 3 && !t[last.to]!.end && !nums.some((n) => n.from > last.to && n.from < r.from)) last.to = r.to;
      else names.push({ ...r });
    }
    for (const r of get("fee")) {
      const price = cash(r),
        near = names
          .map((k) => ({ k, far: k.from > r.to ? k.from - r.to : r.from - k.to + 1 }))
          .filter((x) => x.far < 14)
          .sort((a, b) => a.far - b.far)[0]?.k;
      if (!price || (!near && r.sure < 0.8)) continue;
      if (!near) price.check ??= "What was this charge for?";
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
    // A name, or work that was done, has to be in it: a place and a time alone is just someone chatting.
    return evidence >= 1.5 && (best || solid || job.rate || job.parts.some((p) => p.price)) ? { job, from } : null;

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
      // "Hour and ten", "three hours fifteen".
      for (const f of found) {
        const w = (i: number) => t[i]?.w ?? "";
        if (f.n.kind === "plain" && f.n.value < 60 && w(f.n.from - 1) === "and" && w(f.n.from - 2) === "hour")
          f.n = { ...f.n, kind: "hours", value: Math.round((1 + f.n.value / 60) * 1000) / 1000, from: f.n.from - 2 };
        else if (f.n.kind === "hours" && Number.isInteger(f.n.value) && !t[f.n.to]!.end) {
          const more = nums.find((x) => x.from === f.n.to + 1 && x.kind === "plain" && x.value >= 5 && x.value < 60 && !x.pair && !x.per);
          if (more && (t[more.to]!.end || w(more.to + 1) === "minutes"))
            f.n = { ...f.n, value: Math.round((f.n.value + more.value / 60) * 1000) / 1000, to: more.to };
        }
        f.at = f.at.length > 1 ? [f.at[0]!, f.n] : [f.n];
      }
      const spans = found.filter((f) => f.n.kind === "hours" && f.n.value > 0),
        times = found.filter((f) => clock(f.n) !== null);
      let value: Said<number> | null = null;
      const sure = Math.min(1, ...found.map((f) => f.r.sure));
      if (spans.length) {
        const near = (f: Bit) => {
          const after = t
              .slice(f.n.to + 1, f.n.to + 4)
              .map((x) => x.w)
              .join(" "),
            before = t
              .slice(Math.max(from, f.n.from - 5), f.n.from)
              .map((x) => x.w)
              .join(" ");
          return (
            /^(altogether|all (in|up|told|together)|in (all|total)|total|overall|start to finish)\b/.test(after) ||
            /\b(so that's|that's|makes( it| that)?|make (it|that|the total)|call it|ended up|came to|comes to|total|in all|altogether)( about| around| of| as| a| full| at| be)*$/.test(
              before,
            )
          );
        };
        const totals = spans.filter(near),
          sum = totals.length === 1 && spans.length > 1 ? totals[0] : undefined;
        if (sum) spans.splice(0, spans.length, sum);
        const different = spans.filter((f, i) => spans.findIndex((g) => g.n.value === f.n.value) === i),
          last = spans[spans.length - 1]!,
          total = different.slice(0, -1).reduce((s, f) => s + f.n.value, 0);
        if (different.length === 1 || Math.abs(total - last.n.value) < 0.01) value = said(last.n.value, ...last.at);
        else {
          const added = Math.round(different.reduce((s, f) => s + f.n.value, 0) * 100) / 100;
          value = {
            ...said(added, ...different.flatMap((f) => f.at)),
            check: "Several times were said. Are these to be added up?",
            options: [added, last.n.value],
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

    /** A thing that was cleaned, checked or taken away is not a part that was used. */
    function used(r: Run) {
      const c = clauseAt(r.from);
      if (!c) return true;
      const verb = t
        .slice(c.from, r.from)
        .map((x) => x.w)
        .join(" ");
      return !/\b(clean\w*|check\w*|test\w*|inspect\w*|pull\w* (out|up|off)|remov\w*|took (out|down|off|away)|wash\w*|swept|dust\w*|clear\w*|unblock\w*|tighten\w*|adjust\w*|look\w* at|service\w*|trim\w*|cut (back|down)|strip\w*|polish\w*|wip\w*|mow\w*|prun\w*|lubricat\w*|lubed|greased|paint\w*|sand\w*|bled|flush\w*|drain\w*|ripp?\w*)\b(?!.*\b(fit\w*|put|replac\w*|install\w*|us(ed|ing)|with|new|chang\w*|swap\w*)\b)/.test(
        verb,
      );
    }
    function goods() {
      const last = (a: number, b: number) => single(own(t[b]!.w)) || t[a]!.w,
        here = get("part").filter((r) => clauseAt(r.from)?.kind !== "task"),
        list: { r: Run; head: string; part: Part; said: Run[] }[] = [];
      for (const r of here) {
        let b = r.to;
        let [, a] = nameText(t, r.from, r.to);
        while (b > a && /^(and|or|of|the|too|as|well)$/.test(t[b]!.w)) b--;
        while (a < b && /^(bad|old|new|next|another|proper|big|good|decent)$/.test(t[a]!.w)) a++;
        while (a < b && nums.some((n) => n.from <= a && a <= n.to)) a++;
        if (
          a === b &&
          (!content(t[a]!.w) ||
            FEW.has(t[a]!.w) ||
            NOT_THING.has(t[a]!.w) ||
            /^(bad|front|next|back|hang|top|side|pair|set|step|quick|loose)$/.test(t[a]!.w) ||
            nums.some((n) => n.from <= a && a <= n.to))
        )
          continue;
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
      // A number said right before the part, even if the model missed it: "I put in three outlets, no, four".
      const every = things(t, raw, from, to),
        howMany = (head: string) => {
          const k = every.find((y) => y.head === head && y.qty && y.qtyFrom);
          if (!k) return null;
          const old = raw.find((n) => n.from === k.qtyFrom![0] && n.to === k.qtyFrom![1]),
            w = old && worth({ ...old, sure: 1 });
          return w && w.n.kind !== "money"
            ? said(w.n.pair ? w.n.pair[0] * 100 + w.n.pair[1] : w.n.value, ...w.at)
            : old
              ? null
              : said(k.qty!, k.qtyFrom);
        };
      let edge = from;
      for (const { r, each } of prices) {
        const price = cash(r, true);
        if (!price) continue;
        const n = worth(r)!.n;
        let x: (typeof list)[0] | undefined;
        for (let i = r.from - 1; i >= Math.max(edge, r.from - 14) && !x; i--) x = list.find((y) => single(own(t[i]!.w)) === y.head);
        const after = list.filter((y) => y.r.from > r.to && y.r.from - r.to <= 5 && /^(for|on|worth)$/.test(t[r.to + 1]?.w ?? ""))[0];
        if (!x && !after) x = subject(r) ?? meant(r);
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
      for (const x of list) x.part.qty ??= howMany(x.head);
      /** "The panels come to twenty six each": what the sentence is about, when the model did not mark it. */
      function subject(r: Run) {
        const c = clauseAt(r.from);
        if (!c) return undefined;
        const thing = things(t, nums, c.from, r.from - 1).filter(
          (y) =>
            !PEOPLE.has(y.head) &&
            top(m[y.to]!.tag) === 0 &&
            /^(is|are|was|were|come|comes|came|cost|costs|at|for|'s)$/.test(t[y.to + 1]?.w ?? ""),
        )[0];
        if (!thing || list.some((y) => y.head === thing.head)) return undefined;
        const x: (typeof list)[0] = {
          r: { from: thing.from, to: thing.to, sure: 0.7 },
          head: thing.head,
          said: [],
          part: {
            name: said(quote(t, thing.from, thing.to), [thing.from, thing.to] as [number, number]),
            qty: null,
            price: null,
            each: false,
          },
        };
        list.push(x);
        return x;
      }
      job.parts = list.filter((x) => x.part.price || x.part.qty || used(x.r)).map((x) => x.part);
      /** "The capacitor was shot, so I swapped that, eighteen dollars": the thing named just before. */
      function meant(r: Run) {
        const c = clauseAt(r.from);
        if (
          !c ||
          c.from === from ||
          !/\b(that|it|them|those|this|one|ones|the pair|both)\b/.test(
            t
              .slice(c.from, r.from)
              .map((x) => x.w)
              .join(" "),
          )
        )
          return undefined;
        if (list.some((y) => y.r.from >= c.from && y.r.to < r.from)) return undefined;
        const before = mine[mine.indexOf(c) - 1],
          thing = before && c.from - before.to < 2 ? things(t, nums, before.from, before.to)[0] : undefined;
        if (!thing || list.some((y) => y.head === thing.head)) return undefined;
        const x: (typeof list)[0] = {
          r: { from: thing.from, to: thing.to, sure: 0.8 },
          head: thing.head,
          said: [],
          part: {
            name: said(quote(t, thing.from, thing.to), [thing.from, thing.to] as [number, number]),
            qty: thing.qty && thing.qtyFrom ? said(thing.qty, thing.qtyFrom) : null,
            price: null,
            each: false,
          },
        };
        list.push(x);
        return x;
      }
    }

    /** "Went through six bags of adhesive, sixteen dollars a bag" is about materials. The work was said elsewhere. */
    function bareStock(c: Clause) {
      const rest = t.slice(c.from, c.to + 1).filter((x, i) => {
        const k = c.from + i;
        return (
          content(x.w) &&
          !["part", "count", "price", "each", "date", "hours"].includes(TAGS[top(m[k]!.tag)]!) &&
          !nums.some((n) => n.from <= k && k <= n.to)
        );
      });
      const some = t
        .slice(c.from, c.to + 1)
        .some((_, i) => ["part", "count", "price", "each", "date", "hours"].includes(TAGS[top(m[c.from + i]!.tag)]!));
      return (
        some &&
        rest.every((x) =>
          /^(used|went|got|through|took|needed|cost\w*|bags?|box(es)?|tins?|tubs?|rolls?|sheets?|packs?|packets?|tubes?|bottles?|pounds?|dollars?|euros?|met(er|re)s?|feet|foot|lengths?|pairs?|put|threw|dropped|down|in|new|each|litres?|gallons?|well|too|about|carried|cans?|cartridges?|coils?|bundles?)$/.test(
            x.w,
          ),
        ) &&
        !rest.some((x) => x.w === "put" && !rest.some((y) => /^(down|in)$/.test(y.w)))
      );
    }
    function items() {
      const seen = new Set<string>();
      for (const [k, c] of mine.entries()) {
        if (c.sure < LIMIT.item || c.kind === "other" || c.kind === "money") continue;
        if (c.kind === "work" && bareStock(c)) continue;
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
        whos = runs(t, m, "who", c.from, c.to).reduce<Run[]>((l, x) => {
          // "Their maintenance man, Declan": one person.
          const last = l[l.length - 1];
          if (last && x.from === last.to + 1 && t[x.from]!.cap && !SUBJECT.has(t[x.from]!.w) && !SUBJECT.has(t[last.to]!.w))
            l[l.length - 1] = { ...last, to: x.to };
          else l.push(x);
          return l;
        }, []),
        r =
          whos.length > 1
            ? (whos.find(
                (x) =>
                  !/^(wants?|wanted|needs|says?|said|told|asked|reckons?|knows|thinks?|is on|is away|'d like)\b/.test(
                    t
                      .slice(x.to + 1, x.to + 3)
                      .map((y) => y.w)
                      .join(" "),
                  ),
              ) ?? whos[0])
            : (whos[0] ?? runs(t, m, "who", c.from, reach)[0]);
      let who: Maybe<string> = null;
      if (r) {
        const word = own(t[r.from]!.w).replace(/^(i|we|he|she|they)'.*$/, "$1");
        if (r.from === r.to && /^(i|we|me|us|my|our|myself|ourselves)$/.test(word)) who = said("Me", r);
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
      if (who && /^(some(body|one)|anybody|anyone|they)$/i.test(who.value)) who = null;
      let by: Maybe<string> = null;
      const dues = runs(t, m, "due", c.from, reach);
      for (const [n, u] of dues.entries()) {
        const d = when(u, true),
          swapped = n > 0 && marks.some((q) => q.at > dues[n - 1]!.to && q.at <= u.from);
        if (d?.day) {
          if (!by || !/^\d{4}-/.test(by.value) || swapped) by = ask(said(d.day, ...(swapped && by ? by.said : []), d), u.sure);
          continue;
        }
        let a = u.from;
        while (a < u.to && /^(sometime|some|time|by|on|at|for|hopefully|maybe|probably)$/.test(t[a]!.w)) a++;
        const words = t
          .slice(a, u.to + 1)
          .map((x) => x.w)
          .join(" ");
        if (!TIMELY.test(words)) continue;
        if (by && !(swapped || /^(soon|sometime)$/.test(by.value))) continue;
        by = ask(
          said(
            quote(t, a, u.to).replace(/^./, (x) => x.toLowerCase()),
            [a, u.to] as [number, number],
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
      // "Actually Tuesday's my dentist, make it Wednesday", "Luis will do it": this changes the last task, it is not a new one.
      const line = t
          .slice(c.from, c.to + 1)
          .map((x) => x.w)
          .join(" "),
        cue =
          marks.some((q) => q.at >= c.from - 1 && q.at <= c.from + 3) ||
          /^(and |but |so |or |oh )?(actually|on second thoughts?|instead|scratch|strike|i take|forget|or rather)\b/.test(line),
        same = /\b(do|does|doing|sort|handle|take|have|rent|get|buy|bring|fix) (it|that|them|this)\b/.test(line) && rest.length <= 4;
      if (
        before &&
        c.from - before.text.said[0]![1] < 30 &&
        (cue || (same && who && who.value !== before.who?.value && who.value !== "Me"))
      ) {
        const lost = /\b(off my list|leave that|forget (it|that)|not me)\b/.test(line);
        if (by) before.due = { ...by, said: [...(before.due?.said ?? []), ...by.said] };
        if (who && (who.value !== "Me" || /\b(i'll|i will|me)\b/.test(line)))
          before.who = { ...who, said: [...(before.who?.said ?? []), ...who.said] };
        if (by || who || lost) return;
      }
      // "He wants a price on a new pump, I'll email that to him": say what "that" is.
      const prev = mine[k - 1];
      if (
        prev &&
        prev.from >= from &&
        c.from - prev.to === 1 &&
        prev.to - prev.from < 18 &&
        prev.kind !== "money" &&
        /^\w+( \w+)? (it|that|them|those|one)\b/.test(
          t
            .slice(start, b + 1)
            .map((x) => x.w)
            .join(" "),
        )
      ) {
        const wants =
          prev.kind === "task" && before && before.text.said[0]![0] >= prev.from && runs(t, m, "due", prev.from, prev.to).length === 0;
        if (wants) job.tasks.pop();
        if (wants || t[prev.to]!.end !== ".") {
          const [pa] = trim(t, prev.from, prev.to);
          job.tasks.push({ text: { ...said(quote(t, pa, b), [pa, b] as [number, number]), ...doubt }, who, due: by });
          return;
        }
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
      /\b(both|all (three|two|four|of|my|jobs)|everybody|everyone|each (job|of them)|same (hourly )?rate|every (job|one)|everywhere|either|same for|across)\b/;
    // "Same hourly rate" is said about the second job, but the rate itself was given with the first.
    const words = t.map((x) => x.w).join(" "),
      rated = all.filter((j) => j.job.rate);
    if (rated.length === 1 && /\bsame (hourly )?rate\b|\b(everywhere|for both|across the board)\b/.test(words))
      for (const { job } of all) if (!job.fixed) job.rate ??= rated[0]!.job.rate;
    // Jobs told one after the other, with one day named, and that day is today.
    const dated = all.filter((j) => j.job.date);
    if (dated.length === 1 && dated[0]!.job.date!.value === recorded) for (const { job } of all) job.date ??= dated[0]!.job.date;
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
