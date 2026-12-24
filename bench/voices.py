"""Reads the test notes aloud with computer-made voices.   python3 bench/voices.py tune|more|final|final2 <models folder> [part/parts]

Two open voice engines are used: Kokoro 82M and KittenTTS (both Apache-2.0). The voices are built into the engines; no
recording of a person goes in. The two sets share no voice, and KittenTTS is heard only in the final set.
"""
import json, re, subprocess, sys, zlib
from pathlib import Path
import espeakng_loader, numpy as np, onnxruntime as ort
from phonemizer.backend.espeak.wrapper import EspeakWrapper
from phonemizer.backend import EspeakBackend
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt

SR, here = 16000, Path(__file__).parent
EspeakWrapper.set_library(espeakng_loader.get_library_path()); EspeakWrapper.set_data_path(espeakng_loader.get_data_path())

# (Kokoro voice number, way of speaking). The numbers follow the order in the Kokoro 1.0 voice table.
VOICES = dict(
    us=dict(tune=[(2, "en-us"), (9, "en-us"), (5, "en-us"), (16, "en-us"), (14, "en-us")], final=[(3, "en-us"), (7, "en-us"), (8, "en-us"), (13, "en-us"), (15, "en-us"), (18, "en-us")]),
    uk=dict(tune=[(21, "en-gb"), (23, "en-gb"), (26, "en-gb")], final=[(20, "en-gb"), (22, "en-gb"), (24, "en-gb"), (25, "en-gb"), (27, "en-gb")]),
    # Regional British and Caribbean sounds, and Hindi, Spanish, Italian, Japanese, Portuguese and Chinese voices reading English.
    accent=dict(tune=[(26, "en-gb-scotland"), (31, "en-gb"), (23, "en-gb-x-gbclan"), (33, "en-gb"), (29, "en-us"), (35, "en-gb"), (45, "en-us")],
                final=[(27, "en-gb-scotland"), (32, "en-gb"), (20, "en-029"), (34, "en-gb"), (24, "en-gb-x-gbclan"), (28, "en-us"), (22, "en-gb-x-gbcwmd"), (36, "en-gb"), (15, "en-us-nyc"), (43, "en-us"), (49, "en-us")]))
NAMES = {2: "Bella", 3: "Heart", 5: "Kore", 7: "Nova", 8: "River", 9: "Sarah", 13: "Eric", 14: "Fenrir", 15: "Liam", 16: "Michael", 18: "Puck", 20: "Alice", 21: "Emma", 22: "Isabella", 23: "Lily", 24: "Daniel", 25: "Fable", 26: "George",
         27: "Lewis", 28: "Dora", 29: "Alex", 31: "Alpha", 32: "Beta", 33: "Omega", 34: "Psi", 35: "Sara", 36: "Nicola", 43: "Alex (pt)", 45: "Xiaobei", 49: "Yunjian"}
# Kokoro writes some sounds with one letter where eSpeak uses two.
LETTERS = [("ʍ", "w"), ("ʌʉ", "W"), ("ʉ", "u"), ("tʃ", "ʧ"), ("dʒ", "ʤ"), ("eɪ", "A"), ("aɪ", "I"), ("aʊ", "W"), ("ɔɪ", "Y"), ("əʊ", "Q"), ("oʊ", "O"), ("ɚ", "əɹ"), ("ɐ", "ə"), ("ᵻ", "ɪ"), ("ɬ", "l"), ("r", "ɹ"), ("x", "k"), ("ç", "k"), ("e", "A"), ("o", "ɔ")]

# The extra practice set uses the tuning voices. The second final set uses voices that no earlier set had: Kokoro voices not used
# before, and new ones made by mixing two of the built-in voices half and half.
for kind in VOICES.values(): kind["more"] = kind["tune"]
VOICES["us"]["final2"] = [(n, "en-us") for n in (0, 1, 4, 6, 11, 12, 17, (3, 10), (13, 19))]
VOICES["uk"]["final2"] = [(n, "en-gb") for n in ((20, 22), (24, 27), (21, 22), (25, 26), (20, 23), (24, 25), (26, 27), (21, 23))]
VOICES["accent"]["final2"] = [((25, 27), "en-gb-scotland"), ((31, 32), "en-gb"), ((20, 21), "en-029"), ((33, 34), "en-gb"), ((24, 26), "en-gb-x-gbclan"), (30, "en-us"), ((22, 23), "en-gb-x-gbcwmd"), (37, "en-gb"), (12, "en-us-nyc"), (42, "en-us"), (46, "en-us")]

class Voice:
    def __init__(self, folder):
        self.folder, self.models, self.tongues = folder, {}, {}
    def model(self, name):
        if name not in self.models:
            d, f, shape = (self.folder / "kokoro-multi-lang-v1_0", "model.onnx", (-1, 510, 256)) if name == "kokoro" else (self.folder / "kitten-nano-en-v0_2-fp16", "model.fp16.onnx", (-1, 1, 256))
            o = ort.SessionOptions(); o.intra_op_num_threads = 1
            ids = dict((l[: l.rindex(" ")] or " ", int(l[l.rindex(" ") + 1:])) for l in (d / "tokens.txt").read_text().splitlines())
            self.models[name] = ort.InferenceSession(str(d / f), o), np.fromfile(d / "voices.bin", np.float32).reshape(shape), ids
        return self.models[name]
    def sounds(self, text, tongue):
        if tongue not in self.tongues: self.tongues[tongue] = EspeakBackend(tongue, preserve_punctuation=True, with_stress=True)
        return self.tongues[tongue].phonemize([text])[0].strip()
    def say(self, text, name, number, tongue, speed):
        net, styles, ids = self.model(name); out = []; style = (styles[number[0]] + styles[number[1]]) / 2 if isinstance(number, tuple) else styles[number]
        for piece in re.split(r"(\[pause [\d.]+\])|(?<=[.?!])\s+", text):
            if not piece or not re.search(r"[a-z]", piece, re.I): continue
            gap = re.match(r"\[pause ([\d.]+)\]", piece)
            if gap: out.append(np.zeros(int(float(gap[1]) * 24000))); continue
            p = self.sounds(piece, tongue)
            if name == "kokoro":
                for a, b in LETTERS: p = p.replace(a, b)
                if tongue.startswith("en-us"): p = p.replace("ː", "")
            lost = set(p) - set(ids)
            if lost - set("\u0303\u0329\u032a-"): raise SystemExit(f"sounds the voice does not know: {lost} in {p}")
            t = [ids[c] for c in p if c in ids]
            if len(t) > 500: raise SystemExit("sentence too long")
            keys = [i.name for i in net.get_inputs()]
            a = net.run(None, {keys[0]: np.array([[0, *t, 0]]), "style": style[min(len(t), len(style) - 1)][None], "speed": np.array([speed], np.float32)})[0].ravel()
            out.append(a if name == "kokoro" else a[:-5000])
        return resample_poly(np.concatenate(out), 2, 3)

def band(x, lo, hi): return sosfilt(butter(4, [lo, hi], "band", fs=SR, output="sos"), x)

def backdrop(kind, n, rng):
    """Background sounds, made from noise and tones by code."""
    t, white = np.arange(n) / SR, rng.standard_normal(n)
    if kind == "traffic": x = band(white, 40, 500) * (1 + 0.8 * np.sin(2 * np.pi * t / 7 + rng.random() * 6)) + 0.2 * band(rng.standard_normal(n), 500, 3000)
    elif kind == "vacuum": x = band(white, 200, 5000) + 0.15 * sum(np.sin(2 * np.pi * f * t) for f in (110, 220, 331, 440))
    elif kind == "drill":
        on = (np.sin(2 * np.pi * t / 6 + rng.random() * 6) > 0.2) * 1.0
        x = np.convolve(on, np.ones(800) / 800, "same") * (np.sign(np.sin(2 * np.pi * 92 * t)) * 0.6 + band(white, 800, 6000)) + 0.05 * white
    elif kind == "rain": x = band(white, 1000, 7000) + 0.5 * band(rng.standard_normal(n), 100, 800)
    else:  # van: engine hum and road
        x = band(white, 50, 900) + 0.4 * sum(np.sin(2 * np.pi * f * t + 0.5 * np.sin(2 * np.pi * 0.3 * t)) / i for i, f in enumerate((38, 76, 115, 152), 1))
    return x / np.sqrt(np.mean(x ** 2))

def room(x, rng, seconds):
    n = int(seconds * SR); h = rng.standard_normal(n) * np.exp(-6.9 * np.arange(n) / n) * 0.08; h[0] = 1
    return fftconvolve(x, h)[: len(x)]

if __name__ == "__main__":
    name, folder = sys.argv[1], Path(sys.argv[2]); part, parts = map(int, (sys.argv[3] if len(sys.argv) > 3 else "0/1").split("/"))
    notes, voices, out = json.loads((here / name / "notes.json").read_text()), Voice(folder), here / name / "audio"; out.mkdir(exist_ok=True)
    for i, note in enumerate(notes):
        if i % parts != part or (out / f"{note['id']}.ogg").exists(): continue
        rng = np.random.default_rng(zlib.crc32(f"{name}-{note['id']}".encode()))
        group, uk = note["group"], note["region"] != "US"
        kind = "accent" if group == "accent" else "uk" if uk else "us"
        choice = VOICES[kind][name]; number, tongue = choice[i % len(choice)]
        model, voice = "kokoro", f"Kokoro {' and '.join(NAMES.get(n, str(n)) for n in (number if isinstance(number, tuple) else (number,)))}, {tongue}"
        if name == "final" and group != "accent" and i % 4 == 3: model, number = "kitten", (i // 4) % 8; voice = f"KittenTTS {number}, {tongue}"
        if name == "final2" and group != "accent" and i % 4 == 3: k = (i // 4) % 8; model, number = "kitten", (k, (k + 3) % 8); voice = f"KittenTTS {k} and {(k + 3) % 8}, {tongue}"
        speed = rng.uniform(1.35, 1.55) if group == "fast" else rng.uniform(0.92, 1.15)
        x, sound = voices.say(note["say"], model, number, tongue, speed), None
        x = np.concatenate([np.zeros(SR // 3), x, np.zeros(SR // 3)]); x = x / np.sqrt(np.mean(x[np.abs(x) > 0.01] ** 2))
        if group == "noise":
            sound, snr = ["traffic", "vacuum", "drill", "rain", "van"][i % 5], rng.uniform(4, 12)
            x = room(x, rng, rng.uniform(0.2, 0.5)) + backdrop(sound, len(x), rng) * 10 ** (-snr / 20); sound = f"{sound}, {snr:.0f} dB below the voice"
        elif group != "clear": x = room(x, rng, rng.uniform(0.1, 0.3)) + backdrop("van", len(x), rng) * 0.01
        x = (0.5 * x / np.max(np.abs(x)) * 32767).astype(np.int16)
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "libopus", "-b:a", "24k", str(out / f"{note['id']}.ogg")], input=x.tobytes(), check=True)
        (out / f"{note['id']}.json").write_text(json.dumps(dict(voice=voice, speed=round(speed, 2), noise=sound, seconds=round(len(x) / SR, 1))))
