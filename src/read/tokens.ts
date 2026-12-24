import type { Word } from "../types.ts";

/** One spoken word, tidied: `w` is lower case without marks, `i` its place in the note, `end` the mark after it. */
export interface Token {
  w: string;
  raw: string;
  i: number;
  end: string;
  cap: boolean;
  p: number;
  gap: number;
}

const FILLER = new Set(["um", "uh", "er", "erm", "ah", "hmm", "mm", "umm", "uhm", "eh"]);
const SMALL =
  /^(zero|oh|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|(thir|four|fif|six|seven|eigh|nine)teen|(twen|thir|for|fif|six|seven|eigh|nine)ty|hundred|\d+)$/;

/** Words without "um" and "er", stutters and false starts ("the, the main", "a hundred and, er, a hundred and forty"). */
export function tokens(words: Word[]): Token[] {
  const all: (Token & { broken: boolean })[] = [];
  let broken = false;
  words.forEach((word, i) => {
    const pieces = word.t.replace(/[’‘]/g, "'").split(/(?<=[a-z])-(?=[a-z])/i);
    pieces.forEach((piece, k) => {
      const w = piece
          .toLowerCase()
          .replace(/^[^a-z0-9£$€]+|[^a-z0-9%]+$/g, "")
          .replace(/(\d),(\d{3})/g, "$1$2"),
        end = /^(mr|mrs|ms|dr|st|miss)\.$/i.test(piece) ? "" : /[.?!]["']?$/.test(piece) ? "." : /[,;:]$/.test(piece) ? "," : "";
      const gap = i ? word.s - words[i - 1]!.e : 0;
      if (!w || FILLER.has(w)) {
        broken = true;
        if (end === "." && all.length) all[all.length - 1]!.end = ".";
        return;
      }
      all.push({
        w,
        raw: piece.replace(/^[^\w£$€]+|[^\w%']+$/g, ""),
        i,
        end,
        cap: /^[^a-z]*[A-Z]/.test(piece),
        p: word.p,
        gap: k ? 0 : gap,
        broken: k === 0 && (broken || gap > 0.7),
      });
      broken = false;
    });
  });
  // "VAT" is often heard as "V AT", "the AT" or "V eighty".
  for (let i = 0; i < all.length; i++) {
    const a = all[i]!,
      b = all[i + 1];
    if (a.w === "v" && b && /^(at|a|eighty|80)$/.test(b.w)) {
      const n = b.w === "a" && all[i + 2]?.w === "t" ? 2 : 1;
      all[i] = { ...a, w: "vat", raw: "VAT", end: all[i + n]!.end };
      all.splice(i + 1, n);
    } else if (/^(AT|VT|VATT?)$/.test(a.raw)) {
      a.w = "vat";
      a.raw = "VAT";
    }
  }
  for (let again = true; again;) {
    again = false;
    for (let n = 4; n >= 1 && !again; n--)
      for (let a = 0; a + 2 * n <= all.length; a++) {
        const one = all.slice(a, a + n),
          two = all.slice(a + n, a + 2 * n);
        if (one.some((t, k) => t.w !== two[k]!.w) || one.slice(0, -1).some((t) => t.end === ".")) continue;
        const join = one[n - 1]!.end || two[0]!.broken;
        if (SMALL.test(one[0]!.w) && !join) continue;
        if (one[n - 1]!.end === "." && !two[0]!.broken && n < 2) continue;
        if (/^(testing|la|da|no|yeah|okay|very|really)$/.test(one[0]!.w)) continue;
        two[0]!.gap = Math.max(two[0]!.gap, one[0]!.gap);
        all.splice(a, n);
        again = true;
        break;
      }
  }
  return all;
}

/** Where sentences begin and end, by position in the token list: [first, last]. */
export function sentences(t: Token[]): [number, number][] {
  const out: [number, number][] = [];
  let from = 0;
  t.forEach((x, i) => {
    if (x.end === "." || i === t.length - 1) {
      out.push([from, i]);
      from = i + 1;
    }
  });
  return out;
}
