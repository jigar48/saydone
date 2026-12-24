import { DOING, IRREGULAR, NOT_WORK, PEOPLE, STOP, SUBJECT, TITLES } from "./lexicon.ts";
import type { Token } from "./tokens.ts";

export type Label = "work" | "problem" | "task" | "money" | "other";
export interface Clause {
  from: number;
  to: number;
  sentence: number;
  text: string;
  label: Label;
  sure: number;
  scores: Record<Label, number>;
  check?: string;
}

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
const FINITE =
  /^(is|are|was|were|has|have|had|needs?|wants?|pays?|owes?|will|would|won't|can|could|can't|should|must|isn't|aren't|wasn't|weren't|doesn't|don't|didn't|looks?|seems?|goes|keeps?|says|said|came|comes|went)$/;
const PRON = new Set(
  "i we he she it they there i've we've i'm we're i'll we'll i'd we'd he's she's it's they're they've there's that's he'll she'll they'll it'll he'd she'd they'd you you'll".split(
    " ",
  ),
);

/** A work verb without its ending, followed by the thing it was done to. */
export const bare = (t: Token[], i: number) =>
  DOING.has(t[i]?.w ?? "") &&
  !t[i]!.end &&
  /^(the|a|an|both|all|his|her|their|my|its|it|them|up|out|down|off|every|some|two|three|four|five|six|another|that|this)$/.test(
    t[i + 1]?.w ?? "",
  );

/** Cuts a sentence into parts that each say one thing. */
export function cut(t: Token[], from: number, to: number): [number, number][] {
  // "Pull the panel, clean the sensor, swap the ignitor": a list of work with the endings lost.
  let first = from;
  while (first < to && /^(i|we|and|then|so|also|just|anyway|okay|right)$/.test(t[first]!.w)) first++;
  const listing = isDone(t[first]!.w) || bare(t, first);
  const starts = [from],
    w = (i: number) => (i <= to ? t[i]!.w : "");
  const verbAhead = (i: number, reach: number) => {
    for (let k = i; k <= Math.min(to, i + reach); k++) {
      if (k > i && /^(and|but|so|because|which|that|if)$/.test(w(k))) return false;
      if (
        FINITE.test(w(k)) ||
        (k > i && isPast(w(k))) ||
        (/'(s|ll|re|ve|d)$/.test(w(k)) && k > i && !TITLES.has(w(k - 1)) && !/^(mr|mrs)/.test(w(k - 1)))
      )
        return true;
      if (t[k]!.end) return false;
    }
    return false;
  };
  // "Their maintenance man, Alvin, is going to": the name between commas belongs to the role before it.
  const kept = new Set<number>();
  for (let i = from; i < to; i++)
    if (PEOPLE.has(w(i)) && t[i]!.end === ",") {
      let k = i + 1;
      while (k < to && k < i + 5 && !t[k]!.end) k++;
      if (t[k]!.end === "," && t.slice(i + 1, k + 1).every((x) => x.cap || x.w === "and")) {
        kept.add(i + 1);
        kept.add(k + 1);
      }
    }
  for (let i = from + 1; i <= to; i++) {
    if (kept.has(i)) continue;
    const last = starts[starts.length - 1]!,
      comma = t[i - 1]!.end === ",",
      here = w(i);
    if (i - last < 2) continue;
    const joiner = /^(and|but|so|then|or|plus|because|cause|although|though|also)$/.test(here);
    let k = i;
    while (/^(and|but|so|then|also|plus|because|cause|although|though|or|oh|now|just|actually)$/.test(w(k)) && k < to) k++;
    const next = w(k),
      subject = PRON.has(next) && !(next === "there" && /^(in|out|over|up|down|was|were|been|from|round|got)$/.test(w(k - 1))),
      past = (isPast(next) || (listing && bare(t, k))) && !/^(had|was|were|been)$/.test(next);
    if (!joiner && !comma) {
      if (
        subject &&
        /^(i|i've|i'll|we'll|there's|there|we've)$/.test(next) &&
        !/^(what|that|which|when|while|because|if|as|where|how|after|before|until|till|once|since|think|said|reckon|so|like|time|than|did|do|have|will|the|lot|stuff|things?|one|ones)$/.test(
          w(i - 1),
        ) &&
        i - last > 3
      )
        starts.push(i);
      continue;
    }
    if (joiner && ["because", "cause"].includes(here)) {
      if (verbAhead(k, 5)) starts.push(i);
      continue;
    }
    if (joiner && here === "but") {
      starts.push(i);
      continue;
    }
    if (subject && !(next === "that's" && !comma && here === "and" && false)) {
      if (here === "or") continue;
      starts.push(i);
      continue;
    }
    if (past && here !== "or") {
      if (i > from && /^(and|,)$/.test(here) && /^(is|are|was|were|be|been|got|get|getting)$/.test(w(i - 2)) && !comma) continue;
      starts.push(i);
      continue;
    }
    if (
      verbAhead(k, comma || here === "so" ? 6 : 4) &&
      !(k === i && /^(who|which|where|when|what)$/.test(next)) &&
      !(k > i && /^(a|an|one|two|three|four|five)$/.test(next) && !verbAhead(k, 4))
    )
      starts.push(i);
    else if (/^(which|who)$/.test(next) && comma) starts.push(i);
  }
  return starts.map((s, n) => [s, (starts[n + 1] ?? to + 1) - 1]);
}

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
