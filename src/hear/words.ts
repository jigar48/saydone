// Reads the speech model's output: for each 80 ms step, how likely each word piece is.
import type { Word } from "../types.ts";
export const STEP = 0.08;

export interface Vocab {
  pieces: string[];
  known: Map<string, number>;
}
interface Token {
  id: number;
  from: number;
  to: number;
  p: number;
}

const bare = (w: string) => w.toLowerCase().replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, "");
/** How ordinary a word is: 0 for common words, down to -9 for one that is not on the list. */
export function ordinary(w: string, vocab: Vocab): number {
  const b = bare(w);
  if (!b) return 0;
  const rank = vocab.known.get(b) ?? vocab.known.get(b.replace(/'s$|'ll$|'d$|'ve$|'re$/, ""));
  return rank === undefined ? -9 : -Math.log10(rank + 10) * 0.6;
}

/** The likeliest pieces, with repeats joined. */
function greedy(logp: Float32Array, steps: number, size: number): Token[] {
  const blank = size - 1,
    out: Token[] = [];
  let last = blank;
  for (let t = 0; t < steps; t++) {
    let id = 0,
      best = -Infinity;
    for (let i = 0; i < size; i++) {
      const v = logp[t * size + i]!;
      if (v > best) {
        best = v;
        id = i;
      }
    }
    if (id !== blank) {
      if (id === last) {
        const o = out[out.length - 1]!;
        o.to = t;
        o.p = Math.max(o.p, Math.exp(best));
      } else out.push({ id, from: t, to: t, p: Math.exp(best) });
    }
    last = id;
  }
  return out;
}

/** Several readings of a stretch of sound, best first. */
export function readings(logp: Float32Array, from: number, to: number, size: number, width = 12): { ids: number[]; score: number }[] {
  const blank = size - 1;
  let beam = new Map<string, { ids: number[]; b: number; nb: number }>([["", { ids: [], b: 0, nb: -Infinity }]]);
  const plus = (a: number, b: number) =>
    a === -Infinity ? b : b === -Infinity ? a : Math.max(a, b) + Math.log1p(Math.exp(-Math.abs(a - b)));
  for (let t = from; t <= to; t++) {
    const row = logp.subarray(t * size, (t + 1) * size),
      top: number[] = [];
    for (let i = 0; i < blank; i++) if (row[i]! > -7) top.push(i);
    const next = new Map<string, { ids: number[]; b: number; nb: number }>();
    const put = (ids: number[], b: number, nb: number) => {
      const k = ids.join(),
        o = next.get(k);
      if (o) {
        o.b = plus(o.b, b);
        o.nb = plus(o.nb, nb);
      } else next.set(k, { ids, b, nb });
    };
    for (const { ids, b, nb } of beam.values()) {
      const all = plus(b, nb),
        last = ids[ids.length - 1];
      put(ids, all + row[blank]!, last === undefined ? -Infinity : nb + row[last]!);
      for (const i of top) put([...ids, i], -Infinity, (i === last ? b : all) + row[i]!);
    }
    beam = new Map([...next].sort((x, y) => plus(y[1].b, y[1].nb) - plus(x[1].b, x[1].nb)).slice(0, width));
  }
  return [...beam.values()].map((h) => ({ ids: h.ids, score: plus(h.b, h.nb) })).sort((a, b) => b.score - a.score);
}

export function words(logp: Float32Array, steps: number, vocab: Vocab, at: number): Word[] {
  const size = vocab.pieces.length,
    groups: Token[][] = [];
  for (const t of greedy(logp, steps, size))
    if (vocab.pieces[t.id]!.startsWith("▁") || !groups.length) groups.push([t]);
    else groups[groups.length - 1]!.push(t);
  const spell = (ids: number[]) =>
    ids
      .map((i) => vocab.pieces[i])
      .join("")
      .replace(/▁/g, " ")
      .trim();
  return groups.flatMap((g, i) => {
    let text = spell(g.map((t) => t.id));
    if (!text) return [];
    let p = Math.min(...g.filter((t) => /[a-z0-9]/i.test(vocab.pieces[t.id]!)).map((t) => t.p), 1);
    if (/[a-z]/i.test(text) && ordinary(text, vocab) <= -9) {
      // Not an ordinary word, such as "mopppd". Look again at that moment for a real word that is nearly as likely.
      const from = i ? groups[i - 1]![groups[i - 1]!.length - 1]!.to + 1 : 0,
        to = groups[i + 1] ? groups[i + 1]![0]!.from - 1 : steps - 1;
      const list = readings(logp, from, to, size),
        first = list[0]?.score ?? 0;
      const best = list
        .map((r) => ({
          text: spell(r.ids),
          v:
            r.score -
            first +
            spell(r.ids)
              .split(" ")
              .reduce((s, w) => s + ordinary(w, vocab), 0) *
              0.6,
        }))
        .filter((r) => r.text)
        .sort((a, b) => b.v - a.v)[0];
      if (best && ordinary(best.text, vocab) > -9) text = best.text;
      p = Math.min(p, 0.6);
    }
    const s = at + g[0]!.from * STEP,
      e = at + (g[g.length - 1]!.to + 1) * STEP,
      parts = text.split(" ");
    return parts.map((t, k) => ({ t, s: s + ((e - s) * k) / parts.length, e: s + ((e - s) * (k + 1)) / parts.length, p }));
  });
}
