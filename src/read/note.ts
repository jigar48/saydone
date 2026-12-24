// Turns the words of a note into jobs. Every value keeps the position of the words it came from. What was not said stays null.
import { emptyJob, type Currency, type Item, type Job, type Maybe, type Said, type Span, type Word } from "../types.ts";
import { bare, content, cut, isDone, isPast, quote, trim, type Clause } from "./clauses.ts";
import { dates, weekday, type When } from "./dates.ts";
import { BUSINESS, FAULT, HOMES, PEOPLE, TITLES } from "./lexicon.ts";
import { key, people, places, type Found } from "./names.ts";
import { numbers, type Num } from "./numbers.ts";
import { MASS, isTool, single, things, type Thing } from "./parts.ts";
import { cues, repairNumbers } from "./repair.ts";
import { shape } from "./shape.ts";
import type { Sorter } from "./sorter.ts";
import { sentences, tokens, type Token } from "./tokens.ts";

const FUTURE =
  /\b(i'll|we'll|gonna|gotta|going to|needs? to|need to|has to|have to|got to|must|remind me|still to do|still needs?|wants? (looking|doing|sorting|replacing|fixing|checking|\w+ing)|needs? (a |an |some )?(new )?\w+|should|ought to|supposed to|will|she'll|he'll|they'll|to do|is coming|coming (back|out)|due back|back (on|in|next|tomorrow))\b/;
const HYPOTHETICAL =
  /\b(asked (if|whether|me|about|for a)|would|wouldn't|if|whether|somewhere between|between|maybe|perhaps|might|was it|quote|estimate|guess|reckons|last time|last year|don't hold|told (him|her|them)|charges|used to|normally charge|they said|think about|cousin|mate|neighbou?r|can't remember|don't know|not sure|don't remember|cheaper|worth of damage)\b/;
const CANCEL =
  /\b(forget|scratch|not (bill|charg|going to (bill|charge))\w*|won't (charge|bill|be charging|be billing)|don't (bill|charge)|no charge|waiv\w+|leave (that|the \w+) off|take (that|the \w+) off|let's not|not adding)\b/;
const FEE =
  /\b((emergency |evening |weekend )?call ?-?outs?( fee| charge)?|callouts?( fee| charge)?|service (call|charge|fee)|trip (charge|fee)|travel\w*( time| charge| fee)?|mileage( charge)?|parking|permit( fee)?|disposal (fee|charge)|dump\w*( fee)?|tip (fee|run|charge)|the tip|skip hire|diagnostic\w*( fee| charge)?|delivery( fee| charge)?|congestion charge|tolls?|fuel( surcharge)?|surcharge|(taking|removing|hauling|clearing|disposing of|getting rid of|carting)( \w+){1,5}|waste( disposal| removal)?|rubbish( removal)?|haulage|(?!(?:so|to|i|we|just|will|then|no|don't|a|the|my) )\w+ (fees?|charges?|surcharge))\b/;
const FLAT =
  /\b(flat|fixed|set (price|fee|rate|amount)|one price|agreed|the lot|all in|in total for|for the (job|labou?r|lot|whole \w+|treatment|visit|work|clean|service|day)|labou?r (is|was|comes|came|at|'s)|for labou?r|for my time|same as (always|usual|normal)|price for the|for the visit|bid|usual price|quoted|day rate|for both|total bill|charge (him|her|them) (just )?#\d+$)\b/;

interface Piece {
  from: number;
  to: number;
}
const said = <T>(value: T, ...at: (Piece | [number, number] | null | undefined)[]): Said<T> => ({
  value,
  said: at.filter(Boolean).map((p) => (Array.isArray(p) ? p : [p!.from, p!.to]) as Span),
});

/** Clauses of the note, ready for sorting. */
export function prepare(words: Word[]) {
  const t = tokens(words),
    list = sentences(t),
    clauses: Omit<Clause, "label" | "sure" | "scores">[] = [];
  list.forEach(([a, b], s) =>
    cut(t, a, b).forEach(([from, to]) => {
      const [x, y] = trim(t, from, to);
      clauses.push({
        from,
        to,
        sentence: s,
        text: t
          .slice(x, y + 1)
          .map((k) => k.w)
          .join(" "),
      });
    }),
  );
  return { t, list, clauses };
}

export async function readNote(words: Word[], recorded: string, sort: Sorter): Promise<Job[]> {
  const { t, list, clauses: parts } = prepare(words);
  if (!t.length) return [];
  const scores = await sort(parts.map((c) => c.text));
  const clauses: Clause[] = parts.map((c, i) => settle({ ...c, scores: scores[i]!, label: "other", sure: 0 }));
  lostEndings(clauses, t);
  join(clauses);
  const clauseAt = (i: number) => clauses.find((c) => c.from <= i && i <= c.to)!;
  const marks = cues(t),
    fixedNums = repairNumbers(t, numbers(t), marks),
    nums = fixedNums.nums,
    was = fixedNums.from;
  // For addresses, a corrected number also stands where the wrong one was said.
  const forPlaces = [...nums, ...[...was].filter(([n]) => n.kind === "plain").map(([n, old]) => ({ ...n, from: old.from, to: old.to }))];
  const when = repairDays(
    t,
    dates(t, nums, recorded, (i) => {
      const c = clauseAt(i);
      return c.label !== "task";
    }),
    marks,
    recorded,
    clauseAt,
  );

  const jobs = split(t, list, clauses, forPlaces, marks);
  if (!jobs.length) return [];
  const hasWork = clauses.some((c) => c.label === "work" && c.sure > 0.45),
    solid = clauses.filter((c) => c.label === "work" && c.sure > 0.6).length;
  const evidence =
    (jobs[0]!.customer ? 1 : 0) +
    (jobs[0]!.place ? 1 : 0) +
    (nums.some((n) => n.kind === "money" || n.per === "hour") ? 1 : 0) +
    (nums.some((n) => n.kind === "hours") ? 0.5 : 0) +
    (clauses.some((c) => c.label === "problem" && c.sure > 0.6) ? 0.5 : 0) +
    (clauses.some((c) => c.label === "task" && c.sure > 0.6) ? 0.5 : 0) +
    Math.min(2, solid) * 0.75;
  if (evidence < (hasWork ? 1.75 : 3)) return [];
  // With nobody and nowhere named, one thing that sounds like work is not enough: it may just be someone chatting.
  if (!jobs.some((j) => j.customer || j.place) && solid < 2 && !(solid && nums.some((n) => n.kind === "money"))) return [];

  const shared = { rate: null as Maybe<number>, date: null as Maybe<string> };
  const out = jobs.map((j) =>
    fill(
      t,
      clauses.filter((c) => j.clauses.includes(c)),
      nums,
      when,
      j,
      was,
      marks,
      recorded,
    ),
  );
  // "Both jobs at twenty six an hour", "all three were yesterday".
  if (out.length > 1) {
    for (const c of clauses) {
      const text = ` ${c.text} `,
        all = /\b(both|all (three|two|four|of)|everybody|everyone|each (job|of them)|same rate|every (job|one))\b/.test(
          t
            .slice(list[c.sentence]![0], list[c.sentence]![1] + 1)
            .map((x) => x.w)
            .join(" "),
        );
      if (!all || !text) continue;
      const r = nums.find((n) => n.from >= c.from && n.to <= c.to && n.per === "hour"),
        d = when.find((x) => x.from >= c.from && x.to <= c.to && x.day && x.kind !== "future");
      if (r) shared.rate = said(rateOf(r), r);
      if (d) shared.date = said(d.day!, d);
    }
    const lead = when.find((d) => d.day && d.kind !== "future" && d.to < jobs[0]!.start && clauseAt(d.from).label !== "task");
    if (lead && !shared.date) shared.date = said(lead.day!, lead);
    for (const o of out) {
      if (shared.rate && !o.fixed) o.rate = shared.rate;
      if (
        shared.date &&
        (!o.date ||
          /\b(all|both)\b/.test(
            t
              .slice(Math.max(0, shared.date.said[0]![0] - 8), shared.date.said[0]![0])
              .map((x) => x.w)
              .join(" "),
          ))
      )
        o.date = shared.date;
    }
    if (out.some((o) => o.currency))
      for (const o of out)
        o.currency ??= o.rate || o.fixed || o.fees.length || o.parts.some((p) => p.price) ? out.find((x) => x.currency)!.currency : null;
  }
  return out.map((o) => locate(o, t, words));
}

/** Settles what a clause is, from the sorter's scores and a few firm rules. */
function settle(c: Clause): Clause {
  const p = { ...c.scores },
    text = ` ${c.text} `,
    first = c.text.split(" ")[0]!,
    w = c.text.split(" ");
  if (FUTURE.test(text)) {
    p.task *= 2.2;
    p.work *= 0.5;
  }
  if (/^(i'll|we'll|i need to|i've got to|i have to|remind me|i must|i'm going to|i gotta|gotta|need to)\b/.test(c.text)) p.task *= 2;
  if (/^(i|we|i've|we've)$/.test(first) && w.slice(1, 4).some(isDone) && !FUTURE.test(text)) p.work *= 2.2;
  else if (isDone(first)) p.work *= 2;
  if (/^(i|we) (told|said|asked|noticed|reckon|think|thought|don't|didn't|couldn't|got there|was there|started|finished)\b/.test(c.text)) {
    p.work *= 0.15;
    if (/didn't|couldn't/.test(text)) p.problem *= 0.7;
  }
  if (
    /\b(i'm|he's|she's|they're|we're|is|are|\w+'s) (also |just |only |now )?\w+ing\b/.test(text) &&
    /\b(tomorrow|tonight|on (mon|tues|wednes|thurs|fri|satur|sun)day|next|this week|at the weekend|himself|herself|by \w+day|sometime|soon|later)\b/.test(
      text,
    )
  ) {
    p.task = Math.max(p.task * 3, 0.6);
    p.work *= 0.4;
  }
  if (/^(i |we |i've |we've )?used\b/.test(c.text) || /^\w+ (used|using) (a|an|the|some|two|three|four|five|six|half)\b/.test(c.text)) {
    p.money += p.work * 0.9;
    p.work *= 0.1;
  }
  if (
    /^(knocked off|finished|started|found|noticed|spotted|counted|parked|got there|took care|left|did (him|her|them|it)|it started)\b/.test(
      c.text.replace(/^(i|we) /, ""),
    )
  ) {
    p.other += p.work * 0.9;
    p.work *= 0.1;
  }
  if (
    /^(this is|it's|it is|that's|here's)( just| the| my| a)* (for|notes?|write|report|job|one)\b/.test(c.text) ||
    /\b(hers|his|theirs|mine|yours)$/.test(c.text)
  ) {
    p.other += p.task + p.problem * 0.9;
    p.task = 0;
    p.problem *= 0.1;
  }
  if (/\b(was|were)( all| both)? (yesterday|today|this morning|on \w+day)\b/.test(c.text) && w.length < 12) {
    p.other += p.problem;
    p.problem = 0;
  }
  if (/\bdid it$/.test(c.text)) {
    p.other += p.work;
    p.work = 0;
  }
  if (/^fixed\b/.test(first) && /\b(price|for|labou?r|rate|bid)\b/.test(text)) {
    p.money += p.work;
    p.work = 0;
  }
  if (
    p.task > 0.3 &&
    !FUTURE.test(text) &&
    !/^(please|can|could|don't forget|remember|order|get|book|call|ring|check|bring|send|buy|chase|email|text|pick|swap|fix|sort|replace|put|drop|tell|ask|make|go|come|take|do|return|arrange|find|let)\b/.test(
      c.text,
    ) &&
    !/\b(to|please|book|let|(?!morning|evening|something|nothing|anything|everything|ceiling|building|during|thing)\w+ing)\b/.test(text) &&
    !/\b\w+'(ll|d)\b/.test(text)
  ) {
    p.other += p.task * 0.8;
    p.task *= 0.2;
  }
  if (
    /^(let me|let's|don't let me|bear with|remember that|don't mix|name's on|i'd have to|i'll let you know|we'll see|we shall see)\b/.test(
      c.text,
    )
  ) {
    p.other += p.task;
    p.task *= 0.1;
  }
  if (/\b(pounds?|dollars?|quid|euros?|bucks|pence|p|cents) ?(a|an|each|per|for)?\b/.test(text) && !w.some((x) => FAULT.test(x))) {
    p.money += p.problem;
    p.problem = 0;
  }
  if (w.some((x) => FAULT.test(x))) p.problem *= 1.4;
  if (
    /\b(no|not) (leaks?|damage|problems?|issues?|faults?|falls|accidents?|complaints?|worries)\b|\bnothing (wrong|broken|to worry)\b|\b(is|are|was|were|all|that's|it's) (fine|good|ok|okay|sound)\b/.test(
      text,
    )
  ) {
    p.problem *= 0.15;
    p.other *= 1.5;
  }
  if (w.length < 2) p.other *= 3;
  if (w.length === 2 && /^(i|we)$/.test(first) && isDone(w[1]!)) {
    p.work += p.other;
    p.other = 0;
  }
  if (/\b(testing|test test|mary had|la la)\b/.test(text)) p.other *= 6;
  const sum = Object.values(p).reduce((a, b) => a + b),
    label = (Object.keys(p) as (keyof typeof p)[]).sort((a, b) => p[b] - p[a])[0]!;
  return { ...c, label, sure: p[label] / sum };
}

/** "Patch the hole", between things that were done, was done too: speech recognition often misses the "ed". */
function lostEndings(list: Clause[], t: Token[]) {
  list.forEach((c, i) => {
    let a = c.from;
    while (a < c.to && /^(i|we|and|then|so|also|just|now|okay|right|anyway)$/.test(t[a]!.w)) a++;
    if (
      !bare(t, a) ||
      FUTURE.test(` ${c.text} `) ||
      /\b(please|next|tomorrow|tonight|on \w+day|by \w+day|if|when|usually|always|every)\b/.test(c.text)
    )
      return;
    const before = list[i - 1];
    if (before && before.sentence === c.sentence && before.label === "task" && before.sure > 0.5) return;
    if (
      /^(i|we)$/.test(t[a - 1]?.w ?? "") ||
      list.slice(Math.max(0, i - 3), i + 4).some((x) => x !== c && x.label === "work" && x.sure > 0.6)
    ) {
      c.label = "work";
      c.sure = Math.max(c.sure, 0.6);
      c.check = `Heard as “${t[a]!.w}”. Was this done, or is it still to do?`;
    }
  });
}

/** Joins parts that only make sense together: "the window frame's, it's rotten, properly rotten". */
function join(list: Clause[]) {
  for (let i = 1; i < list.length; i++) {
    const a = list[i - 1]!,
      b = list[i]!,
      size = b.to - a.from + 1;
    if (a.sentence !== b.sentence || size > 24) continue;
    const back =
        /^(it|it's|it'll|they|they're|that's|this|which|so it's|so it|so they|and it's|and it|properly|really|all|full|down)\b/.test(
          b.text,
        ),
      dates = !/[a-z]/.test(
        b.text.replace(
          /\b(it'll|it's|it|be|on|the|by|in|for|to|this|next|make|that|well|probably|\w+day|tomorrow|week|morning|afternoon|sorry)\b/g,
          "",
        ),
      );
    const problem =
      (b.label === "problem" &&
        a.label !== "work" &&
        a.label !== "task" &&
        a.label !== "money" &&
        (back || (a.label === "problem" && a.text.split(" ").length < 4))) ||
      (a.label === "problem" &&
        b.label === "other" &&
        back &&
        b.text.split(" ").length < 7 &&
        !/\b(fine|ok|okay|good|sound|works?|working)\b/.test(b.text));
    const task =
      a.label === "task" &&
      ((dates && b.label !== "work") ||
        ((/\b(he|she|they|he'd|she'd|they'd|it'll|he'll|she'll)\b.*\b(do|be|have) (it|that|done|there|back)\b/.test(b.text) ||
          /^(when|once|before|after|if|between|until)\b/.test(b.text)) &&
          b.label !== "work"));
    if (problem || task) {
      const label = task ? "task" : "problem";
      list.splice(i - 1, 2, {
        ...a,
        to: b.to,
        text: `${a.text} ${b.text}`,
        label,
        sure: Math.max(label === a.label ? a.sure : 0, label === b.label ? b.sure : 0),
      });
      i--;
    }
  }
}

function repairDays(
  t: Token[],
  all: When[],
  marks: { at: number; to: number }[],
  recorded: string,
  clauseAt: (i: number) => Clause,
): When[] {
  const gone = new Set<When>();
  let list = [...all];
  for (const m of marks) {
    const before = list
        .filter(
          (d) => (d.day || /christmas|week|month|year|spring|summer/.test(d.words)) && d.to < m.at && m.at - d.to <= 12 && !gone.has(d),
        )
        .pop(),
      after = list.filter(
        (d) =>
          d.day &&
          d.from > m.at &&
          d.from - m.to <= 16 &&
          !gone.has(d) &&
          !/\bi'm off\b/.test(
            t
              .slice(Math.max(0, d.from - 3), d.from)
              .map((x) => x.w)
              .join(" "),
          ),
      );
    let b = after[0];
    if (!before || !b) continue;
    // "Wednesday's the hospital, so it'll be Friday": the same day named again is the reason, not the correction.
    if (b.day === before.day || (b.weekday === before.weekday && b.weekday !== undefined))
      b = after.find((d) => d.day !== before.day && d.weekday !== before.weekday);
    if (!b) continue;
    gone.add(before);
    for (const d of after) if (d !== b && d.weekday === before.weekday) gone.add(d);
    // The new day keeps the place of the old one, so it belongs to the same task, and reads the same way (past or future).
    const past = clauseAt(before.from).label !== "task",
      day = b.weekday !== undefined ? weekday(recorded, b.weekday, past) : b.day;
    list = list.map((d) => (d === b ? { ...d, day } : d));
    const moved = list.find((d) => d.from === b!.from)!;
    list.push({ ...before, day, words: moved.words, from: before.from, to: before.to });
  }
  return list.filter((d) => !gone.has(d)).sort((a, b) => a.from - b.from);
}

interface Part1 {
  start: number;
  clauses: Clause[];
  customer: Found | null;
  place: Found | null;
  found: Found[];
}
/** Cuts a note about several jobs into one part for each. */
function split(t: Token[], list: [number, number][], clauses: Clause[], nums: Num[], marks: { at: number; to: number }[]): Part1[] {
  const pick = (from: number, to: number): { customer: Found | null; place: Found | null; found: Found[] } => {
    const spots = places(t, nums, from, to),
      who = people(t, from, to, spots);
    // A corrected name: the later one counts.
    for (const m of marks) {
      const a = who.filter((p) => p.to < m.at && m.at - p.to <= 6).pop(),
        b = who.find((p) => p.from > m.at && p.from - m.to <= 6);
      if (a && b && key(a.text) !== key(b.text)) {
        b.score = Math.max(b.score, a.score) + 2;
        a.score = -9;
        for (const p of who) if (key(p.text) === key(b.text)) p.score = Math.max(p.score, b.score);
      }
    }
    for (const p of who) {
      const twin = who.find((q) => q !== p && q.score > -5 && key(q.text) === key(p.text));
      if (twin) p.score += 0.5;
      const c = clauses.find((x) => x.from <= p.from && p.from <= x.to);
      if (c?.label === "task" && c.sure > 0.5) p.score -= 1.5;
    }
    // A business named after a place ("Copper Kettle cafe") and "at Kingfisher Lodge" are told apart by the words after "for" and "at".
    const best = [...who].sort((a, b) => b.score - a.score)[0];
    let customer = best && best.score >= 2.4 ? best : null;
    if (customer) {
      const full = who
        .filter(
          (p) =>
            p !== customer &&
            p.text.length > customer!.text.length &&
            p.text.toLowerCase().split(" ").includes(customer!.text.toLowerCase().split(" ").pop()!) &&
            p.score > 0.5,
        )
        .sort((a, b) => b.score - a.score)[0];
      if (full && !customer.title) customer = full;
    }
    const free = spots.filter((p) => !(customer && p.from <= customer.to && p.to >= customer.from));
    let place = [...free].sort((a, b) => b.score - a.score)[0] ?? null;
    if (place && place.score < 1.5) place = null;
    let c = customer;
    if (
      c &&
      !c.title &&
      c.text.split(" ").some((x) => HOMES.has(x.toLowerCase())) &&
      !c.text.split(" ").some((x) => BUSINESS.has(x.toLowerCase()) && !HOMES.has(x.toLowerCase()))
    ) {
      const other = who.filter((p) => p !== c && p.score >= 2.4).sort((a, b) => b.score - a.score)[0];
      place ??= c;
      c = other ?? null;
    }
    if (place) {
      // "She's at number nine", said later, corrects the house number.
      for (const n of nums)
        if (
          n.from > place.to &&
          n.from >= from &&
          n.to <= to &&
          n.kind === "plain" &&
          t[n.from - 1]?.w === "number" &&
          /^(at|it's|is)$/.test(t[n.from - 2]?.w ?? "") &&
          (Boolean(t[n.to]!.end) || n.to === t.length - 1) &&
          marks.some((m) => m.at > place!.to)
        ) {
          place = {
            ...place,
            text: `${n.pair ? n.pair[0] * 100 + n.pair[1] : n.value} ${place.text.replace(/^(number )?\d+\s+/i, "")}`,
            numbers: [n],
          };
        }
    }
    // A second organisation, when the customer is another one: "Westbrook Library extension, client is Carrow County".
    if (c && !place) {
      const site = who
        .filter(
          (p) =>
            p !== c &&
            p.score > 0 &&
            key(p.text) !== key(c!.text) &&
            p.text.split(" ").length > 1 &&
            p.text.split(" ").some((x) => BUSINESS.has(x.toLowerCase()) || HOMES.has(x.toLowerCase())),
        )
        .sort((a, b) => a.from - b.from)[0];
      if (site) place = site;
    }
    return { customer: c, place, found: [...who, ...spots] };
  };
  const cue =
      /^(and )?(then|next|after|second|the second|the next|job (two|three)|stop (two|three|four)|the other|the last|last one|lastly|finally|third|the third|number (two|three)|from there|later|straight|on to|over to|this afternoon|in the afternoon|moving on|other one|another one|also did)\b/,
    within =
      /\b((the |my )?(second|other|next|last|third|final) (one|job|stop|call|visit|house|place|customer|client|was|is)|stop (two|three|four)|job (two|three|four)|straight on(to| to)|then (it was|on to|over to|i went|i was|we went|from|down to|across to|up to)|after (lunch|that) i (went|was)|went (on )?to)\b/;
  const heading =
    /^(and |then |so |right |okay )*(((stop|job|call|visit|customer|number|house) (two|three|four|five))|((the )?(second|third|next|other|last) (one|job|stop|call|visit|house|place|customer)))\b/;
  const parts: { from: number; to: number }[] = [];
  let from = 0,
    start = 0;
  const counted = /\b(two|three|four|both|couple of|few|mixed|second|other|all three|calls|houses|jobs|stops|rounds?)\b/.test(
    t.map((x) => x.w).join(" "),
  );
  // Who and where the current part is about. A new part starts when somebody or somewhere else is announced.
  let who: string | null = null,
    where: string | null = null;
  const names = new Set<string>();
  const spot = (p: Found | null) => (p && p.score >= 3 ? key(p.text.replace(/,.*/, "")) + (p.numbers?.length ?? 0) : null);
  if (counted)
    list.forEach(([a, b], s) => {
      const line = t
          .slice(a, b + 1)
          .map((x) => x.w)
          .join(" "),
        here = pick(a, b),
        name = here.customer && here.customer.score >= 2.6 ? key(here.customer.text) : null,
        place = spot(here.place);
      const told = cue.test(line) || within.test(line),
        fresh =
          (name !== null && who !== null && name !== who && !names.has(name)) ||
          (place !== null && where !== null && place !== where && name !== who);
      if (
        s &&
        (who !== null || where !== null) &&
        ((heading.test(line) && (name !== null || place !== null) && name !== who) || (told && fresh))
      ) {
        parts.push({ from, to: a - 1 });
        from = a;
        who = name;
        where = place;
        if (name) names.add(name);
        return;
      }
      if (who === null && name) {
        who = name;
        names.add(name);
        if (!parts.length && s) start = a;
      }
      where ??= place;
    });
  parts.push({ from, to: t.length - 1 });
  const out = parts.map((p, k) => ({
    start: k ? p.from : start,
    clauses: clauses.filter((c) => c.from >= p.from && c.from <= p.to),
    ...pick(p.from, p.to),
  }));
  if (out.length > 1) {
    // A clause that names another job's customer belongs to that job.
    const keys = out.map(
      (o) =>
        new Set(
          [
            o.customer ? key(o.customer.text) : "",
            ...(o.customer?.text ?? "")
              .toLowerCase()
              .split(" ")
              .filter((w) => w.length > 3 && !TITLES.has(w) && !BUSINESS.has(w) && !HOMES.has(w))
              .map((w) => single(w)),
          ].filter((w) => w.length > 2),
        ),
    );
    let owner = -1,
      sentence = -1;
    for (const c of clauses) {
      if (c.sentence !== sentence) {
        owner = -1;
        sentence = c.sentence;
      }
      const home = out.findIndex((o) => o.clauses.includes(c)),
        named = keys.findIndex(
          (k, i) =>
            i !== -1 && t.slice(c.from, c.to + 1).some((x) => k.has(single(x.w.replace(/'s$/, ""))) || k.has(x.w.replace(/'s$/, ""))),
        ),
        biz =
          named < 0
            ? out.findIndex(
                (o) =>
                  o.customer &&
                  t.slice(c.from, c.to + 1).some((x) => BUSINESS.has(x.w) && o.customer!.text.toLowerCase().includes(x.w)) &&
                  out.length === 2,
              )
            : -1;
      if (named >= 0) owner = named;
      else if (biz >= 0) owner = biz;
      const goes = owner >= 0 ? owner : home;
      if (goes !== home) {
        out[home]!.clauses = out[home]!.clauses.filter((x) => x !== c);
        out[goes]!.clauses.push(c);
      }
    }
  }
  return out;
}
const rateOf = (n: Num) => n.value;

function fill(
  t: Token[],
  clauses: Clause[],
  nums: Num[],
  when: When[],
  part: Part1,
  was: Map<Num, Num>,
  marks: { at: number; to: number }[],
  recorded: string,
): Job {
  const job = emptyJob(),
    inJob = (i: number) => clauses.some((c) => c.from <= i && i <= c.to),
    at = (i: number) => clauses.find((c) => c.from <= i && i <= c.to),
    mine = nums.filter((n) => inJob(n.from));
  const cueBetween = (a: number, b: number) => marks.some((m) => m.at >= a && m.at <= b),
    withOld = (n: Num): (Piece | null)[] => [was.get(n) ?? null, n];
  if (part.customer) job.customer = said(part.customer.text, part.customer);
  if (part.place)
    job.place = said(
      part.place.text,
      part.place,
      ...(part.place.numbers ?? []).filter((n) => n.from > part.place!.to || n.to < part.place!.from),
    );
  const sentenceOf = (c: Clause) => clauses.filter((x) => x.sentence === c.sentence),
    used = new Set<Num>();
  const lineOf = (c: Clause) => shape(t, nums, Math.min(...sentenceOf(c).map((x) => x.from)), Math.max(...sentenceOf(c).map((x) => x.to)));

  // The day of the work: said in a clause that is not about the future or about something that happened to someone.
  const days = when.filter(
    (d) =>
      d.day &&
      d.kind !== "future" &&
      inJob(d.from) &&
      at(d.from)!.label !== "task" &&
      !(at(d.from)!.label === "problem" && !/^(today|this|yesterday)/.test(d.words) && at(d.from)!.sure > 0.6) &&
      !/^(since|until|till|by|from|every)$/.test(t[d.from - 1]?.w ?? "") &&
      !/\b(usual|usually|had|happened|called|rang)\b/.test(at(d.from)!.label === "other" ? "" : at(d.from)!.text) &&
      d.day! <= recorded,
  );
  if (days.length) {
    let d = days[0]!;
    const later = days[days.length - 1]!;
    if (later.day !== d.day) {
      if (cueBetween(d.to, later.from) || /\b(that was|did it|was (on|yesterday)|these were|it was)\b/.test(at(later.from)!.text))
        d = later;
      else if (/^today|^this/.test(later.words) && !/^(today|this|yesterday)/.test(d.words)) d = later;
    }
    job.date = said(d.day!, d);
  }

  hours();
  prices();
  lists();
  return job;

  function hours() {
    const good = mine.filter(
      (n) =>
        n.kind === "hours" &&
        n.per === undefined &&
        n.value > 0 &&
        n.value <= 24 &&
        (() => {
          const c = at(n.from)!,
            text = shape(t, nums, c.from, c.to).text;
          return (
            !(c.label === "task" && c.sure > 0.5) &&
            !/^(for lunch|for a break|break)/.test(
              t
                .slice(n.to + 1, n.to + 4)
                .map((x) => x.w)
                .join(" "),
            ) &&
            !/\b(sitting|traffic|drive|driving|away|late|ago|every|within|in (an?|#\d+) $|let you know|usually)\b/.test(text) &&
            !/^(after|within|in|every|per|another|next)$/.test(t[n.from - 1]?.w ?? "")
          );
        })(),
    );
    // "from nine till half past eleven", "started at eight, knocked off at one", "on site at seven thirty, off at eleven".
    const clock = (n: Num | undefined) =>
      !n || n.per || n.currency
        ? null
        : n.kind === "clock"
          ? n.value
          : n.kind === "plain"
            ? n.pair && n.pair[1] < 60 && n.pair[0] <= 12
              ? n.pair[0] + n.pair[1] / 60
              : n.value <= 12 && Number.isInteger(n.value)
                ? n.value
                : null
            : null;
    let range: Said<number> | null = null;
    const sents = [...new Set(clauses.map((c) => c.sentence))].map((s) =>
      clauses.filter((c) => c.sentence === s && !(c.label === "task" && c.sure > 0.6)),
    );
    for (const [k, group] of sents.entries()) {
      if (!group.length) continue;
      const from = group[0]!.from,
        next = sents[k + 1]?.length ? sents[k + 1]![sents[k + 1]!.length - 1]!.to : null,
        to = Math.max(group[group.length - 1]!.to, next ?? 0),
        s = shape(t, nums, from, Math.max(from, to));
      const m =
        /\b(?:from|between) (?:about |around |just after |just before )?#(\d+)(?: in the morning| this morning)? ?,? (?:till|until|to|and|through to|'til|til)(?: about| around| just after| just before)? #(\d+)/.exec(
          s.text,
        ) ??
        /(?<!\b(?:past|quarter|half) )#(\d+) ?,? (?:till|until|through to|til)(?: about| around)? #(\d+)/.exec(s.text) ??
        /\b(?:started|start|got there|arrived|on site|kicked off|began|there|got in|in|turned up|clocked on|rocked up|got going)(?: work)?(?: at| about| around| just after| from| by)* #(\d+)[^#]{0,40}?\b(?:finished|stopped|knocked off|left|off|done|packed up|wrapped up|out|gone|clocked off|away|finish|till|until)(?: up)?(?: at| about| around| by| just after)* #(\d+)/.exec(
          s.text,
        );
      if (!m) continue;
      const a = nums[Number(m[1])],
        b = nums[Number(m[2])],
        x = clock(a),
        y = clock(b);
      if (x === null || y === null || !a || !b) continue;
      let d = y - x;
      if (d <= 0) d += 12;
      if (d > 0 && d <= 14) range = said(Math.round(d * 100) / 100, a, b);
    }
    const loud = (n: Num) =>
      /\b(total|all in|altogether|in all|call it|took|spent|labou?r)\b/.test(shape(t, nums, at(n.from)!.from, at(n.from)!.to).text) ? 1 : 0;
    if (good.length) {
      let n = good[0]!;
      const last = good[good.length - 1]!;
      if (last !== n && last.value !== n.value) {
        if (cueBetween(n.to, last.from) || was.has(last)) n = last;
        else n = [...good].sort((a, b) => loud(b) - loud(a) || a.from - b.from)[0]!;
      }
      if (!range || loud(n) || cueBetween(range.said[0]![0], n.from) || n.value > range.value * 0.6) {
        job.hours = said(n.value, ...withOld(n));
        const other = good.find((x) => x.value !== n.value && !was.has(n) && !cueBetween(Math.min(x.to, n.to), Math.max(x.from, n.from)));
        if (other) {
          job.hours.check = "Two different times were said";
          job.hours.options = [n.value, other.value];
        }
        return;
      }
    }
    if (range) {
      job.hours = range;
      range.check = undefined;
      delete range.check;
    }
  }

  function prices() {
    const every0 = things(
      t,
      nums,
      clauses.length ? Math.min(...clauses.map((c) => c.from)) : 0,
      clauses.length ? Math.max(...clauses.map((c) => c.to)) : -1,
    ).filter((x) => inJob(x.from));
    const every = every0.filter(
      (x) => ![part.customer, part.place, ...part.found.filter((p) => p.score > 1.5)].some((p) => p && p.from <= x.to && p.to >= x.from),
    );
    const cash: Record<string, number> = {};
    for (const n of mine) if (n.currency) cash[n.currency] = (cash[n.currency] ?? 0) + 1;
    const cur = Object.entries(cash).sort((a, b) => b[1] - a[1])[0]?.[0] as Currency | undefined;
    if (cur)
      job.currency = said(
        cur,
        mine.find((n) => n.currency === cur),
      );
    if (!cur && mine.some((n) => n.kind === "money")) {
      /* pence or cents alone: no currency said */
    }
    // Tax.
    for (const c of clauses) {
      const s = shape(t, nums, c.from, c.to),
        line = lineOf(c),
        m = /\b(?:vat|v a t|tax)\b[^#]{0,25}#(\d+)/.exec(line.text) ?? /#(\d+)[^#]{0,14}\b(?:vat|v a t|tax)\b/.exec(line.text),
        no = /\b(no vat|no v a t|no tax|tax free|vat free|zero rated|without vat|no sales tax|tax exempt|exempt from (vat|tax))\b/.exec(
          s.text,
        );
      if (no) {
        const i = s.at(no.index + 1);
        job.tax = said(0, [i, Math.min(c.to, i + no[0].split(" ").length - 1)]);
      }
      if (m) {
        const n = nums[Number(m[1])]!;
        if (
          (n.kind === "percent" || (n.kind === "plain" && n.value <= 30 && /\b(vat|tax)( is| at|'s| of| rate)* #/.test(line.text))) &&
          inJob(n.from) &&
          !used.has(n)
        ) {
          const v = n.pair ? n.value : n.value;
          if (v <= 40) {
            job.tax = said(v, ...withOld(n));
            used.add(n);
          }
        }
      }
    }
    for (const n of mine)
      if (n.kind === "percent" && !used.has(n)) {
        const near = t.slice(Math.max(0, n.from - 40), n.from).some((x) => /^(vat|tax)$/.test(x.w));
        if (near && job.tax && (was.has(n) || cueBetween(job.tax.said[0]![1], n.from))) {
          job.tax = said(n.value, ...withOld(n));
        }
        used.add(n);
      }
    if (job.tax) {
      const words = marks.filter((m) => m.at > job.tax!.said[job.tax!.said.length - 1]![1]);
      for (const m of words) {
        const n = mine.find(
          (x) =>
            x.from > m.at &&
            x.from - m.to < 12 &&
            x.kind === "plain" &&
            x.value > 0 &&
            x.value < 30 &&
            Math.abs(x.value - job.tax!.value) <= 1.01 &&
            !x.per &&
            !used.has(x),
        );
        if (n) {
          job.tax = said(n.value, [job.tax.said[0]![0], job.tax.said[0]![1]], n);
          used.add(n);
        }
      }
    }

    const value = (n: Num, kind: "part" | "labor"): { v: number; other?: number } => {
      if (!n.pair) return { v: n.value };
      const whole = n.pair[0] * 100 + n.pair[1],
        split = Math.round((n.pair[0] + n.pair[1] / 100) * 100) / 100;
      if (n.kind === "money" && n.value !== whole) return { v: n.value };
      if (kind === "labor") return { v: whole, ...(n.pair[0] >= 10 ? { other: split } : {}) };
      return n.pair[0] <= 2 ? { v: whole, ...(n.currency ? {} : { other: split }) } : { v: split, other: whole };
    };
    const hold = <T>(s: Said<T>, o: { v: T; other?: T }): Said<T> =>
      o.other === undefined ? s : { ...s, check: "This can be heard in two ways", options: [o.v, o.other] };
    // Price per hour.
    const perHour = mine.filter(
      (n) =>
        n.per === "hour" &&
        !/\b(charges|he gets|she gets|they pay their|cousin|mate)\b/.test(at(n.from)!.text) &&
        !/\bput(ting)? (mine|it) up\b/.test(at(n.from)!.text),
    );
    for (const n of perHour) {
      const o = value(n, "labor");
      used.add(n);
      if (!job.rate || cueBetween(job.rate.said[0]![1], n.from) || was.has(n)) job.rate = hold(said(o.v, ...withOld(n)), o);
    }
    if (!job.rate)
      for (const c of clauses) {
        const s = shape(t, nums, c.from, c.to),
          m =
            /\b(?:hourly rate|my rate|rate|per hour|an hour)(?:'s| is| of| at|'s at| stays at)* #(\d+)/.exec(s.text) ??
            /\bon #(\d+) an hour\b/.exec(s.text);
        if (m) {
          const n = nums[Number(m[1])]!;
          if ((n.kind === "money" || n.kind === "plain") && !used.has(n) && !/\b(tax|vat|day rate)\b/.test(s.text)) {
            const o = value(n, "labor");
            job.rate = said(o.v, ...withOld(n));
            used.add(n);
          }
        }
      }

    const moneyish = mine.filter(
      (n) =>
        !used.has(n) &&
        (n.kind === "money" ||
          (n.kind === "plain" &&
            (() => {
              // "the sensor was fifteen", with no currency word, counts only beside a real price or with "each".
              if (n.per === "each") return true;
              const s = lineOf(at(n.from)!),
                k = nums.indexOf(n),
                before = t[n.from - 1]?.w ?? "",
                b2 = t[n.from - 2]?.w ?? "",
                stop = Boolean(t[n.to]!.end) || n.to >= t.length - 1 || /^(for|and|plus|but|so|each|on|that's)$/.test(t[n.to + 1]!.w);
              if (was.has(n) && was.get(n)!.kind === "money") return true;
              if (!stop) return false;
              const cost =
                  /^(was|were|is|cost|at|be|came|to|for|me|another|only|just|it's|that's|agreed|flat|fixed|set|charge|charging|charged|of|labor|labour)$/.test(
                    before,
                  ) ||
                  /'s$/.test(before) ||
                  (t[n.from - 1]?.end === "," && n.pair !== undefined),
                near =
                  /\b(flat|fixed|labou?r|agreed)\b/.test(s.text) ||
                  nums.some((m) => m !== n && m.kind === "money" && Math.abs(m.from - n.from) < 22);
              if (
                !/\b(a|the) flat #/.test(s.text) &&
                new RegExp(`\\b(number|flat|unit|plot|half|quarter|at|by|till|from|past|to) #${k}\\b`).test(s.text) &&
                !/^(cost|came|me)$/.test(b2) &&
                !n.pair &&
                !FEE.test(s.text)
              )
                return false;
              return cost && near && n.value >= 0.5;
            })())),
    );
    const ledger: { n: Num; thing: Thing | null }[] = [];
    for (const n of moneyish) {
      const c = at(n.from)!,
        s = shape(t, nums, c.from, c.to),
        k = nums.indexOf(n),
        line = lineOf(c);
      if (c.label === "task" && c.sure > 0.55 && !FEE.test(s.text)) continue;
      if (
        HYPOTHETICAL.test(line.text) &&
        !/\bagreed\b/.test(line.text) &&
        !was.has(n) &&
        !(n.currency && /\b(used|put|fitted|replaced|changed)\b/.test(s.text))
      ) {
        used.add(n);
        continue;
      }
      // The words that belong to this price: back to the last price or sentence start, forward to the next.
      const spot = line.text.indexOf(`#${k} `) < 0 ? line.text.indexOf(`#${k}`) : line.text.indexOf(`#${k} `),
        priors = [...line.text.slice(0, spot).matchAll(/#(\d+)/g)].filter((m) => {
          const x = nums[Number(m[1])]!;
          return x.kind === "money" || x.per;
        }),
        later = [...line.text.slice(spot + 2).matchAll(/#(\d+)/g)].filter((m) => {
          const x = nums[Number(m[1])]!;
          return x.kind === "money" || x.per;
        })[0];
      const back = line.text.slice(priors.length ? priors[priors.length - 1]!.index! + priors[priors.length - 1]![0].length : 0, spot),
        ahead = line.text.slice(spot + `#${k}`.length, later ? spot + 2 + later.index! : undefined),
        afterStop = ahead.split(/ [,.] /)[0]!,
        beforeStop = back
          .split(/ [,.] /)
          .slice(-2)
          .join(" , ");
      const fa = FEE.exec(` ${afterStop} `),
        fb = FEE.exec(` ${beforeStop} `),
        fee =
          fa &&
          fa.index < 28 &&
          /^ *(for|of|on|pounds?|dollars?|worth|to cover|in|the|a|an|emergency|service|call|callout|travel|parking|trip|diagnostic|permit|disposal|dump|delivery|fee|charge|mileage|\w+ (fee|charge))\b/.test(
            afterStop,
          )
            ? fa
            : fb && !/\bgarbage disposal\b/.test(beforeStop)
              ? fb
              : null;
      const o1 = value(n, "labor");
      if (fee && !/\bgarbage disposal\b/.test(fee[0])) {
        const side = fee === fa ? spot + `#${k}`.length : spot - beforeStop.length,
          i = line.at(Math.max(0, line.text.indexOf(fee[0].trim(), Math.max(0, side - 2)))),
          len = fee[0].trim().split(/\s+/).length;
        let words: [number, number] = [i, Math.min(t.length - 1, i + len - 1)];
        while (words[1] > words[0] && /^(to|the|a|and|for|of)$/.test(t[words[1]]!.w)) words[1]--;
        const same = job.fees.find((f) => single(f.name.value.toLowerCase().split(" ")[0]!) === single(t[words[0]]!.w));
        used.add(n);
        if (same) {
          if (!same.price || was.has(n) || cueBetween(same.price.said[0]![1], n.from)) same.price = said(o1.v, ...withOld(n));
        } else job.fees.push({ name: said(quote(t, ...words), words), price: said(o1.v, ...withOld(n)) });
        continue;
      }
      const around = ` ${beforeStop} #${k} ${afterStop} `,
        partAhead = /^ *(?:for|on) (?:the |a |an |some |two |my |his |her )?(\w+)/.exec(afterStop);
      if (
        (n.per !== "each" &&
          (FLAT.test(around) ||
            (n.pair === undefined &&
              /^ *(it's|its|that's|that'll be|that is|comes to|call it) *$/.test(beforeStop.split(" , ").pop()!) &&
              /\b(same as|for the (job|lot|visit|day)|the lot)\b/.test(ahead))) &&
          !(
            partAhead &&
            !/^(job|labour|labor|lot|whole|treatment|visit|work|clean|service|day|two|both)$/.test(partAhead[1]!) &&
            !/\b(flat|fixed|agreed)\b/.test(around)
          )) ||
        (/\bpays?\b/.test(beforeStop) && !/\bhour\b/.test(ahead))
      ) {
        used.add(n);
        if (!job.fixed || was.has(n) || cueBetween(job.fixed.said[0]![1], n.from) || /\bthe lot\b/.test(around))
          job.fixed = hold(said(o1.v, ...withOld(n)), o1);
        continue;
      }
      ledger.push({ n, thing: owner(n, every, was) });
    }
    const loose: Num[] = [];
    for (const [li, { n, thing }] of ledger.entries()) {
      const prior = li ? ledger[li - 1]! : null,
        twin = prior && prior.n.value === n.value && n.from - prior.n.to < 8 ? job.parts[job.parts.length - 1] : undefined;
      if (twin?.price) {
        if (n.per && n.per !== "hour") twin.each = true;
        continue;
      }
      if (!thing) {
        loose.push(n);
        continue;
      }
      const o = value(n, "part"),
        twins = every.filter((x) => x.head === thing.head && x !== thing),
        qtyFrom =
          thing.qty !== null && !(thing.qty === 1 && t[thing.qtyFrom![0]]!.w === "the")
            ? thing
            : ([...twins].reverse().find((x) => x.qty !== null && x.from < n.from && !(x.qty === 1 && t[x.qtyFrom![0]]!.w === "the")) ??
              twins.find((x) => x.qty !== null && x.qty > 1) ??
              (thing.qty !== null ? thing : null));
      let qty = qtyFrom?.qty ?? null,
        qf = qtyFrom?.qtyFrom ?? null;
      const each = n.per !== undefined && n.per !== "hour";
      if (qty === null || (qtyFrom && qtyFrom !== thing && each)) {
        const done = [...nums]
          .reverse()
          .find(
            (x) =>
              x.kind === "plain" &&
              !x.per &&
              x.from < n.from &&
              n.from - x.to < 25 &&
              /^(replaced|used|fitted|changed|installed)$/.test(t[x.from - 1]?.w ?? "") &&
              (Boolean(t[x.to]!.end) || /^(and|of)$/.test(t[x.to + 1]?.w ?? "")),
          );
        if (done) {
          qty = done.value;
          qf = [done.from, done.to];
        }
      }
      if (qty === null) {
        const after =
          nums.find(
            (x) =>
              x.kind === "plain" &&
              !x.per &&
              x.from > n.to &&
              x.from - n.to <= 6 &&
              /^(used|using|had|took|of|need|needed)$/.test(t[x.from - 1]?.w ?? "") &&
              (Boolean(t[x.to]!.end) ||
                x.to === t.length - 1 ||
                /^(of|and|litres?|liters?|metres?|meters?|quarts?|gallons?|bags?|boxes|tubs?|tins?|rolls?|packs?|lengths?|sheets?|feet)$/.test(
                  t[x.to + 1]!.w,
                )),
          ) ??
          nums.find(
            (x) =>
              x.kind === "plain" &&
              !x.per &&
              x.from > n.to &&
              x.from - n.to <= 4 &&
              t[x.to + 1]?.w === "of" &&
              /^(them|those|these)$/.test(t[x.to + 2]?.w ?? ""),
          );
        if (after) {
          qty = after.value;
          qf = [after.from, after.to];
        }
      }
      const longest = [thing, ...twins].sort((a, b) => b.to - b.from - (a.to - a.from))[0]!,
        show = thing.to - thing.from >= 1 ? thing : longest;
      const found = job.parts.find(
        (p) =>
          single(p.name.value.toLowerCase().split(" ").pop()!) === thing.head &&
          (!p.price || was.has(n) || cueBetween(p.price.said[0]![1], n.from)),
      );
      const price = hold(said(o.v, ...withOld(n)), o);
      if (found) {
        found.price = price;
        found.each = each || (found.each && !was.has(n));
        continue;
      }
      job.parts.push({ name: said(quote(t, show.from, show.to), show), qty: qty === null ? null : said(qty, qf), price, each });
    }
    // A price with nothing to hang it on, in a note with no other price for the work: ask, rather than drop it.
    if (loose.length && !job.fixed && !job.rate && loose.length === 1 && !job.parts.some((p) => p.price)) {
      const n = loose[0]!,
        o = value(n, "labor");
      job.fixed = { ...said(o.v, ...withOld(n)), check: "What is this price for?" };
    }
    // Parts with no price: "used two bottles of floor cleaner", "fitted a new tap".
    for (const c of clauses) {
      if (c.label === "task" || (c.label === "other" && !/\bused\b/.test(c.text)) || c.label === "problem") continue;
      const text = shape(t, nums, c.from, c.to);
      for (const m of text.text.matchAll(
        /\b(used|using|went through|got through|put (?:in|on|down|up)|fitted|installed|supplied|soldered in|put)(?: up| about| only| just| in| on)* (?=(?:a |an |the |some |#\d+ |new |half |another |last ))/g,
      )) {
        const i = text.at(m.index! + m[0].length),
          uses = /used|using|through/.test(m[1]!),
          first = every.find((y) => y.to >= i && (y.qtyFrom?.[0] ?? y.from) <= i + 3 && y.from <= i + 5 && y.from <= c.to && y.from >= i);
        // "Used a box of screws and two tubes of sealant": the list goes on.
        const list = first ? [first] : [];
        for (let next = first; uses && next;) {
          const last: Thing = next;
          next = every.find(
            (y) =>
              y.from > last.to &&
              y.from - last.to <= 6 &&
              t[last.to]!.end !== "." &&
              t.slice(last.to + 1, y.qtyFrom?.[0] ?? y.from).every((w) => /^(and|some|a|of|the|new|plus|also)$/.test(w.w)),
          );
          if (next) list.push(next);
        }
        for (const x of list) {
          const named = job.parts.some(
            (p) =>
              single(p.name.value.toLowerCase().split(" ").pop()!) === x.head ||
              (p.name.said[0]![0] <= x.to && p.name.said[0]![1] >= x.from),
          );
          const vague = MASS.has(x.head) && /some |a bit|a (little|lot)/.test(text.text.slice(m.index!, m.index! + m[0].length + 8));
          const charged = job.fees.some((f) => f.name.said[0]![0] <= x.to && f.name.said[0]![1] >= x.from);
          if (named || charged || isTool(x) || /^(call|coat|hand|foot|look|note|sign)$/.test(x.head)) continue;
          if (!uses && !x.new && !(x.qty !== null && x.qty > 1) && !vague) continue;
          job.parts.push({
            name: said(quote(t, x.from, x.to), x),
            qty: x.qty === null ? null : said(x.qty, x.qtyFrom),
            price: null,
            each: false,
          });
        }
      }
    }
    // "Forget the trip charge."
    for (const c of clauses)
      if (CANCEL.test(c.text)) {
        const w = new Set(t.slice(c.from, c.to + 1).map((x) => single(x.w)));
        job.fees = job.fees.filter(
          (f) =>
            !f.name.value
              .toLowerCase()
              .split(" ")
              .some((x) => w.has(single(x)) && x.length > 2),
        );
      }
  }

  /** The thing a price belongs to. */
  function owner(n: Num, every: Thing[], old: Map<Num, Num>): Thing | null {
    const after = t[n.to + 1]?.w,
      near = every.filter((x) => x.from > n.to && x.from - n.to <= 4)[0];
    if (!t[n.to]!.end && /^(for|on)$/.test(after ?? "") && near && !/^(job|labour|labor|visit)$/.test(near.head)) return near;
    if (!t[n.to]!.end && after === "worth" && near) return near;
    const start = old.get(n)?.from ?? n.from,
      sent = at(n.from)!.sentence,
      before = every.filter((x) => x.to < start && !isTool(x));
    let i = start - 1,
      pronoun = false;
    while (
      i >= 0 &&
      (/^(was|were|is|are|be|came|come|comes|to|cost|costs|costing|at|ran|run|me|that|one|ones|those|these|only|about|it|they|which|just|for|of|on|in|up|down|and|them|it's|that's|they're|they|another|all|in|there|out|price|priced|each|sorry|well|so|i|got|paid|charged|did|not|now|the|a|an)$/.test(
        t[i]!.w,
      ) ||
        nums.some((m) => m.from <= i && i <= m.to && m.kind === "plain"))
    ) {
      if (/^(it|that|one|they|those|these|it's|that's|them|they're)$/.test(t[i]!.w)) pronoun = true;
      if (/^(the|a|an)$/.test(t[i]!.w) && i < start - 1) break;
      i--;
    }
    const hit = before.filter((x) => x.to <= i || x.to < start).pop();
    if (!hit) return null;
    const c = at(hit.from)!;
    if (start - hit.to > (pronoun || old.has(n) ? 24 : 12) && at(hit.from)!.sentence !== sent) return null;
    // "a new catch on the garden gate, that was four pounds": the catch, not the gate.
    const here = before.filter((x) => x.from >= c.from);
    let pick = hit;
    if (
      /^(on|under|in|to|off|behind|for|over|above|round|around|at|inside|into|onto|from|beside|between|by|with)$/.test(
        t[hit.from - 1]?.w ?? "",
      ) ||
      (/^(the|his|her|my|their|a|an)$/.test(t[hit.from - 1]?.w ?? "") &&
        /^(on|under|in|to|off|behind|for|over|above|round|around|at|inside|into|onto|from|beside|between|by|with)$/.test(
          t[hit.from - 2]?.w ?? "",
        ))
    ) {
      const inside = here.filter((x) => x !== hit && x.to < hit.from).pop();
      if (inside && !t.slice(hit.to + 1, start).some((x) => x.w === "was" && false)) pick = inside;
    }
    return pick;
  }

  function lists() {
    const seen = new Set<string>(),
      add = (to: Item[], c: Clause, subject: boolean) => {
        const [a, b] = trim(t, c.from, c.to, subject);
        const text = quote(t, a, b),
          k = text.toLowerCase();
        if (b < a || seen.has(k) || !text) return;
        seen.add(k);
        // "It's rusted right through": say what "it" is, using the last thing that was named.
        const it =
          /^(it|it's|they|they're|that's)$/.test(t[a]!.w) && to === job.problems
            ? things(t, nums, Math.max(0, clauses[Math.max(0, clauses.indexOf(c) - 1)]!.from), a - 1)[0]
            : undefined;
        if (it && a - it.to < 16) {
          to.push({
            text: {
              ...said(`${quote(t, it.from, it.to)}: ${text[0]!.toLowerCase()}${text.slice(1)}`, it, [a, b]),
              ...(c.sure < 0.5 ? { check: "Not sure this belongs here" } : {}),
            },
          });
          return;
        }
        to.push({
          text: { ...said(text, [a, b]), ...(c.check ? { check: c.check } : c.sure < 0.5 ? { check: "Not sure this belongs here" } : {}) },
        });
      };
    for (const c of clauses) {
      const words = c.text.split(" ");
      if (words.length < 2 && !(words.length === 1 && isDone(words[0]!) && c.label === "work")) continue;
      if (c.label === "work" && c.sure >= 0.45 && (c.check || words.some((w) => isPast(w)))) add(job.work, c, true);
      else if (
        c.label === "money" &&
        isDone(words.find((w) => !/^(i|we|i've|we've|and|then|just|also)$/.test(w)) ?? "") &&
        !/^(did|got|gave|took|threw|came)\b/.test(c.text) &&
        things(t, nums, c.from, c.to).length
      )
        add(job.work, c, true);
      else if (c.label === "problem" && c.sure >= 0.45) add(job.problems, c, false);
      else if (c.label === "task" && c.sure >= 0.45) task(c);
    }
  }
  function task(c: Clause) {
    let [a, b] = trim(t, c.from, c.to);
    const w = t.slice(a, b + 1).map((x) => x.w),
      text = w.join(" ");
    let who: Maybe<string> = null,
      from = a;
    const me =
      /^(and |then )?(i told (him|her|them) i'd|i said i'd|i promised i'd|i'll|we'll|i'm|we're|i|we|i've|we've|remind me to|remind me|gotta|need to|got to|i'd|let me|must|have to)\b/.exec(
        text,
      );
    if (me && (/i'd$/.test(me[0]) || !/^(i|we|i'm) (think|said|told|don't|reckon|hope|noticed|suppose|didn't)\b/.test(text))) {
      who = said("Me", [a, a]);
      const lead =
        /^((i|we|i've|we've|i'm|we're|i'll|we'll|i'd|remind me|gotta|need to|got to|must|have to)( (will|still|also|just|then|now|really|probably|am|are|need|have|has|got|going|gonna|gotta|supposed|want|must|should|ought|better|to))*) (?=\w)/.exec(
          text,
        );
      if (lead) {
        const n = lead[1]!.split(" ").length;
        if (a + n < b) from = a + n;
      }
    } else {
      const modal = w.findIndex(
          (x, i) =>
            i > 0 &&
            (/^(is|are|will|needs?|has|have|wants?|should|must|ought|gonna|was|can|could|to|still|said)$/.test(x) ||
              /^(he'll|she'll|they'll)$/.test(x)),
        ),
        poss = w.findIndex(
          (x, i) =>
            /'(s|ll)$/.test(x) &&
            (isPersonal(t, a + i, w) || PEOPLE.has(x.replace(/'(s|ll)$/, ""))) &&
            /(ing|gonna|got|to|will|supposed)$/.test(w[i + 1] ?? ""),
        ),
        last = poss >= 0 && (modal < 0 || poss < modal) ? poss : modal - 1;
      if (/^(somebody|someone|anybody|nobody|it|it's|that|there|there's)$/.test(w[0]!)) {
        /* nobody was named */
      } else if (/^(she|he|they|she's|he's|they're|she'll|he'll|they'll)$/.test(w[0]!)) {
        const people = [...part.found].filter((p) => p.score > -5 && p.to < a && !p.numbers).sort((x, y) => x.to - y.to),
          role = roleBefore(a),
          named = people[people.length - 1],
          who1 =
            role && (!named || role[0] > named.from)
              ? said(quote(t, role[0], role[1]), role)
              : part.customer && !named
                ? said(part.customer.text, part.customer, [a, a])
                : named
                  ? said(named.text, named, [a, a])
                  : null;
        if (who1) who = { ...who1, check: `“${t[a]!.raw}” was said. Is this the right person?` };
      } else if (last >= 0 && last < 7) {
        let x = a,
          y = a + last;
        while (x < y && /^(the|then|and|so|also|please|could|can|now)$/.test(t[x]!.w)) x++;
        const span = t.slice(x, y + 1),
          nameLike =
            span.some((k) => PEOPLE.has(k.w.replace(/'(s|ll)$/, "")) || TITLES.has(k.w)) ||
            (span.every((k) => k.cap || /^(and|the|from|of)$/.test(k.w)) &&
              span.some((k) => k.cap) &&
              !(x === a && !part.found.some((p) => p.from <= x && x <= p.to))) ||
            part.found.some((p) => !p.numbers && p.from >= x && p.to <= y);
        if (nameLike) {
          const person = part.found.find((p) => !p.numbers && p.from >= x && p.to <= y + 1);
          const role = span.some((k) => PEOPLE.has(k.w.replace(/'(s|ll)$/, "")));
          const kin = person && role && /'s$/.test(t[person.to]!.w);
          who =
            person && !kin
              ? said(person.text, person)
              : said(
                  quote(t, x, y)
                    .replace(/['’](s|ll)$/, "")
                    .replace(/ (will|is|has|also|still|said)$/, ""),
                  [x, y],
                );
        }
      }
      const by = /\b(?:the )?(office|landlord|manager|supplier|contractor)\b.*\?$/.exec(text);
      if (!who && by) who = null;
      if (!who) {
        const ask = /^(?:please )?(?:could|can) (the )?(\w+) /.exec(text);
        if (ask && PEOPLE.has(ask[2]!)) {
          const i = a + w.indexOf(ask[2]!);
          who = said(quote(t, ask[1] ? i - 1 : i, i), [ask[1] ? i - 1 : i, i]);
        }
      }
    }
    const end = c.to,
      inSentence = clauses.filter((x) => x.sentence === c.sentence),
      next = inSentence.find((x) => x.from === end + 1),
      reach = next && next.label !== "task" && next.label !== "work" ? next.to : end;
    const some = when.filter((d) => d.from >= c.from && d.to <= reach && d.kind !== "past" && !(d.day && d.day < recorded)),
      best = some.find((d) => d.day) ?? some[0] ?? null;
    let due: Maybe<string> = best ? said(best.day ?? best.words, best) : null;
    if (due && best!.day === null && due.value.split(" ").length > 8) due = null;
    if (b < a || !t.slice(from, b + 1).some((x) => content(x.w) && !when.some((d) => d.from <= t.indexOf(x) && t.indexOf(x) <= d.to)))
      return;
    job.tasks.push({
      text: { ...said(quote(t, from, b), [from, b]), ...(c.sure < 0.5 ? { check: "Not sure this is a task" } : {}) },
      who,
      due,
    });
  }
  function roleBefore(i: number): [number, number] | null {
    for (let k = i - 1; k > Math.max(-1, i - 16); k--) {
      const w = t[k]!.w.replace(/'s$/, "");
      if (PEOPLE.has(w)) return [/^(the|her|his|their)$/.test(t[k - 1]?.w ?? "") ? k - 1 : k, k];
    }
    return null;
  }
}
const isPersonal = (t: Token[], i: number, _w: string[]) => Boolean(t[i]?.cap) || TITLES.has(t[i - 1]?.w ?? "");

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
