// Sorts clauses into work, problems, tasks, money and the rest. A small language model turns each clause into numbers,
// and a light layer trained on 1,656 invented example clauses (scripts/clauses.tsv) does the sorting.
import type { Label } from "./clauses.ts";
import { FAULT } from "./lexicon.ts";

export const LABELS: Label[] = ["money", "other", "problem", "task", "work"],
  HASH = 8192,
  DEEP = 384;
export type Sorter = (clauses: string[]) => Promise<Record<Label, number>[]>;

export const plain = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
/** Word and letter patterns, folded into a fixed number of places. */
export function patterns(clause: string): Map<number, number> {
  const out = new Map<number, number>(),
    add = (s: string, by: number) => {
      let h = 2166136261;
      for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
      const k = (h >>> 0) % HASH;
      out.set(k, (out.get(k) ?? 0) + by);
    };
  const words = plain(clause).split(" ");
  words.forEach((w, i) => {
    add(`w${w}`, 1);
    if (i) add(`b${words[i - 1]} ${w}`, 1);
    if (i > 1) add(`t${words[i - 2]} ${words[i - 1]} ${w}`, 0.7);
    const p = ` ${w} `;
    for (let n = 3; n <= 5; n++) for (let k = 0; k + n <= p.length; k++) add(p.slice(k, k + n), 0.4);
    if (FAULT.test(w)) add("#fault", 1);
  });
  add(`first ${words[0]}`, 1);
  let size = 0;
  for (const v of out.values()) size += v * v;
  for (const [k, v] of out) out.set(k, v / Math.sqrt(size));
  return out;
}
/** WordPiece, the way the language model splits words. */
export function pieces(text: string, vocab: Map<string, number>): number[] {
  const out = [101];
  for (const w of plain(text).match(/[a-z0-9]+|[^\sa-z0-9]/g) ?? []) {
    const got: number[] = [];
    let i = 0;
    while (i < w.length) {
      let j = w.length,
        id: number | undefined;
      for (; j > i; j--) {
        id = vocab.get((i ? "##" : "") + w.slice(i, j));
        if (id !== undefined) break;
      }
      if (id === undefined) {
        got.splice(0, got.length, 100);
        break;
      }
      got.push(id);
      i = j;
    }
    out.push(...got);
  }
  return [...out.slice(0, 126), 102];
}
export interface Weights {
  deep: number;
  bias: number[];
  scale: number;
  data: Int8Array;
}
/** Both kinds of evidence, added up for each label. */
export function decide(vector: Float32Array, clause: string, w: Weights): Record<Label, number> {
  const wide = DEEP + HASH,
    score = LABELS.map((_, l) => {
      let s = w.bias[l]!;
      for (let i = 0; i < DEEP; i++) s += vector[i]! * w.deep * w.data[l * wide + i]! * w.scale;
      for (const [k, v] of patterns(clause)) s += v * w.data[l * wide + DEEP + k]! * w.scale;
      return s;
    });
  const top = Math.max(...score),
    e = score.map((s) => Math.exp(s - top)),
    sum = e.reduce((a, b) => a + b);
  return Object.fromEntries(LABELS.map((l, i) => [l, e[i]! / sum])) as Record<Label, number>;
}
