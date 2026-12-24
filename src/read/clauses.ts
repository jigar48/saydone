// Small helpers for cutting the words of one clause to size.
import { IRREGULAR, NOT_WORK, STOP, SUBJECT } from "./lexicon.ts";
import type { Token } from "./tokens.ts";

const NOT_VERB = new Set(
  "bed red shed seed weed feed need speed reed breed hundred shred indeed tired bored embed fed led med wed ted fred used supposed armoured treated recessed fixed broken covered raised sealed".split(
    " ",
  ),
);
/** Past tense, as far as spelling can tell. */
export const isPast = (w: string) =>
  IRREGULAR.has(w) ||
  NOT_WORK.has(w) ||
  (w.length > 3 && w.endsWith("ed") && !NOT_VERB.has(w)) ||
  w === "used" ||
  w === "fixed" ||
  w === "sealed" ||
  w === "treated" ||
  w === "covered";
export const isDone = (w: string) => isPast(w) && !NOT_WORK.has(w) && w !== "used" && !/^(been|done|was|were|had|gone|felt)$/.test(w);
const LEAD = new Set(
  "and but so then also plus oh right okay ok well now anyway yeah yes or because actually just basically alright".split(" "),
);
/** The clause without joining words in front, as it was said. */
export function trim(t: Token[], from: number, to: number, subject = false): [number, number] {
  while (from < to && LEAD.has(t[from]!.w)) from++;
  if (subject)
    while (
      from < to &&
      /^(i|we|i've|we've|i'd|we'd|have|had|just|also|then|only|managed|to|did)$/.test(t[from]!.w) &&
      !(t[from]!.w === "did" && !isPast(t[from + 1]!.w)) &&
      !(t[from]!.w === "had" && !isPast(t[from + 1]!.w))
    )
      from++;
  while (to > from && /^(and|but|so|because|then|as|which|or|the|a|that)$/.test(t[to]!.w) && !(t[to]!.w === "that" && t[to]!.end)) to--;
  return [from, to];
}
export const quote = (t: Token[], from: number, to: number) => {
  const seen = t.slice(from, to + 1);
  let s = seen
    .map((x, k) => x.raw + (k < seen.length - 1 && x.end === "," ? "," : k < seen.length - 1 && x.end === "." ? "." : ""))
    .join(" ");
  if (s && !/^(I|I'\w+)$/.test(seen[0]!.raw)) s = s[0]!.toUpperCase() + s.slice(1);
  return s;
};
export const content = (w: string) => !STOP.has(w) && !SUBJECT.has(w) && !/^\d+$/.test(w);
