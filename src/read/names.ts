// Finds who the job was for and where, from titles, capital letters and the words around them.
import { BUSINESS, DAYS, DOING, HOMES, IRREGULAR, PEOPLE, STREETS, SUBJECT, TITLES } from "./lexicon.ts";
import type { Num } from "./numbers.ts";
import type { Token } from "./tokens.ts";

export interface Found {
  from: number;
  to: number;
  text: string;
  score: number;
  title: boolean;
  numbers?: Num[];
}
const own = (w: string) => w.replace(/'s$|s'$|'$/, ""),
  NEVER = new Set(
    "i ok okay hi hey hello right yes no yeah alright just so and but then the a an this that it he she they we you my our his her its for at in on oh um well now job jobs note notes vat vet tv pvc mdf lpg gas monday morning afternoon evening evening's today tomorrow yesterday hiya cheers thanks also still went did got had was were is are been turned started finished turns tax labour labor parts total rate customer client address site visit called there these those one two three four five six seven eight nine ten first second third last next new old kitchen bathroom boiler garden front back upstairs downstairs who what when where which because if as to from by with not all both some any each every every tested checked need ring their our your some something wait hang book cut use fit put take told say said call come go back start stop stops while there's here".split(
      " ",
    ),
  );
const capital = (t: Token[], i: number) => {
  const x = t[i];
  return Boolean(
    x &&
    x.cap &&
    !NEVER.has(own(x.w)) &&
    !SUBJECT.has(x.w) &&
    !DAYS.has(own(x.w)) &&
    !DOING.has(x.w) &&
    !/^i'/.test(x.w) &&
    !/^\d/.test(x.w),
  );
};
const starts = (t: Token[], i: number) => i === 0 || t[i - 1]!.end === ".";
const text = (t: Token[], a: number, b: number) =>
  t
    .slice(a, b + 1)
    .map((x, k, l) => (k === l.length - 1 ? x.raw.replace(/['’]s$|(?<=s)['’]$/, "") : x.raw))
    .join(" ");

export function places(t: Token[], nums: Num[], from: number, to: number): Found[] {
  const out: Found[] = [],
    starting = new Map(nums.map((n) => [n.from, n])),
    ending = new Map(nums.map((n) => [n.to, n]));
  const house = (n: Num) => (n.pair ? (n.pair[0] === n.pair[1] ? n.pair[0] : n.pair[0] * 100 + n.pair[1]) : n.value),
    usable = (n: Num | undefined): n is Num => Boolean(n && n.kind === "plain" && !n.per && Number.isInteger(house(n)));
  for (let i = from; i <= to; i++) {
    // "14 Mill Lane", "Quarry Street", "the Old Granary".
    if (STREETS.has(own(t[i]!.w)) || HOMES.has(own(t[i]!.w))) {
      while (i < to && !t[i]!.end && capital(t, i) && capital(t, i + 1) && STREETS.has(own(t[i + 1]!.w))) i++;
      const street = STREETS.has(own(t[i]!.w));
      if (
        !t[i]!.cap &&
        !/^(street|road|lane|avenue|drive|close|court|terrace|crescent|gardens)$/.test(own(t[i]!.w)) &&
        !(ending.has(i - 1) || HOMES.has(own(t[i]!.w)))
      )
        continue;
      if (!t[i]!.cap && /^(house|flat|court|tower)$/.test(own(t[i]!.w)) && !/^(old|the)$/.test(t[i - 1]?.w ?? "")) continue;
      if (/^(place|garden|yard)$/.test(t[i]!.w) && !ending.has(i - 2) && !ending.has(i - 3)) {
        let k = i;
        while (k > from && capital(t, k - 1)) k--;
        if (t[k - 1]?.w === "the" || /'s$/.test(t[i - 1]?.w ?? "")) continue;
      }
      if (BUSINESS.has(own(t[i]!.w)) && !street && t[i]!.w !== "hall") continue;
      let a = i;
      const ord = ending.get(i - 1);
      while (
        a > from &&
        !t[a - 1]!.end &&
        (capital(t, a - 1) ||
          (/^(of|the|and)$/.test(t[a - 1]!.w) && t[a - 1]!.cap && a - 1 > from) ||
          /^(saint|st|upper|lower|old|north|south|east|west|great|little|high|church|main|station|park|mill|green|hill)$/.test(
            own(t[a - 1]!.w),
          )) &&
        !TITLES.has(t[a - 1]!.w) &&
        i - a < 4
      )
        a--;
      if (ord && ord.kind === "ordinal" && a === i) a = ord.from;
      for (const back of [1, 2, 3]) {
        const n = ending.get(a - 1 - back),
          between = t.slice(a - back, a);
        if (
          a - back > from &&
          usable(n) &&
          !t[n.to]!.end &&
          (street || HOMES.has(own(t[i]!.w))) &&
          between.every(
            (x) =>
              !x.end &&
              x.w.length > 1 &&
              !/^(of|the|and|a|on|at|in|to|from|for|my|his|her|metres?|feet|foot|hours?|pounds?|dollars?|new|old|bags?|rolls?|big|small|more|front|back|kitchen)$/.test(
                x.w,
              ),
          ) &&
          (between.some((x) => x.cap) ||
            t[i]!.cap ||
            /^(road|street|lane|avenue|drive|close|court|cottages|crescent|terrace|row|way|grove)$/.test(t[i]!.w))
        ) {
          a -= back;
          break;
        }
      }
      const lead = ending.get(a - 1),
        known = a < i,
        number = usable(lead) ? lead : null;
      if (!known && !(number && t[i]!.cap)) {
        if (!(number && street && /^(road|lane|street|avenue|drive|close)$/.test(t[i]!.w) && false)) continue;
      }
      if (!street && !number && !capital(t, i) && !/^the$/.test(t[a - 1]?.w ?? "")) continue;
      if (TITLES.has(t[a - 1]?.w ?? "")) continue;
      let name = text(t, a, i).replace(/(^| )([a-z])(?!\w* of\b)/g, (m, x, y, at, all) =>
          /^(of|the|and|on)\b/.test(all.slice(at + x.length)) ? m : x + y.toUpperCase(),
        ),
        first = a,
        score = (street ? 3 : 1.5) + (number ? 3 : 0),
        last = i;
      const used: Num[] = [];
      if (ord && ord.kind === "ordinal" && first === ord.from) name = `${text(t, ord.from, ord.to)} ${text(t, i, i)}`;
      if (number) {
        used.push(number);
        first = number.from;
        const letter = /^[a-d]$/.test(t[number.to + 1]?.w ?? "");
        name = `${house(number)}${letter ? "" : ""} ${name}`;
      } else {
        const l = t[a - 1]?.w ?? "",
          n2 = ending.get(a - 2);
        if (/^[a-d]$/.test(l) && usable(n2)) {
          used.push(n2);
          first = n2.from;
          name = `${house(n2)}${l.toUpperCase()} ${name}`;
          score += 3;
        }
      }
      // "flat six, Larch House", "unit fourteen, Fortyfoot Lane"
      const pre = (at: number) => {
        const n = ending.get(at),
          w = t[(n?.from ?? 0) - 1]?.w ?? "";
        if (usable(n) && /^(flat|unit|plot|apartment|suite|room|number|lot|house|block)$/.test(w)) {
          used.push(n);
          first = n.from - 1;
          name = /^(number|house)$/.test(w) ? `${house(n)} ${name}` : `${w[0]!.toUpperCase()}${w.slice(1)} ${house(n)}, ${name}`;
          score += 2;
          return true;
        }
        return false;
      };
      if (!pre(first - 1) && t[first - 1]?.w === "the") pre(first - 2);
      if (number && /^(flat|unit|plot|apartment|suite|lot)$/.test(t[first - 1]?.w ?? "")) {
        const w = t[first - 1]!.w;
        first--;
        name = `${w[0]!.toUpperCase()}${w.slice(1)} ${name.replace(/^(\d+\w?) /, "$1, ")}`;
      }
      // "Larch House, number seventeen" and "Orchard End on Tanyard Lane"
      const after = starting.get(last + 2);
      if (!used.length && /^(number|flat|unit|plot)$/.test(t[last + 1]?.w ?? "") && usable(after)) {
        used.push(after);
        name =
          t[last + 1]!.w === "number"
            ? `${house(after)} ${name}`
            : `${t[last + 1]!.w[0]!.toUpperCase()}${t[last + 1]!.w.slice(1)} ${house(after)}, ${name}`;
        last = after.to;
        score += 2;
      }
      if (/^(on|at|in|over|off|from|near|to)$/.test(t[first - 1]?.w ?? "")) score += 0.5;
      const previous = out[out.length - 1];
      if (previous && first - previous.to <= 3 && !(previous.numbers?.length && used.length)) {
        previous.text = `${previous.text}, ${name}`;
        previous.to = last;
        previous.score += score;
        previous.numbers = [...(previous.numbers ?? []), ...used];
      } else out.push({ from: first, to: last, text: name, score, title: false, numbers: used });
      i = last;
    }
  }
  return out;
}

export function people(t: Token[], from: number, to: number, taken: Found[]): Found[] {
  const out: Found[] = [],
    busy = (i: number) => taken.some((p) => p.from <= i && i <= p.to && p.score >= 3);
  for (let i = from; i <= to; i++) {
    const title =
      (TITLES.has(t[i]!.w) && !/^(sir|lady|father|sister|miss)$/.test(t[i]!.w)) ||
      (/^(miss|lady|father|sister|sir)$/.test(t[i]!.w) && capital(t, i + 1));
    if (!title && (!capital(t, i) || busy(i))) continue;
    if (!title && TITLES.has(t[i + 1]?.w ?? "") && !t[i]!.end) continue;
    if (title && TITLES.has(t[i + 1]?.w ?? "")) continue;
    if (busy(i)) continue;
    let a = i,
      b = i;
    if (title) {
      if (t[i + 1]?.w === "and" && TITLES.has(t[i + 2]?.w ?? "")) b = i + 3;
      else b = i + 1;
      if (b > to) continue;
      if (NEVER.has(own(t[b]!.w)) && !t[b]!.cap) continue;
    }
    while (
      b < to &&
      !t[b]!.end &&
      (!/'s$/.test(t[b]!.w) ||
        (BUSINESS.has(own(t[b + 1]!.w)) &&
          (t[b + 1]!.cap || !/^(house|office|offices|shop|garage|place|garden|flat|store|court)$/.test(own(t[b + 1]!.w))))) &&
      !busy(b + 1) &&
      (capital(t, b + 1) ||
        (BUSINESS.has(own(t[b + 1]!.w)) && !title) ||
        (t[b + 1]!.w === "and" && capital(t, b + 2) && !title && !starts(t, i) && !IRREGULAR.has(t[b + 2]!.w))) &&
      b - i < 6
    )
      b += t[b + 1]!.w === "and" ? 2 : 1;
    const w = t.slice(a, b + 1).map((x) => own(x.w)),
      firm = w.some((x) => BUSINESS.has(x) || HOMES.has(x)),
      before = [t[a - 1]?.w ?? "", t[a - 2]?.w ?? "", t[a - 3]?.w ?? ""],
      after = t[b]!.end ? "" : (t[b + 1]?.w ?? ""),
      poss = /'s$|s'$/.test(t[b]!.w);
    let score = title ? 3 : b > a ? 2 : 0.6;
    if (firm) score += 1.5;
    if (starts(t, a) && !title && b === a) score -= 1.4;
    if (
      before[0] === "for" ||
      (before[0] === "the" && before[1] === "for") ||
      (before[0] === "a" && before[1] === "for") ||
      (before[0] === "the" && before[1] === "that's" && /s$/.test(t[b]!.w))
    )
      score += 3;
    if (
      /^(at|to|with|from|did|saw|visited|was|is)$/.test(before[0]!) ||
      (before[0] === "the" && /^(at|to|did|from|was|over|is)$/.test(before[1]!))
    )
      score += 1;
    if (
      /^(customer|client|customer's|client's|name|name's)$/.test(before[0]!) ||
      (/^(is|was)$/.test(before[0]!) && /^(customer|client|name)$/.test(before[1]!))
    )
      score += 4;
    if (poss) score += 1;
    if (
      /^(place|house|house's|job|garden|residence|home|property|account|kitchen|bathroom|flat|visit|building|site|office|yard|roof)$/.test(
        after,
      )
    )
      score += 1.5;
    if (/^(is|will|'ll|needs|has|wants|and|said|says|are|who)$/.test(after) || /'ll$/.test(t[b]!.w)) score -= 0.7;
    if (
      /^(called|named|manager|foreman|electrician|caretaker|owner|landlord|colleague|helper|mate|apprentice|assistant|brother|sister|cousin|son|daughter|wife|husband|neighbour|neighbor|niece|nephew|nurse|driver|lad)$/.test(
        own(before[0]!),
      ) ||
      PEOPLE.has(own(before[0]!))
    )
      score -= 3;
    if (/^(near|opposite|by|past|behind|off)$/.test(before[0]!)) score -= 1;
    if (/^(not|isn't)$/.test(before[0]!)) score -= 6;
    score += Math.max(0, 1.6 - (a - from) / 22);
    if (t[b]!.w.length < 2 || w.every((x) => x.length < 3 && !title)) {
      i = b;
      continue;
    }
    const end = b;
    if (b > a && /^(place|residence|job|property)$/.test(w[w.length - 1]!) && before[0] === "the") b--;
    out.push({ from: a, to: b, text: text(t, a, b), score, title });
    i = end;
  }
  return out;
}
export const key = (s: string) =>
  own(
    s
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => !TITLES.has(w) && !/^(the|and|of)$/.test(w))
      .pop() ?? "",
  ).replace(/s$/, "");
