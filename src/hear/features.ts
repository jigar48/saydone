// Turns sound (16,000 samples a second) into the 80-band picture the speech model was trained on (the NVIDIA NeMo recipe).
const FFT = 512,
  WIN = 400,
  HOP = 160,
  BANDS = 80,
  RATE = 16000;
export { BANDS, HOP, RATE };

const hann = Float64Array.from({ length: WIN }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (WIN - 1)));
const toMel = (f: number) => (f < 1000 ? f / (200 / 3) : 15 + Math.log(f / 1000) / (Math.log(6.4) / 27));
const toHz = (m: number) => (m < 15 ? (m * 200) / 3 : 1000 * Math.exp((m - 15) * (Math.log(6.4) / 27)));
const filters = (() => {
  const top = toMel(RATE / 2),
    edge = Array.from({ length: BANDS + 2 }, (_, i) => toHz((top * i) / (BANDS + 1)));
  return Array.from({ length: BANDS }, (_, b) => {
    const [lo, mid, hi] = [edge[b], edge[b + 1], edge[b + 2]] as [number, number, number],
      scale = 2 / (hi - lo),
      from = Math.ceil((lo * FFT) / RATE),
      w: number[] = [];
    for (let k = from; (k * RATE) / FFT < hi; k++) {
      const f = (k * RATE) / FFT;
      w.push(Math.max(0, Math.min((f - lo) / (mid - lo), (hi - f) / (hi - mid))) * scale);
    }
    return { from, w };
  });
})();
const cos = Float64Array.from({ length: FFT / 2 }, (_, i) => Math.cos((2 * Math.PI * i) / FFT)),
  sin = Float64Array.from({ length: FFT / 2 }, (_, i) => -Math.sin((2 * Math.PI * i) / FFT));
const flip = Uint16Array.from({ length: FFT }, (_, i) => {
  let r = 0;
  for (let b = 0; b < 9; b++) r |= ((i >> b) & 1) << (8 - b);
  return r;
});

function fft(re: Float64Array, im: Float64Array) {
  for (let i = 0; i < FFT; i++) {
    const j = flip[i]!;
    if (j > i) {
      const a = re[i]!;
      re[i] = re[j]!;
      re[j] = a;
      const b = im[i]!;
      im[i] = im[j]!;
      im[j] = b;
    }
  }
  for (let size = 2; size <= FFT; size *= 2) {
    const half = size / 2,
      step = FFT / size;
    for (let at = 0; at < FFT; at += size)
      for (let k = 0; k < half; k++) {
        const a = at + k,
          b = a + half,
          c = cos[k * step]!,
          s = sin[k * step]!,
          x = re[b]! * c - im[b]! * s,
          y = re[b]! * s + im[b]! * c;
        re[b] = re[a]! - x;
        im[b] = im[a]! - y;
        re[a] = re[a]! + x;
        im[a] = im[a]! + y;
      }
  }
}

export function features(sound: Float32Array): { data: Float32Array; frames: number } {
  const n = sound.length,
    frames = Math.floor(n / HOP),
    out = new Float32Array(BANDS * frames),
    re = new Float64Array(FFT),
    im = new Float64Array(FFT),
    power = new Float64Array(FFT / 2 + 1);
  const at = (i: number) => (i < 0 || i >= n ? 0 : i === 0 ? sound[0]! : sound[i]! - 0.97 * sound[i - 1]!),
    start = -FFT / 2 + (FFT - WIN) / 2;
  for (let f = 0; f < frames; f++) {
    re.fill(0);
    im.fill(0);
    for (let i = 0; i < WIN; i++) re[i + (FFT - WIN) / 2] = at(f * HOP + start + i) * hann[i]!;
    fft(re, im);
    for (let k = 0; k <= FFT / 2; k++) power[k] = re[k]! ** 2 + im[k]! ** 2;
    for (let b = 0; b < BANDS; b++) {
      const { from, w } = filters[b]!;
      let sum = 0;
      for (let k = 0; k < w.length; k++) sum += w[k]! * power[from + k]!;
      out[b * frames + f] = Math.log(sum + 2 ** -24);
    }
  }
  for (let b = 0; b < BANDS; b++) {
    const row = out.subarray(b * frames, (b + 1) * frames);
    let mean = 0,
      spread = 0;
    for (const v of row) mean += v / frames;
    for (const v of row) spread += (v - mean) ** 2 / Math.max(1, frames - 1);
    const by = Math.sqrt(spread) + 1e-5;
    for (let f = 0; f < frames; f++) row[f] = (row[f]! - mean) / by;
  }
  return { data: out, frames };
}
