import type * as Ort from "onnxruntime-web";
import type { Word } from "../types.ts";
import { BANDS, RATE, features } from "./features.ts";
import { words, type Vocab } from "./words.ts";

/** The speech model (NVIDIA Parakeet 110M, CTC) with its word list. Gives words with times and how sure it is. */
export async function makeEar(ort: typeof Ort, model: Uint8Array, pieces: string[], list: string) {
  const net = await ort.InferenceSession.create(model, { executionProviders: ["wasm"], graphOptimizationLevel: "all" });
  const vocab: Vocab = { pieces, known: new Map(list.split("\n").map((w, i) => [w, i])) };
  return async (sound: Float32Array, at: number): Promise<Word[]> => {
    // A little silence on both sides keeps the first and last words whole.
    const pad = RATE * 0.4,
      padded = new Float32Array(sound.length + 2 * pad);
    padded.set(sound, pad);
    const { data, frames } = features(padded);
    const out = await net.run({
      audio_signal: new ort.Tensor("float32", data, [1, BANDS, frames]),
      length: new ort.Tensor("int64", BigInt64Array.from([BigInt(frames)]), [1]),
    });
    const p = out.logprobs!;
    return words(p.data as Float32Array, p.dims[1]!, vocab, at - 0.4);
  };
}
