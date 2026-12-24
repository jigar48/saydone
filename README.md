# Saydone

[![Test and publish](https://github.com/jigar48/saydone/actions/workflows/site.yml/badge.svg)](https://github.com/jigar48/saydone/actions/workflows/site.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-1c2a9c)](LICENSE)

Built by **Jigar Prajapati** | [Portfolio](https://jigar48.github.io/automatewithjigar) | [LinkedIn](https://www.linkedin.com/in/buildaiwith-jigar-prajapati/)

**Say it once. The paperwork is done.** Talk for a minute after a job. Saydone writes down your words and fills in a job report, a task list and a draft invoice. You check them and save a PDF. The recording never leaves your device.

### [Try it: jigar48.github.io/saydone](https://jigar48.github.io/saydone/)

[![A plumber's voice note is played, the words appear and three papers fill in](docs/demo.gif)](docs/saydone-demo.mp4)

**[Watch the full demo (71 seconds, with sound)](docs/saydone-demo.mp4).** The app is recorded at real speed; the preview above is sped up.

## What it fills in

| Paper | Details |
|---|---|
| Job report | Customer, place, date, work done, problems found, parts used, hours |
| Task list | What to do next, who does it, by when |
| Draft invoice | Labor, parts, prices, tax and total |

**It is built to be checked:**

- **Tap a detail to see the exact words** it came from and hear that part of the recording.
- **What it found no words for stays blank**, marked "Not mentioned".
- **It follows corrections.** "Two hours. No, make that three" gives 3, and shows both.
- **It asks when a word was unclear**, and offers both numbers when fifteen could be fifty.
- **Plain code does the sums and dates**, not AI. A missing price is shown as missing, not as zero.
- **The invoice always says "draft"**, and nothing is sent anywhere.

## Measured results

**It got 979 of 1,627 details right (60%)** in 110 voice notes it had never heard. It got 140 wrong, missed 508 and **invented 198**. This is the first and only run on this set ([full report with every mistake](reports/final.md)).

So treat it as a fast first draft. Names and totals need checking every time.

| Detail | Said in the notes | Correct | Wrong | Missed | Invented |
|---|---|---|---|---|---|
| Customer | 104 | 32 (31%) | 54 | 18 | 0 |
| Place | 98 | 40 (41%) | 21 | 37 | 2 |
| Date | 79 | 57 (72%) | 2 | 20 | 5 |
| Hours | 94 | 60 (64%) | 15 | 19 | 1 |
| Work done | 253 | 190 (75%) | 0 | 63 | 32 |
| Problems found | 159 | 115 (72%) | 0 | 44 | 36 |
| Parts used | 87 | 49 (56%) | 0 | 38 | 37 |
| Part quantity | 68 | 36 (53%) | 2 | 30 | 3 |
| Part price | 70 | 36 (51%) | 5 | 29 | 34 |
| Task | 157 | 110 (70%) | 0 | 47 | 42 |
| Task: who | 150 | 62 (41%) | 26 | 62 | 0 |
| Task: by when | 112 | 55 (49%) | 11 | 46 | 1 |
| Price per hour | 50 | 32 (64%) | 2 | 16 | 2 |
| Fixed price | 30 | 14 (47%) | 2 | 14 | 0 |
| Other charges | 20 | 12 (60%) | 0 | 8 | 0 |
| Tax rate | 10 | 6 (60%) | 0 | 4 | 0 |
| Currency | 86 | 73 (85%) | 0 | 13 | 3 |
| **All fields** | **1627** | **979 (60%)** | **140** | **508** | **198** |
| Invoice total | 87 | 30 (34%) | 41 | 16 | 3 |

"Invented" means the paper shows something the note did not give for that field. Every one comes from words in the recording: often a sentence put under the wrong heading, a misheard part, or a number read as a price. **Only 150 of the 338 wrong or invented details were marked "please check"**, so the marks help but do not catch everything. In 11 notes with nothing useful in them, it still filled in 16 details.

| | |
|---|---|
| Words heard right | 89.7% (word error rate 10.3%) |
| Time per note | 1.5 seconds in the middle, 2.8 at most, for notes of about 33 seconds, on a 4-core server processor |

<details><summary>Results by kind of note</summary>

| Kind of note | Notes | Word error rate | Correct | Wrong | Missed | Invented |
|---|---|---|---|---|---|---|
| Clear speech | 11 | 7.5% | 124 of 171 (73%) | 12 | 35 | 11 |
| Background noise | 11 | 16.5% | 100 of 182 (55%) | 19 | 63 | 20 |
| Accents | 11 | 8.4% | 144 of 181 (80%) | 12 | 25 | 15 |
| Fast talking | 11 | 19.5% | 98 of 197 (50%) | 10 | 89 | 28 |
| Pauses and “um” | 11 | 16.6% | 102 of 157 (65%) | 20 | 35 | 10 |
| Corrections | 11 | 8.9% | 91 of 156 (58%) | 26 | 39 | 28 |
| Details left out | 11 | 4.0% | 42 of 94 (45%) | 4 | 48 | 7 |
| Several jobs | 11 | 8.1% | 129 of 273 (47%) | 22 | 122 | 44 |
| Similar-sounding numbers | 11 | 6.8% | 149 of 216 (69%) | 15 | 52 | 19 |
| Nothing useful | 11 | 4.8% | 0 of 0 | 0 | 0 | 16 |

</details>

**On the notes I tuned it with, it scored 77%** ([report](reports/tune.md)). The drop to 60% is the reason to keep a separate set. The usual problems:

- **Names.** Only 32 of 104 customers were right. A name that sounds almost right counts as wrong.
- **Noise and fast talking**, where about one word in six was misheard.
- **Several jobs in one note.** Details can land in the wrong job or go missing.
- **One mistake spoils the total.** 30 of 87 invoice totals were right.

I left these as they are. Fixing them after seeing the answers would make the 60% untrue for this version.

**How the test was made.** The notes are invented and read by computer-made voices, **which are easier to understand than real people**, so expect lower scores with real voices. Noise was added by code. Each of the ten kinds has 11 notes. The answers were saved in [this commit](https://github.com/jigar48/saydone/commit/d025f664f834ed740971bf98e54b68e7a187bfad) and the app was frozen in [this one](https://github.com/jigar48/saydone/commit/73391af01e046e6eb9fd3f08d3e16889cdf21065), both before the run. The two sets share no voice and no notes. The rules for marking are in the [guide](bench/GUIDE.md).

### Choosing the models

Speech, on 120 short recordings of real people with different accents from [EdAcc](https://huggingface.co/datasets/edinburghcstr/edacc). This checks the words only, not the papers:

| Model | Words wrong | Work for one minute of speech, one thread |
|---|---|---|
| **Parakeet 110M (used here)** | **17.4%** | **2.3 s** |
| Whisper small | 19.9% | 31.4 s |
| Whisper base | 22.7% | 12.6 s |
| Moonshine base | 23.9% | 5.8 s |
| Moonshine tiny | 31.7% | 3.4 s |

Picking out the details, on 20 tuning notes with the exact words given:

| Method | Correct, of 359 | Invented |
|---|---|---|
| **Plain rules and a small sorting model (used here)** | **325** | **8** |
| LFM2.5 350M, a language model | 86 | 85 |

The second comparison is not even: I had tuned the rules on these notes. I also tried Qwen3 0.6B, but it returned almost only empty answers in my setup, so I don't count it as a fair test of that model.

## Privacy

| Rule | How it is kept |
|---|---|
| Nothing is sent | There is no server, account or tracking. The AI models are served by the site itself. The page also tells the browser to block every other site |
| It is tested | A test sends all browser traffic through a recorder and fails if any request goes to another site or carries data ([`e2e/run.mjs`](e2e/run.mjs)) |
| Nothing is kept | The recording and the papers are gone when you close the page, unless you save the PDF |

GitHub hosts the page, so like any web host it can see that your browser loaded it. It never gets your recording or your words.

## How it works

```mermaid
flowchart LR
  A[Your voice] --> B[Speech model: words, times, how sure]
  B --> C[Plain rules: numbers, dates, names, corrections]
  B --> D[Small model: is this work, a problem, a task or money?]
  C --> E[Three papers, each detail linked to its words]
  D --> E
  E --> F[Plain code: sums and tax]
  F --> G[You check, fix and save a PDF]
```

After the first visit the site is kept on your device, so it also works without internet. The first visit downloads about 170 MB.

**Stack:** TypeScript, Vite, ONNX Runtime Web, pdf-lib, a web worker and a service worker. No framework, no API key and no paid service.

## Limits to know about

- **It makes mistakes in almost every note:** 102 of the 110 test notes had at least one. Check every paper, above all names, prices and the total.
- **English only**, with dates and money for the US, the UK and euros.
- **It does not understand meaning.** It looks for patterns, so unusual ways of saying things are missed.
- **The samples on the start page are easier than the test.** I used them while building.
- **Not tested:** real tradespeople's voices, a real phone, Safari and Firefox. I tested in Chromium on a computer and at phone size.

## Run it yourself

```bash
npm ci
npm run dev
```

| Command | What it does |
|---|---|
| `npm test` | Tests the rules, dates, sums and PDF |
| `npm run build && npm run test:browser` | Tests the finished site in Chromium, including the privacy proof |
| `npm run build && node bench/run.mjs tune && node bench/report.mjs tune` | Runs the tuning notes again |

## Credits

The code is under the [MIT license](LICENSE). The models and fonts keep their own licenses, which allow public and commercial use:

| What | From | License |
|---|---|---|
| Speech model | [Parakeet TDT_CTC 110M](https://huggingface.co/nvidia/parakeet-tdt_ctc-110m) by NVIDIA, made smaller by [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) | CC-BY-4.0 |
| Language model | [BGE-small-en-v1.5](https://huggingface.co/BAAI/bge-small-en-v1.5) by BAAI | MIT |
| Sample and test voices | [Kokoro 82M](https://huggingface.co/hexgrad/Kokoro-82M) by hexgrad, [KittenTTS nano 0.2](https://huggingface.co/KittenML/kitten-tts-nano-0.2) by KittenML | Apache-2.0 |
| Real voices, for choosing the speech model only, not included here | [EdAcc](https://huggingface.co/datasets/edinburghcstr/edacc), University of Edinburgh | CC-BY-SA 4.0 |
| Fonts | Bricolage Grotesque, Atkinson Hyperlegible Next | OFL |
| Word lists | [word-list](https://github.com/sindresorhus/word-list), [zxcvbn](https://github.com/dropbox/zxcvbn) | MIT |

The full texts are in [`public/licenses`](public/licenses). The voices are the ones built into the two voice engines; I copied nobody's voice. The music in the video is made by [code in this repo](video/music.py). Every person, business, job and price is invented.

## Contact

[Portfolio](https://jigar48.github.io/automatewithjigar) | [LinkedIn](https://www.linkedin.com/in/buildaiwith-jigar-prajapati/)
