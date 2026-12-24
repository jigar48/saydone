// Tidies the model's marks with things that are always true: one spoken number has one meaning, "an hour" makes a rate,
// a percentage is not a price, and a name is not half customer and half place.
import { TAGS, type Mark, type Tag } from "./marks.ts";
import type { Num } from "./numbers.ts";
import type { Token } from "./tokens.ts";

const at = Object.fromEntries(TAGS.map((t, i) => [t, i])) as Record<Tag, number>;
const CASH: Tag[] = ["price", "each", "rate", "fixed", "fee"],
  TIME: Tag[] = ["hours", "date", "due"];
/** What a number of each kind can be. */
const CAN: Record<Num["kind"], Tag[]> = {
  money: ["none", ...CASH],
  percent: ["none", "tax"],
  hours: ["none", ...TIME],
  clock: ["none", ...TIME],
  ordinal: ["none", "place", "date", "due", "customer"],
  weight: ["none", "count", "part"],
  plain: TAGS.filter((t) => t !== "who"),
};
const NUMBER =
  /^(\d.*|zero|oh|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\w+teen|twenty|thirty|fou?rty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|half|quarter|fiver|tenner|noon|midday)$/;

export function settle(t: Token[], given: Mark[], nums: Num[]): Mark[] {
  const m = given.map((x) => ({ ...x, tag: Float32Array.from(x.tag) }));
  const put = (from: number, to: number, tag: Float32Array) => {
    for (let i = from; i <= to; i++) {
      m[i]!.tag = Float32Array.from(tag);
      if (i > from) m[i]!.begins = 0;
    }
  };
  for (const n of nums) {
    const core = [];
    for (let i = n.from; i <= n.to; i++) if (NUMBER.test(t[i]!.w)) core.push(i);
    if (!core.length) continue;
    const sum = new Float32Array(TAGS.length),
      after = t
        .slice(n.to + 1, n.to + 4)
        .map((x) => x.w)
        .join(" "),
      hourly = n.kind === "money" && (n.per === "hour" || /^(for (every|each)|every|each) hour/.test(after));
    for (const i of core) for (const tag of CAN[n.kind]) sum[at[tag]]! += m[i]!.tag[at[tag]]! / core.length;
    if (hourly)
      for (const tag of ["price", "each", "fixed", "fee"] as const) {
        sum[at.rate]! += sum[at[tag]]!;
        sum[at[tag]] = 0;
      }
    // "Ninety flat", "seventy for the visit", "ninety a visit" are fixed prices.
    const flat =
      !hourly &&
      (/^(visit|job|go|session|trip)$/.test(n.per ?? "") ||
        /^(flat|(a|per|for the|for this|for that|for each) (visit|job|session|day|lot))\b/.test(after));
    if (flat)
      for (const tag of ["rate", "fee"] as const) {
        sum[at.fixed]! += sum[at[tag]]!;
        sum[at[tag]] = 0;
      }
    if (n.kind === "money" && n.per && n.per !== "hour" && !flat)
      for (const tag of ["price", "fixed", "rate"] as const) {
        sum[at.each]! += sum[at[tag]]!;
        sum[at[tag]] = 0;
      }
    const all = sum.reduce((a, b) => a + b, 0);
    // The model and the plain code disagree about what kind of number this is: go with the code, but remember the doubt.
    if (all < 0.2) sum[at.none]! += 0.2;
    const total = Math.max(all, 0.5);
    put(
      n.kind === "money" ? n.from : core[0]!,
      n.kind === "money" || n.kind === "hours" ? n.to : core[core.length - 1]!,
      sum.map((x) => x / total),
    );
  }
  // "Tilly's Pet Grooming": the rest of a name belongs to it too.
  for (let i = 1; i < t.length; i++)
    for (const tag of [at.customer, at.place])
      if (
        t[i]!.cap &&
        !t[i - 1]!.end &&
        t[i - 1]!.cap &&
        m[i]!.tag.indexOf(Math.max(...m[i]!.tag)) === 0 &&
        m[i - 1]!.tag[tag]! > 0.5 &&
        !NUMBER.test(t[i]!.w) &&
        !/^(i|i'\w+|mr|mrs|ms|miss)$/.test(t[i]!.w)
      )
        (put(i, i, m[i - 1]!.tag), (m[i]!.begins = 0));
  // A run of capitalised words that is part customer, part place.
  for (let i = 0; i < t.length; i++) {
    if (!t[i]!.cap) continue;
    let b = i;
    while (b + 1 < t.length && t[b + 1]!.cap && !t[b]!.end && !/['’]s$/.test(t[b]!.w)) b++;
    if (b > i) {
      const top = [];
      for (let k = i; k <= b; k++) top.push(m[k]!.tag.indexOf(Math.max(...m[k]!.tag)));
      if (top.includes(at.customer) && top.includes(at.place) && top.every((x) => x === at.customer || x === at.place)) {
        let c = 0,
          p = 0;
        for (let k = i; k <= b; k++) {
          c += m[k]!.tag[at.customer]! / (b - i + 1);
          p += m[k]!.tag[at.place]! / (b - i + 1);
        }
        const v = new Float32Array(TAGS.length);
        v[at.customer] = c;
        v[at.place] = p;
        put(i, b, v);
      }
    }
    i = b;
  }
  return m;
}
