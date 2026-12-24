// Spoken numbers, money, lengths of time and clock times. Plain code, no guessing: when two readings are possible, both are kept.
import type { Token } from "./tokens.ts";
import type { Currency } from "../types.ts";

export type Kind = "plain" | "money" | "hours" | "percent" | "clock" | "ordinal" | "weight";
export interface Num {
  from: number;
  to: number;
  value: number;
  kind: Kind;
  /** Another way to hear the same words, such as "seven fifty": 7.50 or 750. */
  other?: number;
  /** Spoken as two halves ("three eighteen"). */
  pair?: [number, number];
  currency?: Currency;
  per?: string;
  an?: boolean;
}
const UNIT: Record<string, number> = {
  zero: 0,
  nought: 0,
  naught: 0,
  nil: 0,
  oh: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
};
const TENS: Record<string, number> = {
  twenty: 20,
  thirty: 30,
  forty: 40,
  fourty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
};
const ORD: Record<string, number> = {
  first: 1,
  second: 2,
  third: 3,
  fourth: 4,
  fifth: 5,
  sixth: 6,
  seventh: 7,
  eighth: 8,
  ninth: 9,
  tenth: 10,
  eleventh: 11,
  twelfth: 12,
  thirteenth: 13,
  fourteenth: 14,
  fifteenth: 15,
  sixteenth: 16,
  seventeenth: 17,
  eighteenth: 18,
  nineteenth: 19,
  twentieth: 20,
  thirtieth: 30,
};
const MONEY: Record<string, Currency> = {
  pound: "GBP",
  pounds: "GBP",
  quid: "GBP",
  quids: "GBP",
  doll: "USD",
  dolls: "USD",
  dollar: "USD",
  dollars: "USD",
  buck: "USD",
  bucks: "USD",
  euro: "EUR",
  euros: "EUR",
};
const PENCE: Record<string, Currency | null> = { pence: "GBP", p: "GBP", pee: "GBP", cents: null, cent: null };
export const isMoneyWord = (w: string) => w in MONEY;

/** A number from 1 to 99: "forty two", "seventeen", "7". */
function small(t: Token[], i: number, end: number): { v: number; to: number; digit: boolean } | null {
  const w = t[i]?.w;
  if (w === undefined || i > end) return null;
  if (w in TENS) {
    const n = t[i + 1];
    if (n && i < end && !t[i]!.end && n.w in UNIT && UNIT[n.w]! > 0 && UNIT[n.w]! < 10)
      return { v: TENS[w]! + UNIT[n.w]!, to: i + 1, digit: false };
    return { v: TENS[w]!, to: i, digit: false };
  }
  if (w in UNIT) return { v: UNIT[w]!, to: i, digit: UNIT[w]! < 10 };
  return null;
}
interface Card {
  v: number;
  to: number;
  pair?: [number, number];
  whole: boolean;
  joined?: boolean;
}
function cardinal(t: Token[], i: number, end: number): Card | null {
  const w = t[i]?.w;
  if (w === undefined) return null;
  if (/^\d+(\.\d+)?$/.test(w)) return { v: Number(w), to: i, whole: true };
  if (w === "dozen") return { v: 12, to: i, whole: true };
  let first = small(t, i, end),
    at = i;
  if (!first) {
    if ((w === "a" || w === "an") && ["hundred", "thousand"].includes(t[i + 1]?.w ?? "")) {
      first = { v: 1, to: i, digit: false };
    } else if (w === "a" && t[i + 1]?.w === "dozen") return { v: 12, to: i + 1, whole: true };
    else if (w === "a" && t[i + 1]?.w === "couple") return { v: 2, to: t[i + 2]?.w === "of" ? i + 2 : i + 1, whole: true };
    else return null;
  }
  at = first.to;
  const stop = () => at >= end || Boolean(t[at]!.end);
  // "one nine nine zero": a string of single digits.
  if (first.digit) {
    const d = [first.v];
    let k = at;
    while (k < end && !t[k]!.end) {
      const n = small(t, k + 1, end);
      if (!n?.digit || n.to !== k + 1) break;
      d.push(n.v);
      k = n.to;
    }
    if (d.length >= 3 || (d.length === 2 && d[1] === 0 && t[k]!.w !== "oh")) return { v: Number(d.join("")), to: k, whole: true };
  }
  let total = 0,
    part = first.v,
    big = false;
  const next = () => (stop() ? undefined : t[at + 1]?.w);
  if (next() === "hundred") {
    part *= 100;
    at++;
    big = true;
    const and = next() === "and" ? 1 : 0,
      n = stop() ? null : small(t, at + 1 + and, end);
    if (n && !(and && t[at + 1]!.end) && t[n.to + 1]?.w !== "hundred" && !(and && ["hours", "hour"].includes(t[n.to + 1]?.w ?? ""))) {
      part += n.v;
      at = n.to;
    }
  }
  if (next() === "thousand") {
    total = part * 1000;
    part = 0;
    at++;
    big = true;
    const and = next() === "and" ? 1 : 0,
      n = cardinal(t, at + 1 + and, end);
    if (n && n.v < 1000) {
      part = n.v;
      at = n.to;
    }
  }
  if (big) return { v: total + part, to: at, whole: true };
  // Two halves: "three eighteen", "nineteen ninety nine", "seven oh two", "twenty two oh four".
  const n = stop() ? null : small(t, at + 1, end),
    oh = !stop() && t[at + 1]?.w === "oh" && first.v > 0;
  if (oh) {
    const u = small(t, at + 2, end);
    if (u && u.v < 10) return { v: first.v * 100 + u.v, to: u.to, pair: [first.v, u.v], whole: false };
  }
  if (n && !oh && n.v >= 10 && first.v > 0 && t[n.to + 1]?.w !== "hundred")
    return { v: first.v * 100 + n.v, to: n.to, pair: [first.v, n.v], whole: false };
  return { v: first.v, to: at, whole: true };
}

/** "and a half", "and three quarters", "point four", "half". Returns the part to add. */
function fraction(t: Token[], i: number, end: number): { v: number; to: number } | null {
  if (i > end) return null;
  const w = (k: number) => (i + k <= end ? (t[i + k]?.w ?? "") : "");
  if (w(0) === "point") {
    let k = 1,
      s = "";
    for (; ; k++) {
      const u = small(t, i + k, end);
      if (!u || u.to !== i + k) break;
      s += u.v;
    }
    return s ? { v: Number(`0.${s}`), to: i + k - 1 } : null;
  }
  const and = w(0) === "and" ? 1 : 0;
  if ((w(and) === "a" || w(and) === "an") && w(and + 1) === "half") return { v: 0.5, to: i + and + 1 };
  if (w(and) === "half" && and) return { v: 0.5, to: i + 1 };
  if (w(and) === "a" && w(and + 1) === "quarter") return { v: 0.25, to: i + and + 1 };
  if (w(and) === "quarter" && and) return { v: 0.25, to: i + 1 };
  if (w(and) === "three" && /^quarters?$/.test(w(and + 1))) return { v: 0.75, to: i + and + 1 };
  return null;
}
const HOUR = /^(hours?|hrs?|hours')$/,
  MINUTE = /^(minutes?|mins?|minutes')$/;

/** Every number in the note, in order. A number is never used twice. `uk` settles "half nine" (half past nine). */
export function numbers(t: Token[]): Num[] {
  const out: Num[] = [];
  for (let i = 0; i < t.length;) {
    const n = read(t, i);
    if (n) {
      out.push(n);
      i = n.to + 1;
    } else i++;
  }
  return out;
}
function read(t: Token[], i: number): Num | null {
  let end = i;
  while (end < t.length - 1 && t[end]!.end !== ".") end++;
  const w = (k: number) => (i + k <= end ? (t[i + k]?.w ?? "") : ""),
    num = (to: number, value: number, kind: Kind, more: Partial<Num> = {}): Num => ({
      from: i,
      to,
      value: Math.round(value * 1000) / 1000,
      kind,
      ...more,
    });
  // Money and percentages already written with a sign.
  const sign = /^([£$€])(\d+(?:\.\d+)?)$/.exec(w(0));
  if (sign)
    return per(t, num(i, Number(sign[2]), "money", { currency: ({ "£": "GBP", $: "USD", "€": "EUR" } as const)[sign[1] as "£"] }), end);
  const percent = /^(\d+(?:\.\d+)?)%$/.exec(w(0));
  if (percent) return num(i, Number(percent[1]), "percent");
  const ordDigit = /^(\d+)(st|nd|rd|th)$/.exec(w(0));
  if (ordDigit) return num(i, Number(ordDigit[1]), "ordinal");
  if (w(0) === "fiver" || w(0) === "tenner") return per(t, num(i, w(0) === "fiver" ? 5 : 10, "money", { currency: "GBP" }), end);
  // Clock times: "half past four", "quarter to eight", "half nine".
  const past = /^(past|to|after|till|of)$/,
    minutes = w(0) === "half" ? 30 : w(0) === "quarter" ? 15 : null,
    a = w(0) === "a" && w(1) === "quarter" ? 1 : 0;
  const m = a ? 15 : minutes;
  if (m !== null && past.test(w(1 + a)) && w(1 + a) !== "till") {
    const h = small(t, i + 2 + a, end);
    if (h && h.v <= 12) return num(h.to, w(1 + a) === "to" || w(1 + a) === "of" ? h.v - m / 60 : h.v + m / 60, "clock");
  }
  const lead = small(t, i, end);
  if (lead && lead.v < 60 && ["past", "to"].includes(t[lead.to + 1]?.w ?? "") && (lead.v % 5 === 0 || t[lead.to + 1]!.w === "past")) {
    const h = small(t, lead.to + 2, end);
    if (h && h.v <= 12 && !HOUR.test(t[h.to + 1]?.w ?? "") && !(t[h.to + 1]?.w! in MONEY))
      return num(h.to, t[lead.to + 1]!.w === "to" ? h.v - lead.v / 60 : h.v + lead.v / 60, "clock");
  }
  if (w(0) === "half" && !["a", "an", "hour", "the"].includes(w(1))) {
    const h = small(t, i + 1, end);
    if (h && h.v <= 12 && !HOUR.test(t[h.to + 1]?.w ?? "")) return num(h.to, h.v + 0.5, "clock");
  }
  if (w(0) === "midday" || w(0) === "noon") return num(i, 12, "clock");
  // Parts of an hour.
  if (w(0) === "half" && /^(an|a)$/.test(w(1)) && HOUR.test(w(2))) return num(i + 2, 0.5, "hours");
  if (/^(quarter)$/.test(w(a)) && w(a + 1) === "of" && HOUR.test(w(a + 3))) return num(i + a + 3, 0.25, "hours");
  if (w(0) === "three" && w(1) === "quarters" && w(2) === "of" && HOUR.test(w(4))) return num(i + 4, 0.75, "hours");
  if (/^(an|a)$/.test(w(0)) && HOUR.test(w(1)) && !((t[i - 1]?.w ?? "") in MONEY)) {
    const f = fraction(t, i + 2, end);
    return num(f ? f.to : i + 1, 1 + (f?.v ?? 0), "hours", { an: true });
  }
  if (/^(a)$/.test(w(0)) && (w(1) === "dollar" || w(1) === "pound" || w(1) === "buck" || w(1) === "euro") && w(2) !== "of") {
    const c = small(t, i + 2, end);
    return per(t, num(c && c.v >= 5 ? c.to : i + 1, 1 + (c && c.v >= 5 ? c.v / 100 : 0), "money", { currency: MONEY[w(1)]! }), end);
  }
  // Dates and streets: "third", "twenty first".
  if (w(0) in ORD) return num(i, ORD[w(0)]!, "ordinal");
  if (w(0) in TENS && w(1) in ORD && ORD[w(1)]! < 10) return num(i + 1, TENS[w(0)]! + ORD[w(1)]!, "ordinal");
  const c = cardinal(t, i, end);
  if (!c) return null;
  let v = c.v,
    to = c.to;
  const f = c.whole && !t[to]!.end ? fraction(t, to + 1, end) : null;
  if (f) {
    v += f.v;
    to = f.to;
  }
  const after = to < end ? t[to + 1]!.w : "",
    loose = Boolean(t[to]!.end) && !(after in MONEY);
  if (!loose) {
    if (HOUR.test(after)) {
      const g = f ? null : fraction(t, to + 2, end);
      return num(g ? g.to : to + 1, v + (g?.v ?? 0), "hours", hint(c));
    }
    if (MINUTE.test(after)) return num(to + 1, v / 60, "hours", hint(c));
    if (after === "percent" || (after === "per" && t[to + 2]?.w === "cent")) return num(after === "per" ? to + 2 : to + 1, v, "percent");
    if (after === "o'clock" || after === "oclock" || after === "am" || after === "pm") return num(to + 1, v, "clock");
    if (after in PENCE && !(after === "p" && v > 99))
      return per(t, num(to + 1, v / 100, "money", PENCE[after] ? { currency: PENCE[after]! } : {}), end);
    if (after in MONEY) {
      if (t[to + 2]?.w === "of" && after.startsWith("pound") && !["work", "parts", "materials"].includes(t[to + 3]?.w ?? ""))
        return num(to + 1, v, "weight");
      let last = to + 1;
      const p = t[last]!.end ? null : small(t, last + 1, end),
        then = p ? (t[p.to + 1]?.w ?? "") : "";
      if (
        p &&
        p.v >= 5 &&
        !(then in MONEY) &&
        (t[p.to]!.end ||
          p.to === end ||
          p.v % 10 === 0 ||
          p.v % 10 === 5 ||
          p.v > 20 ||
          /^(an?|per|each|for|the|and|plus|on|in|to|so|that|which|worth)$/.test(then))
      ) {
        v += p.v / 100;
        last = p.to;
      }
      return per(t, num(last, v, "money", { currency: MONEY[after]!, ...hint(c) }), end);
    }
  }
  return per(t, num(to, v, "plain", hint(c)), end);
}
const hint = (c: Card): Partial<Num> => (c.pair ? { pair: c.pair, other: c.pair[0] + c.pair[1] / 100 } : {});

/** "an hour", "each", "a bag", "per metre". */
function per(t: Token[], n: Num, end: number): Num {
  const a = t[n.to + 1],
    b = t[n.to + 2],
    soft = t[n.to]!.end;
  if (!a || n.to + 1 > end) return n;
  if (/^(each|apiece)$/.test(a.w)) return { ...n, per: "each", to: n.to + 1 };
  if (a.w === "a" && b?.w === "piece") return { ...n, per: "each", to: n.to + 2 };
  if (
    (n.kind === "money" || n.kind === "plain") &&
    /^(an|a|per|the|and|in)$/.test(a.w) &&
    b &&
    HOUR.test(b.w) &&
    !(soft && a.w !== "an" && a.w !== "per")
  ) {
    if (n.kind === "plain" && a.w !== "an" && a.w !== "per") return n;
    if (t[n.to + 3]?.w === "and" && n.kind === "plain") return n;
    return { ...n, per: "hour", to: n.to + 2 };
  }
  if (
    n.kind === "money" &&
    !soft &&
    /^(a|an|per)$/.test(a.w) &&
    b &&
    !["for", "the", "new", "bit", "couple", "small", "big", "lot"].includes(b.w) &&
    !(b.w in UNIT)
  )
    return { ...n, per: b.w, to: n.to + 2 };
  if (n.kind === "money" && !soft && a.w === "hourly") return { ...n, per: "hour", to: n.to + 1 };
  return n;
}
