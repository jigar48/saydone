import type * as Ort from "onnxruntime-web";
import { DEEP, decide, pieces, type Sorter, type Weights } from "./sorter.ts";

/** Loads the small language model (BGE small, 34 MB) used to sort clauses. */
export async function makeMind(ort: typeof Ort, model: Uint8Array, list: string) {
  const net = await ort.InferenceSession.create(model, { executionProviders: ["wasm"] }),
    vocab = new Map(list.split("\n").map((w, i) => [w, i]));
  return async (text: string): Promise<Float32Array> => {
    const ids = pieces(text, vocab),
      n = ids.length,
      line = (f: (i: number) => number) =>
        new ort.Tensor(
          "int64",
          BigInt64Array.from({ length: n }, (_, i) => BigInt(f(i))),
          [1, n],
        );
    const h = (await net.run({ input_ids: line((i) => ids[i]!), attention_mask: line(() => 1), token_type_ids: line(() => 0) }))
      .last_hidden_state!.data as Float32Array;
    const v = new Float32Array(DEEP);
    for (let i = 0; i < n; i++) for (let d = 0; d < DEEP; d++) v[d]! += h[i * DEEP + d]! / n;
    let size = 0;
    for (const x of v) size += x * x;
    return v.map((x) => x / Math.sqrt(size));
  };
}
export const makeSorter =
  (mind: (s: string) => Promise<Float32Array>, w: Weights): Sorter =>
  async (list) => {
    const out = [];
    for (const c of list) out.push(decide(await mind(c), c, w));
    return out;
  };
