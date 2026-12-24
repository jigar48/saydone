// The small language model reads the whole note and marks every word: is it part of a customer's name, a price, a job to do?
// It was taught on invented notes (see train/). What the marked words are worth in numbers and dates is worked out by plain code.
import type * as Ort from "onnxruntime-web";
import type { Token } from "./tokens.ts";

export const TAGS = [
  "none",
  "customer",
  "place",
  "date",
  "hours",
  "part",
  "count",
  "price",
  "each",
  "rate",
  "fixed",
  "fee",
  "feeFor",
  "tax",
  "who",
  "due",
] as const;
export type Tag = (typeof TAGS)[number];
export const KINDS = ["work", "problem", "task", "money", "other"] as const;
export type Kind = (typeof KINDS)[number];
export interface Mark {
  /** How likely each tag is, in the order of TAGS. */
  tag: Float32Array;
  /** How likely each kind of clause is, in the order of KINDS. */
  kind: Float32Array;
  /** How likely it is that a marked stretch, a clause or another customer's job begins here. */
  begins: number;
  clause: number;
  job: number;
}
export type Marker = (t: Token[]) => Promise<Mark[]>;

const OUT = TAGS.length + KINDS.length + 3,
  MOST = 500;
/** WordPiece, the way the language model splits words. */
export function pieces(w: string, vocab: Map<string, number>): number[] {
  const out: number[] = [];
  for (const part of w.match(/[a-z0-9]+|[^\sa-z0-9]/g) ?? []) {
    const mine: number[] = [];
    for (let i = 0, j = 0; i < part.length; i = j) {
      for (j = part.length; j > i && !vocab.has((i ? "##" : "") + part.slice(i, j)); j--);
      if (j === i) {
        mine.splice(0, mine.length, 100);
        break;
      }
      mine.push(vocab.get((i ? "##" : "") + part.slice(i, j))!);
    }
    out.push(...mine);
  }
  return out.length ? out : [100];
}
const soft = (v: Float32Array) => {
    const top = Math.max(...v),
      e = v.map((x) => Math.exp(x - top)),
      sum = e.reduce((a, b) => a + b, 0);
    return e.map((x) => x / sum);
  },
  bit = (x: number) => 1 / (1 + Math.exp(-x));

export async function makeMarker(ort: typeof Ort, model: Uint8Array, list: string): Promise<Marker> {
  const net = await ort.InferenceSession.create(model, { executionProviders: ["wasm"] }),
    vocab = new Map(list.split("\n").map((w, i) => [w, i]));
  const read = async (t: Token[]): Promise<Mark[]> => {
    const ids = [101],
      caps = [0],
      first: number[] = [];
    for (const x of t) {
      first.push(ids.length);
      for (const p of pieces(x.w, vocab)) {
        ids.push(p);
        caps.push(x.cap ? 1 : 0);
      }
      if (x.end) {
        ids.push(vocab.get(x.end)!);
        caps.push(0);
      }
    }
    ids.push(102);
    caps.push(0);
    const line = (l: number[]) => new ort.Tensor("int64", BigInt64Array.from(l.map(BigInt)), [1, l.length]),
      y = Object.values(await net.run({ ids: line(ids), mask: line(ids.map(() => 1)), kinds: line(caps) }))[0]!.data as Float32Array;
    return first.map((i) => {
      const v = y.subarray(i * OUT, (i + 1) * OUT),
        k = TAGS.length + KINDS.length;
      return {
        tag: soft(v.slice(0, TAGS.length)),
        kind: soft(v.slice(TAGS.length, k)),
        begins: bit(v[k]!),
        clause: bit(v[k + 1]!),
        job: bit(v[k + 2]!),
      };
    });
  };
  // A very long note is read in overlapping parts.
  return async (t) => {
    const out: Mark[] = [];
    for (let from = 0; from < t.length;) {
      let to = from,
        size = 0;
      while (to < t.length && size + pieces(t[to]!.w, vocab).length + 1 < MOST) size += pieces(t[to++]!.w, vocab).length + 1;
      const got = await read(t.slice(from, to)),
        keep = to === t.length ? 0 : 40;
      out.push(...got.slice(out.length - from, got.length - keep));
      if (to === t.length) break;
      from = Math.max(from + 1, to - 80);
    }
    return out;
  };
}
