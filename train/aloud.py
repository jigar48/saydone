"""Reads the training notes aloud with KittenTTS, so the marker can also learn from what the speech model mishears.
python3 train/aloud.py <marked.json> <models folder> <out folder> [part/parts]"""
import json, subprocess, sys, zlib
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).parent.parent / "bench"))
from voices import SR, Voice, backdrop, room
notes, voices, out = json.loads(Path(sys.argv[1]).read_text()), Voice(Path(sys.argv[2])), Path(sys.argv[3]); part, parts = map(int, (sys.argv[4] if len(sys.argv) > 4 else "0/1").split("/")); out.mkdir(exist_ok=True)
for i, n in enumerate(notes):
    f = out / f"{n['id']}.ogg"
    if i % parts != part or f.exists(): continue
    rng = np.random.default_rng(zlib.crc32(n["id"].encode()))
    tongue = "en-us" if n["region"] == "US" else ["en-gb", "en-gb-scotland", "en-gb", "en-gb-x-gbclan", "en-gb-x-gbcwmd"][i % 5]
    x = voices.say(n["say"], "kitten", i % 8, tongue, rng.uniform(0.95, 1.45)); x = np.concatenate([np.zeros(SR // 3), x, np.zeros(SR // 3)]); x = x / np.sqrt(np.mean(x[np.abs(x) > 0.01] ** 2))
    x = room(x, rng, rng.uniform(0.1, 0.4)) + backdrop(["traffic", "vacuum", "drill", "rain", "van"][i % 5], len(x), rng) * 10 ** (-rng.uniform(5, 25) / 20)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "libopus", "-b:a", "24k", str(f)], input=(0.5 * x / np.abs(x).max() * 32767).astype(np.int16).tobytes(), check=True)
