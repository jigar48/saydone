"""Composes assets/music.m4a from scratch: a finger-picked acoustic guitar, a second guitar for the tune, soft bass, shaker and foot tap.
Every sound is made by code. Nothing is sampled, so there is nothing to license. Needs numpy and ffmpeg.   python3 video/music.py [seconds]"""
import subprocess
import sys
from pathlib import Path

import numpy as np

SR, BPM = 44100, 88
BEAT = 60 / BPM
LENGTH = float(sys.argv[1]) if len(sys.argv) > 1 else 72.0
BARS = int((LENGTH - 4.5) / (4 * BEAT))  # the last chord rings out for the rest
N = int(SR * LENGTH)
rng = np.random.default_rng(12)
dry, wet = np.zeros((N, 2)), np.zeros((N, 2))


def hz(note):
    return 440 * 2 ** ((note - 69) / 12)


def put(bus, beat, sound, pan=0.0, gain=1.0):
    i = max(0, int((beat * BEAT + rng.normal(0, 0.005)) * SR))
    s = sound[: max(0, N - i)] * gain
    bus[i : i + len(s), 0] += s * np.cos((pan + 1) * np.pi / 4)
    bus[i : i + len(s), 1] += s * np.sin((pan + 1) * np.pi / 4)


def string(note, seconds, bright=0.5, ring=0.9965):
    """A plucked string: a short burst runs round a loop and gets a little duller each time. Tuned finely by resampling."""
    n, exact = int(SR * seconds), SR / hz(note)
    size = int(exact)
    burst = rng.uniform(-1, 1, size)
    dull = max(1, int((1 - bright) * 14))
    burst = np.convolve(np.tile(burst, 3), np.ones(dull) / dull, "same")[size : 2 * size]
    burst -= np.roll(burst, int(size * 0.17))  # plucked near the sound hole
    burst /= np.abs(burst).max() + 1e-9
    turns = n // size + 3
    out, loop = np.empty(turns * size), burst
    for k in range(turns):
        out[k * size : (k + 1) * size] = loop
        loop = ring * (0.5 * loop + 0.25 * np.roll(loop, 1) + 0.25 * np.roll(loop, -1))
    out = np.interp(np.arange(n) * size / exact, np.arange(len(out)), out)
    t = np.arange(n) / SR
    return out * np.minimum(1, t / 0.0015) * np.minimum(1, (t[-1] - t) / 0.06)


def body(x):
    """The wooden box: it lifts a few low notes and softens the top."""
    f = np.fft.rfftfreq(len(x), 1 / SR)
    lift = 1 + 1.3 * np.exp(-(((f - 105) / 28) ** 2)) + 0.9 * np.exp(-(((f - 205) / 45) ** 2)) + 0.4 * np.exp(-(((f - 420) / 90) ** 2))
    return np.fft.irfft(np.fft.rfft(x, axis=0) * (lift / (1 + (f / 5200) ** 2) / (1 + (55 / np.maximum(f, 1)) ** 4))[:, None], len(x), axis=0)


def bass(note, beats):
    t = np.arange(int(SR * beats * BEAT)) / SR
    f = hz(note)
    s = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t) * np.exp(-t * 5)
    return s * np.exp(-t * 1.6) * np.minimum(1, t / 0.012) * np.minimum(1, (t[-1] - t) / 0.08)


def shaker(gain):
    t = np.arange(int(SR * 0.11)) / SR
    x = rng.standard_normal(len(t))
    x = x - np.convolve(x, np.ones(7) / 7, "same")
    return x * np.sin(np.pi * np.minimum(1, t / 0.1)) ** 2 * gain


def foot():
    t = np.arange(int(SR * 0.25)) / SR
    return np.sin(2 * np.pi * (62 * t + 1.4 * (1 - np.exp(-t * 40)))) * np.exp(-t * 17)


# In G. Each chord: two bass strings for the thumb, then the three upper strings.
G, C, EM, D, AM, GB = (43, 50, 55, 59, 67), (48, 43, 55, 60, 64), (40, 47, 55, 59, 64), (50, 45, 57, 62, 66), (45, 52, 57, 60, 64), (47, 50, 55, 62, 67)
VERSE, LIFT = [G, GB, C, C, EM, D, C, D], [C, D, G, EM, AM, C, D, D]
# (bar, beat, note): a small tune that leaves gaps.
TUNE = [(0, 0, 74), (0, 1.5, 76), (0, 2, 79), (1, 1, 78), (1, 2, 74), (2, 0, 71), (2, 1.5, 74), (2, 2.5, 76), (3, 0, 74), (4, 0, 72), (4, 1, 76), (4, 2, 79), (4, 3, 76), (5, 0.5, 74), (5, 2, 72), (6, 0, 69), (6, 1, 71), (6, 2, 74), (7, 0, 74), (7, 2, 78)]

guitar, second = np.zeros((N, 2)), np.zeros((N, 2))
for bar in range(BARS):
    at, block = bar * 4, (bar // 8) % 3
    chord = (LIFT if block == 1 else VERSE)[bar % 8]
    low, low2, a, b, c = chord
    # Thumb on every beat, fingers in between: the rocking pattern of folk guitar.
    for k, n, g in ((0, low, 0.95), (1, low2, 0.62), (2, low, 0.78), (3, low2, 0.6)):
        put(guitar, at + k, string(n, 2.6, 0.35), -0.25, g * 0.5)
    for k, n, g in ((0, c, 0.7), (0.5, a, 0.45), (1.5, b, 0.6), (2, c, 0.5), (2.5, a, 0.42), (3.5, b, 0.55)):
        put(guitar, at + k, string(n, 2.2, 0.55), -0.25, g * 0.34)
    if bar >= 2:
        put(dry, at, bass(low - 12 if low > 45 else low, 1.9), 0, 0.17)
        put(dry, at + 2, bass(low - 12 if low > 45 else low, 1.7), 0, 0.12)
        for k in range(8):
            put(wet, at + k / 2, shaker(1), 0.35, 0.022 if k % 2 else 0.012)
        put(dry, at, foot(), 0, 0.2)
        put(dry, at + 2, foot(), 0, 0.13)
    if block == 1 or bar >= BARS - 5:
        for x, k, n in TUNE:
            if x == bar % 8:
                put(second, at + k, string(n, 2.4, 0.6, 0.9975), 0.4, 0.3)
end = BARS * 4
for k, n in enumerate((43, 50, 55, 59, 67, 71)):
    put(guitar, end + k * 0.07, string(n, 4.4, 0.45, 0.998), -0.1, 0.42)
put(dry, end, bass(43, 4), 0, 0.17)

wet += body(guitar) + body(second)
t = np.arange(int(SR * 1.3)) / SR
size, mix = 1 << int(np.ceil(np.log2(N + len(t)))), dry.copy()
for ch in range(2):
    echo = np.convolve(rng.standard_normal(len(t)) * np.exp(-t * 5), np.ones(8) / 8, "same")
    room = np.fft.irfft(np.fft.rfft(wet[:, ch], size) * np.fft.rfft(echo / np.sqrt((echo**2).sum()), size), size)[:N]
    mix[:, ch] += wet[:, ch] + 0.2 * room
mix = np.tanh(mix / np.percentile(np.abs(mix), 99.8) * 0.7)
out = Path(__file__).parent / "assets"
out.mkdir(exist_ok=True)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", "loudnorm=I=-20:TP=-2", "-ar", "44100", "-c:a", "aac", "-b:a", "160k", str(out / "music.m4a")], input=mix.astype("<f4").tobytes(), check=True)
print(f"{LENGTH:.1f} seconds, {BARS} bars")
