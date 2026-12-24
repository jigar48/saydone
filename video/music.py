"""Composes assets/music.m4a from scratch: a small swing trio of walking bass, brushes and vibraphone, all made by code.
Nothing is sampled, so there is nothing to license. Needs numpy and ffmpeg."""
import subprocess
from pathlib import Path

import numpy as np

SR, BPM, BARS = 44100, 138, 54
BEAT, SWING = 60 / BPM, 0.64  # the off-beat falls late, about two thirds through
N = int(SR * BEAT * 4 * BARS)
rng = np.random.default_rng(7)
dry, wet = np.zeros((N, 2)), np.zeros((N, 2))


def hz(note):
    return 440 * 2 ** ((note - 69) / 12)


def put(bus, beat, sound, pan=0.0, gain=1.0):
    i = max(0, int((beat * BEAT + rng.normal(0, 0.004)) * SR))  # no player is exactly on the beat
    s = sound[: max(0, N - i)] * gain
    bus[i : i + len(s), 0] += s * np.cos((pan + 1) * np.pi / 4)
    bus[i : i + len(s), 1] += s * np.sin((pan + 1) * np.pi / 4)


def bass(note, beats):
    """A plucked string: a burst of noise going round a loop that dulls it a little each time."""
    n, size = int(SR * beats * BEAT), int(SR / hz(note))
    loop = np.convolve(rng.uniform(-1, 1, size + 8), np.ones(9) / 9, "valid")
    out = np.empty(n)
    for i in range(0, n, size):
        out[i : i + size] = loop[: min(size, n - i)]
        loop = 0.994 * (0.5 * loop + 0.25 * np.roll(loop, 1) + 0.25 * np.roll(loop, -1))
    t = np.arange(n) / SR
    out += 0.9 * np.sin(2 * np.pi * hz(note) * t) * np.exp(-t * 3)
    return out * np.minimum(1, t / 0.004) * np.minimum(1, (t[-1] - t) / 0.03)


def vibes(note, beats=3.0):
    """Struck metal bars: the note, one two octaves up, one far above that fades at once, and a slow wobble."""
    t = np.arange(int(SR * (beats * BEAT + 0.6))) / SR
    f = hz(note)
    s = np.sin(2 * np.pi * f * t) * np.exp(-t * 1.9) + 0.22 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 5) + 0.07 * np.sin(2 * np.pi * f * 10.1 * t) * np.exp(-t * 26)
    return s * (1 + 0.22 * np.sin(2 * np.pi * 5.1 * t)) * np.minimum(1, t / 0.002) * np.minimum(1, (t[-1] - t) / 0.2)


def hiss(seconds, shape, dull):
    t = np.arange(int(SR * seconds)) / SR
    x = rng.standard_normal(len(t))
    return (x - np.convolve(x, np.ones(dull) / dull, "same")) * shape(t)


ride = lambda: hiss(0.4, lambda t: np.exp(-t * 16), 5)
brush = lambda: hiss(BEAT * 0.95, lambda t: np.sin(np.pi * np.minimum(1, t / (BEAT * 0.95))) ** 1.5, 14)
tap = lambda: hiss(0.16, lambda t: np.exp(-t * 30), 26)

# Two bars a chord line, in F: Gm7 C7 | Am7 D7 | Gm7 C7 | Fmaj7, then a turn through Bbmaj7 and Bdim.
CHORDS = [(31, (58, 62, 65, 69)), (36, (58, 62, 64, 69)), (33, (55, 60, 64, 67)), (38, (54, 60, 64, 66)), (31, (58, 62, 65, 69)), (36, (58, 62, 64, 67)), (29, (57, 60, 64, 67)), (29, (57, 60, 62, 67)),
          (34, (57, 62, 65, 69)), (35, (56, 62, 65, 68)), (36, (57, 60, 65, 69)), (38, (54, 60, 64, 69)), (31, (58, 62, 65, 69)), (36, (58, 62, 64, 69)), (29, (57, 60, 64, 67)), (36, (58, 62, 64, 67))]
# (bar, beat, note, length). Two answers to the same question.
TUNE = [(0, 0, 74, 1), (0, 1.5, 77, 0.5), (0, 2, 81, 1.5), (1, 0.5, 79, 0.5), (1, 1, 76, 2), (2, 0, 72, 1), (2, 1.5, 76, 0.5), (2, 2, 79, 1.5), (3, 0.5, 78, 0.5), (3, 1, 74, 2.5), (4, 0.5, 70, 0.5), (4, 1, 74, 0.5), (4, 1.5, 77, 0.5), (4, 2, 81, 1),
        (5, 0, 82, 0.5), (5, 0.5, 81, 0.5), (5, 1, 79, 0.5), (5, 2.5, 76, 1), (6, 0, 77, 3), (8, 0, 81, 1), (8, 1.5, 82, 0.5), (8, 2, 86, 1.5), (9, 0.5, 84, 0.5), (9, 1, 80, 2), (10, 0, 84, 1), (10, 1.5, 81, 0.5), (10, 2, 77, 1), (11, 0.5, 78, 0.5), (11, 1, 81, 2),
        (12, 0, 82, 1), (12, 1.5, 81, 0.5), (12, 2, 77, 1), (13, 0.5, 76, 0.5), (13, 1, 72, 1), (14, 0, 77, 3)]


def late(beat):
    return int(beat) + (SWING if beat % 1 else 0)


for bar in range(BARS):
    at, (root, notes) = bar * 4, CHORDS[bar % 16]
    ahead = CHORDS[(bar + 1) % 16][0]
    last = bar >= BARS - 2
    if last:
        if bar == BARS - 2:
            put(dry, at, bass(29, 6), 0, 0.5)
            for k, n in enumerate((57, 60, 64, 67, 74)):
                put(wet, at + k * 0.12, vibes(n, 6), 0.3, 0.13)
        continue
    # Walking bass: the root, two steps of the chord, then a half step below or above the next root.
    third = notes[2] % 12 - root % 12
    walk = (root, root + (third % 12), root + 7, ahead + (1 if bar % 3 else -1))
    if bar < 2:
        walk = (root, None, root + 7, None)
    for k, n in enumerate(walk):
        if n is not None:
            put(dry, at + k, bass(n + 12 * (n < 28), 0.96 if bar >= 2 else 1.7), 0, 0.42 if k % 2 == 0 else 0.36)
    # Brushes: a soft circle on every beat, a tap on two and four, and the ride cymbal's skip.
    if bar >= 2:
        for k in range(4):
            put(dry, at + k, brush(), 0.25, 0.028)
            put(dry, at + k, ride(), -0.35, 0.03)
            if k % 2:
                put(dry, at + k + SWING, ride(), -0.35, 0.02)
                put(dry, at + k, tap(), 0.1, 0.1)
    # Chords, short and off the beat, never the same place twice in a row.
    for k in ((0, 2.5), (1.5,), (0.5, 3), (1.5, 3.5))[bar % 4]:
        for j, n in enumerate(notes):
            put(wet, at + late(k), vibes(n, 0.9), 0.1 + j * 0.12, 0.05)
    if 4 <= bar < 20 or bar >= 36:
        for b, k, n, long in TUNE:
            if b == (bar - 4) % 16:
                put(wet, at + late(k), vibes(n, long), -0.15, 0.16)

t = np.arange(int(SR * 0.9)) / SR
size, mix = 1 << int(np.ceil(np.log2(N + len(t)))), dry.copy()
for c in range(2):
    echo = np.convolve(rng.standard_normal(len(t)) * np.exp(-t * 7), np.ones(5) / 5, "same")
    room = np.fft.irfft(np.fft.rfft(wet[:, c] + 0.12 * dry[:, c], size) * np.fft.rfft(echo / np.sqrt((echo**2).sum()), size), size)[:N]
    mix[:, c] += wet[:, c] + 0.25 * room
mix = np.tanh(mix / np.percentile(np.abs(mix), 99.8) * 0.8)
out = Path(__file__).parent / "assets"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", "loudnorm=I=-18:TP=-1.5", "-ar", "44100", "-c:a", "aac", "-b:a", "160k", str(out / "music.m4a")], input=mix.astype("<f4").tobytes(), check=True)
print(f"{N / SR:.1f} seconds")
