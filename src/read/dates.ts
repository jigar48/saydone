// Dates said in words, worked out from the day the note was recorded.
import type { Token } from "./tokens.ts";
import type { Num } from "./numbers.ts";

export interface When {
  from: number;
  to: number;
  day: string | null;
  words: string;
  kind: "past" | "future" | "either";
  weekday?: number;
}
const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const day = (iso: string) => new Date(`${iso}T12:00:00Z`),
  iso = (d: Date) => d.toISOString().slice(0, 10);
const plus = (from: string, n: number) => {
  const d = day(from);
  d.setUTCDate(d.getUTCDate() + n);
  return iso(d);
};

/** The day for a spoken weekday. `past` looks back, counting today; otherwise forward, not counting today. */
export function weekday(recorded: string, want: number, past: boolean, shift: "" | "next" | "last" = "") {
  const now = day(recorded).getUTCDay(),
    monday = plus(recorded, -((now + 6) % 7));
  if (shift === "next") return plus(monday, 7 + ((want + 6) % 7));
  if (shift === "last") return plus(monday, -7 + ((want + 6) % 7));
  return past ? plus(recorded, -((now - want + 7) % 7)) : plus(recorded, ((want - now + 6) % 7) + 1);
}
function monthDay(recorded: string, d: number, m: number | null, past: boolean): string | null {
  if (d < 1 || d > 31) return null;
  const now = day(recorded);
  if (m === null) {
    for (let k = 0; k < 3; k++) {
      const at = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + (past ? -k : k), d, 12));
      if (at.getUTCDate() === d && (past ? iso(at) <= recorded : iso(at) >= recorded)) return iso(at);
    }
    return null;
  }
  const at = new Date(Date.UTC(now.getUTCFullYear(), m, d, 12));
  if (at.getUTCDate() !== d) return null;
  if (past && iso(at) > recorded) at.setUTCFullYear(at.getUTCFullYear() - 1);
  if (!past && iso(at) < recorded) at.setUTCFullYear(at.getUTCFullYear() + 1);
  return iso(at);
}

/** Every date in the note. `past(i)` says whether the words around token i talk about work already done. */
export function dates(t: Token[], nums: Num[], recorded: string, past: (i: number) => boolean): When[] {
  const out: When[] = [],
    byStart = new Map(nums.map((n) => [n.from, n])),
    w = (i: number) => t[i]?.w ?? "",
    bare = (i: number) =>
      w(i)
        .replace(/'s$/, "")
        .replace(/s$/, (s) => (DAYS.includes(w(i).replace(/'s$/, "").slice(0, -1)) ? "" : s));
  const words = (a: number, b: number) =>
    t
      .slice(a, b + 1)
      .map((x) => x.raw)
      .join(" ")
      .toLowerCase();
  for (let i = 0; i < t.length; i++) {
    const add = (to: number, d: string | null, kind: When["kind"], more: Partial<When> = {}, from = i) => {
      out.push({ from, to, day: d, words: words(from, to), kind, ...more });
      i = to;
    };
    const p = past(i),
      here = bare(i),
      prev = w(i - 1);
    if (here === "today" || here === "tonight") {
      add(i, recorded, "either");
      continue;
    }
    if (here === "this" && /^(morning|afternoon|evening|arvo)('s)?$/.test(w(i + 1))) {
      add(i + 1, recorded, "either");
      continue;
    }
    if (here === "yesterday") {
      const before = w(i - 1) === "before" && w(i - 2) === "day";
      add(/^(morning|afternoon|evening|arvo)$/.test(w(i + 1)) ? i + 1 : i, plus(recorded, before ? -2 : -1), "past");
      continue;
    }
    if (here === "last" && w(i + 1) === "night") {
      add(i + 1, plus(recorded, -1), "past");
      continue;
    }
    if (here === "tomorrow") {
      const after = w(i - 1) === "after" && w(i - 2) === "day";
      add(/^(morning|afternoon|evening|night|arvo)$/.test(w(i + 1)) ? i + 1 : i, plus(recorded, after ? 2 : 1), "future");
      continue;
    }
    if (here === "in" && w(i + 1) === "the" && w(i + 2) === "morning" && !p && !DAYS.includes(bare(i - 1))) {
      add(i + 2, plus(recorded, 1), "future");
      continue;
    }
    if (DAYS.includes(here)) {
      const want = DAYS.indexOf(here),
        next = prev === "next",
        last = prev === "last",
        more =
          w(i + 1) === "last" && w(i + 2) === "week"
            ? "last"
            : w(i + 1) === "next" && w(i + 2) === "week"
              ? "next"
              : w(i + 1) === "week"
                ? "week"
                : w(i + 1) === "just" && w(i + 2) === "gone"
                  ? "last"
                  : "";
      const from = next || last || prev === "this" ? i - 1 : i,
        to = more === "week" ? i + 1 : more ? i + 2 : i,
        back = last || more === "last" || (p && !next && more !== "next");
      const d =
        more === "week"
          ? plus(weekday(recorded, want, false), 7)
          : last
            ? weekday(recorded, want, true) === recorded
              ? plus(recorded, -7)
              : weekday(recorded, want, true)
            : weekday(recorded, want, back, more === "last" ? "last" : next || more === "next" ? "next" : "");
      add(
        /^(morning|afternoon|evening|night|arvo)$/.test(w(to + 1)) ? to + 1 : to,
        d,
        last || more === "last" ? "past" : next || more ? "future" : "either",
        next || last || more ? {} : { weekday: want },
        from,
      );
      continue;
    }
    // "the third of June", "April the third", "the sixteenth"
    const n = byStart.get(i);
    if (n && n.value === Math.floor(n.value) && (n.kind === "ordinal" || n.kind === "plain")) {
      const of = w(n.to + 1) === "of" ? 2 : 1,
        m = MONTHS.indexOf(w(n.to + of));
      let from = prev === "the" ? i - 1 : i;
      if (m >= 0 && (n.kind === "ordinal" || w(n.to + of) !== "may" || of === 2)) {
        add(n.to + of, monthDay(recorded, n.value, m, p), "either", {}, from);
        continue;
      }
      const back = prev === "the" ? 2 : 1,
        m2 = MONTHS.indexOf(w(i - back));
      if (m2 >= 0 && !(w(i - back) === "may" && back === 1)) {
        from = i - back;
        add(n.to, monthDay(recorded, n.value, m2, p), "either", {}, from);
        continue;
      }
      const now =
        n.kind === "ordinal" &&
        prev === "the" &&
        (/^(on|by|until|till|before|from|for)$/.test(w(i - 2)) || DAYS.includes(bare(i - 2)) || w(i - 2) === "today") &&
        (n.to === t.length - 1 ||
          Boolean(t[n.to]!.end) ||
          /^(of|at|in|to|for|if|when|and|so|because|i|we|she|he|they|with|between|but|or|i'll|first|around|about)$/.test(w(n.to + 1)));
      if (now) {
        add(n.to, monthDay(recorded, n.value, null, p), "either", {}, from);
        continue;
      }
      i = n.to;
      if (/^(in|within)$/.test(prev) && n.kind === "plain" && /^(days?|weeks?|months?)('s)?$/.test(w(n.to + 1))) {
        const u = w(n.to + 1)[0],
          d = u === "d" ? plus(recorded, n.value) : u === "w" ? plus(recorded, n.value * 7) : null;
        const at = n.from - 1;
        i = n.from;
        add(n.to + (w(n.to + 2) === "time" ? 2 : 1), d, "future", {}, at);
      }
      continue;
    }
    if (here === "in" && /^(a|an)$/.test(w(i + 1)) && w(i + 2) === "week") {
      add(i + 2 + (w(i + 3) === "time" ? 1 : 0), plus(recorded, 7), "future");
      continue;
    }
    if (/^(week|month)$/.test(w(i + 3)) && here === "end" && w(i + 1) === "of" && /^(the|this)$/.test(w(i + 2))) {
      const now = day(recorded);
      add(
        i + 3,
        w(i + 3) === "week"
          ? plus(recorded, Math.max(0, 5 - (now.getUTCDay() || 7)))
          : iso(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 12))),
        "future",
      );
      continue;
    }
    if (
      /^(day|today)$/.test(w(i + 3)) &&
      here === "end" &&
      w(i + 1) === "of" &&
      ["the", "tomorrow", "today"].includes(w(i + 2)) &&
      !DAYS.includes(bare(i + 4)) &&
      w(i + 4) !== "tomorrow"
    ) {
      add(i + 3, recorded, "future");
      continue;
    }
    // Vague times stay as the words that were said.
    const vague =
      /^(next|this|the following|sometime|soon|urgently|asap|before|after|when|once|until|every|straight|later|in|at|over|around|early|by)$/;
    if (vague.test(here)) {
      if (here === "next" && /^(week|month|year|time|visit|spring|summer|autumn|fall|winter)$/.test(w(i + 1))) {
        add(i + 1, null, "future", { words: words(i, i + 1) });
        continue;
      }
      if (here === "this" && /^(week|weekend|month|spring|summer|autumn|fall|winter)$/.test(w(i + 1))) {
        add(i + 1, null, "either");
        continue;
      }
      if ((here === "at" || here === "over") && w(i + 1) === "the" && w(i + 2) === "weekend") {
        add(i + 2, null, "either");
        continue;
      }
      if (here === "in" && /^(the)$/.test(w(i + 1)) && /^(spring|summer|autumn|fall|winter|new|next)$/.test(w(i + 2))) {
        if (w(i + 2) === "new" && w(i + 3) !== "year") continue;
        let to = i + 2;
        if (w(i + 2) === "new") to = i + 3;
        if (w(i + 2) === "next") while (to < t.length - 1 && !t[to]!.end && to < i + 7 && !/^(weeks?|days?|months?)$/.test(w(to))) to++;
        add(to, null, "future");
        continue;
      }
      if (/^(in|for|by|during)$/.test(here) && MONTHS.includes(w(i + 1))) {
        add(i + 1, null, "either");
        continue;
      }
      if (here === "sometime") {
        let to = i;
        if (/^(in|next|this)$/.test(w(i + 1)) && !t[i]!.end) to = i + 2;
        add(to, null, "future");
        continue;
      }
      if (/^(soon|urgently|asap)$/.test(here)) {
        add(i, null, "future");
        continue;
      }
      if (here === "before" || here === "after" || here === "until" || here === "once" || here === "when") {
        if (p) continue;
        let to = i;
        while (to < t.length - 1 && !t[to]!.end && to < i + 7 && !/^(and|or|but|so|because)$/.test(w(to + 1))) to++;
        if (to > i) {
          const start = i;
          out.push({ from: start, to, day: null, words: words(start, to), kind: "future" });
        }
      }
    }
  }
  return out;
}
