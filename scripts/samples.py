"""Makes the sample recordings on the start page with computer-made voices.   python3 scripts/samples.py <models folder>
The people, businesses, jobs and prices are invented. None of these notes is in either test set."""
import json, subprocess, sys
from pathlib import Path
import numpy as np
root = Path(__file__).parent.parent; sys.path.insert(0, str(root / "bench"))
import voices
voices.resample_poly = lambda x, up, down: x  # keep the full 24 kHz sound
NOTES = [
    dict(file="plumber.mp3", who="Plumber", about="A tap, a valve and a change of mind", recorded="2026-09-10", voice=26, tongue="en-gb", speed=1.0, say="""Right, that's me finished at Mrs Hartley's, twenty two Orchard Lane. The kitchen tap was dripping, so I fitted a new mixer tap and replaced the isolation valve. The tap was sixty four pounds fifty and the valve was eight pounds. I was there two hours. No, make that three, I had to go back out for the valve. It's forty five pounds an hour, plus VAT at twenty percent. The stopcock under the sink is seized solid. I'll come back next Thursday to replace that. And Mrs Hartley is going to clear out the cupboard by Wednesday."""),
    dict(file="cleaner.mp3", who="Cleaner", about="A few details left out, so they stay blank", recorded="2026-10-06", voice=21, tongue="en-gb", speed=1.02, say="""Hi, this is for the Beacon Street Studio, I was there this morning. I vacuumed the main room, washed the mirrors and mopped both bathrooms. The towel rail in the small bathroom is loose, it nearly came off in my hand. I used a bottle of glass cleaner and two rolls of bin bags. Somebody needs to order more hand soap before Friday. I didn't write down when I started, so I'll have to check the hours."""),
    dict(file="carer.mp3", who="Carer", about="A morning visit, with something to follow up", recorded="2026-11-17", voice=23, tongue="en-gb", speed=0.98, say="""Morning visit with Mr Abernethy at Flat 4, Rowan Court. I helped him wash and dress, made his breakfast and gave him his morning tablets. He was in good spirits. His left ankle is swollen, and that's new since yesterday. I was with him from half past eight till quarter past nine. The district nurse needs to look at his ankle today. And I'll phone his daughter this evening to let her know."""),
    dict(file="handyman.mp3", who="Handyman", about="Two jobs in one note", recorded="2026-06-12", voice=16, tongue="en-us", speed=1.03, say="""Okay, two jobs today. First one was Denise Calloway at eighteen Pine Street. I hung a new storm door and fixed the back step. The door was two hundred and ten dollars. That took three hours. The second job was the Riverside Bakery on Canal Street. I replaced four ceiling tiles at nine dollars each and patched the drywall by the freezer. There's a leak above that ceiling, so it's going to stain again. They need to call a plumber this week. That one was two hours. Both jobs are sixty dollars an hour."""),
]
v, out = voices.Voice(Path(sys.argv[1])), root / "public/samples"; listing = []
for n in NOTES:
    x = v.say(" ".join(n["say"].split()), "kokoro", n["voice"], n["tongue"], n["speed"]); x = x / np.abs(x).max() * 0.8
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", "24000", "-ac", "1", "-i", "-", "-b:a", "64k", str(out / n["file"])], input=x.astype(np.float32).tobytes(), check=True)
    listing.append(dict(file=n["file"], who=n["who"], about=n["about"], seconds=round(len(x) / 24000), recorded=n["recorded"]))
(out / "samples.json").write_text(json.dumps(listing, indent=1) + "\n"); print(listing)
