// Everything to do with sound: recording, opening files, and changing both to the 16,000 samples a second the model wants.
import { RATE } from "../hear/features.ts";

export interface Recorder {
  stop: () => Promise<void>;
}

/** Changes the sample rate bit by bit while someone is talking, with a low-pass filter so high sounds do not fold back. */
export function resampler(from: number, to = RATE) {
  if (from === to) return (x: Float32Array) => x;
  const step = from / to,
    cut = Math.min(1, to / from) * 0.95,
    half = Math.ceil(16 * Math.max(1, step));
  let held = new Float32Array(half),
    at = half; // `at` is the place of the next output sample inside `held`.
  return (x: Float32Array) => {
    const all = new Float32Array(held.length + x.length);
    all.set(held);
    all.set(x, held.length);
    const out: number[] = [];
    for (; at + half < all.length; at += step) {
      const middle = Math.floor(at);
      let sum = 0;
      for (let i = middle - half + 1; i <= middle + half; i++) {
        const d = i - at,
          wave = d === 0 ? cut : Math.sin(Math.PI * d * cut) / (Math.PI * d),
          window = 0.5 + 0.5 * Math.cos((Math.PI * d) / (half + 1));
        sum += (all[i] ?? 0) * wave * window;
      }
      out.push(sum);
    }
    const drop = Math.max(0, Math.floor(at) - half);
    held = all.slice(drop);
    at -= drop;
    return Float32Array.from(out);
  };
}

export async function record(onSound: (x: Float32Array) => void, onEnd: () => void): Promise<Recorder> {
  const mic = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: false, noiseSuppression: true, autoGainControl: true },
  });
  const ctx = new AudioContext();
  await ctx.audioWorklet.addModule(`${import.meta.env.BASE_URL}recorder.js`);
  await ctx.resume();
  const node = new AudioWorkletNode(ctx, "recorder", { numberOfOutputs: 0 }),
    change = resampler(ctx.sampleRate);
  node.port.onmessage = ({ data }: MessageEvent<Float32Array>) => onSound(change(data));
  ctx.createMediaStreamSource(mic).connect(node);
  // The microphone can be taken away: unplugged, or a phone call.
  mic.getTracks().forEach((t) => (t.onended = onEnd));
  return {
    stop: async () => {
      // Let the last tenth of a second arrive.
      await new Promise((r) => setTimeout(r, 150));
      mic.getTracks().forEach((t) => {
        t.onended = null;
        t.stop();
      });
      node.port.onmessage = null;
      await ctx.close();
    },
  };
}

export async function open(file: Blob): Promise<Float32Array> {
  const raw = await file.arrayBuffer(),
    ctx = new OfflineAudioContext(1, 1, RATE);
  const sound = await ctx.decodeAudioData(raw); // Comes back at 16,000 samples a second already.
  const out = new Float32Array(sound.length);
  for (let c = 0; c < sound.numberOfChannels; c++) sound.getChannelData(c).forEach((v, i) => (out[i]! += v / sound.numberOfChannels));
  return out;
}

export function join(pieces: Float32Array[]): Float32Array {
  const out = new Float32Array(pieces.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of pieces) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

/** A plain WAV file, so the page can play any part of the recording. It stays in memory. */
export function wav(sound: Float32Array): Blob {
  const view = new DataView(new ArrayBuffer(44 + sound.length * 2)),
    text = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF");
  view.setUint32(4, 36 + sound.length * 2, true);
  text(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, RATE, true);
  view.setUint32(28, RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, sound.length * 2, true);
  sound.forEach((v, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true));
  return new Blob([view], { type: "audio/wav" });
}
