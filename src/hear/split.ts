// Cuts sound into pieces at quiet moments, so words can appear while someone is still talking.
import { RATE } from "./features.ts";
const STEP = RATE / 50,
  MIN = 6 * RATE,
  MAX = 20 * RATE,
  QUIET = 15;

export class Splitter {
  private held: Float32Array = new Float32Array(0);
  private start = 0;
  private looked = 0;
  /** Adds sound and returns the finished pieces, each with the time it starts. */
  add(sound: Float32Array): { sound: Float32Array; at: number }[] {
    const all = new Float32Array(this.held.length + sound.length);
    all.set(this.held);
    all.set(sound, this.held.length);
    this.held = all;
    const out: { sound: Float32Array; at: number }[] = [];
    for (let cut = this.cut(); cut; cut = this.cut()) out.push(this.take(cut));
    return out;
  }
  end() {
    return this.held.length > RATE / 10 ? [this.take(this.held.length)] : [];
  }
  private take(n: number) {
    const piece = { sound: this.held.slice(0, n), at: this.start / RATE };
    this.held = this.held.slice(n);
    this.start += n;
    this.looked = 0;
    return piece;
  }
  private cut(): number {
    const n = Math.floor(this.held.length / STEP);
    if (n * STEP < MIN + QUIET * STEP || n === this.looked) return 0;
    this.looked = n;
    const loud = Float32Array.from({ length: Math.min(n, MAX / STEP) }, (_, i) => {
      let s = 0;
      for (let k = i * STEP; k < (i + 1) * STEP; k++) s += this.held[k]! ** 2;
      return Math.sqrt(s / STEP);
    });
    const sorted = [...loud].sort((a, b) => a - b),
      floor = sorted[Math.floor(sorted.length * 0.05)]!,
      voice = sorted[Math.floor(sorted.length * 0.85)]!,
      limit = floor + (voice - floor) * 0.12;
    let run = 0;
    for (let i = MIN / STEP - QUIET; i < loud.length; i++) {
      run = loud[i]! <= limit ? run + 1 : 0;
      if (run === QUIET) {
        let j = i;
        while (j + 1 < loud.length && j - i < 25 && loud[j + 1]! <= limit) j++;
        return Math.round((i - QUIET + 1 + j) / 2) * STEP;
      }
    }
    if (loud.length < MAX / STEP) return 0;
    // No pause in 20 seconds: cut at the quietest moment in the last eight.
    let best = 0,
      low = Infinity;
    for (let i = loud.length - 400; i < loud.length - 5; i++) {
      let s = 0;
      for (let k = -4; k <= 4; k++) s += loud[i + k]!;
      if (s < low) {
        low = s;
        best = i;
      }
    }
    return best * STEP;
  }
}
