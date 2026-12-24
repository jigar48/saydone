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

**It got 1,092 of 1,631 details right (67%)** in 110 voice notes it had never heard. It got 208 wrong, missed 331 and **invented 172**. This is the first and only run of this version on this set ([full report with every mistake](reports/final2.md)).

So treat it as a fast first draft. Names and totals need checking every time.

This is version 2. I ran the old version on the same notes, so the two can be compared:

| Same 110 notes | Version 1 | Version 2 |
|---|---|---|
| Details right | 903 (55%) | **1,092 (67%)** |
| Wrong | 169 | 208 |
| Missed | 559 | **331** |
| Invented | 242 | **172** |
| Wrong or invented details marked "please check" | 173 of 411 (42%) | **265 of 380 (70%)** |
| Invoice totals right | 29 of 98 (30%) | **42 of 98 (43%)** |

Version 2 gets more wrong because it fills in more: names that version 1 left blank are now often there, but misspelled.

| Detail | Said in the notes | Correct | Wrong | Missed | Invented |
|---|---|---|---|---|---|
| Customer | 107 | 26 (24%) | 73 | 8 | 2 |
| Place | 100 | 38 (38%) | 49 | 13 | 1 |
| Date | 98 | 82 (84%) | 3 | 13 | 1 |
| Hours | 97 | 73 (75%) | 16 | 8 | 2 |
| Work done | 238 | 177 (74%) | 0 | 61 | 32 |
| Problems found | 144 | 118 (82%) | 0 | 26 | 39 |
| Parts used | 79 | 53 (67%) | 0 | 26 | 29 |
| Part quantity | 71 | 44 (62%) | 3 | 24 | 0 |
| Part price | 70 | 34 (49%) | 13 | 23 | 19 |
| Task | 144 | 115 (80%) | 0 | 29 | 33 |
| Task: who | 138 | 67 (49%) | 29 | 42 | 1 |
| Task: by when | 120 | 84 (70%) | 9 | 27 | 2 |
| Price per hour | 49 | 38 (78%) | 5 | 6 | 1 |
| Fixed price | 45 | 29 (64%) | 5 | 11 | 7 |
| Other charges | 15 | 10 (67%) | 1 | 4 | 3 |
| Tax rate | 15 | 12 (80%) | 1 | 2 | 0 |
| Currency | 101 | 92 (91%) | 1 | 8 | 0 |
| **All fields** | 1631 | 1092 (67%) | 208 | 331 | 172 |
| Invoice total | 98 | 42 (43%) | 46 | 10 | 2 |

"Invented" means the paper shows something the note did not give for that field. It comes from words in the recording: often a sentence put under the wrong heading, a misheard part, or a number read as a price. The 11 notes with nothing useful in them stayed empty.

| | |
|---|---|
| Words heard right | 90.0% (word error rate 10.0%) |
| Time per note | 1.6 seconds in the middle, 2.4 at most, for notes of about 36 seconds, on a 4-core server processor |

<details><summary>Results by kind of note</summary>

| Kind of note | Notes | Word error rate | Correct | Wrong | Missed | Invented |
|---|---|---|---|---|---|---|
| Clear speech | 11 | 6.3% | 143 of 175 (82%) | 19 | 13 | 14 |
| Background noise | 11 | 16.9% | 105 of 173 (61%) | 31 | 37 | 27 |
| Accents | 11 | 10.1% | 127 of 172 (74%) | 19 | 26 | 18 |
| Fast talking | 11 | 16.8% | 113 of 189 (60%) | 22 | 54 | 17 |
| Pauses and “um” | 11 | 15.0% | 109 of 158 (69%) | 19 | 30 | 17 |
| Corrections | 11 | 9.4% | 96 of 170 (56%) | 34 | 40 | 18 |
| Details left out | 11 | 6.6% | 71 of 95 (75%) | 5 | 19 | 17 |
| Several jobs | 11 | 7.6% | 181 of 299 (61%) | 36 | 82 | 22 |
| Similar-sounding numbers | 11 | 6.5% | 147 of 200 (74%) | 23 | 30 | 22 |
| Nothing useful | 11 | 4.4% | 0 of 0 | 0 | 0 | 0 |

</details>

**What still goes wrong:**

- **Mishearing is the biggest limit.** Given the exact words instead of the sound, version 2 gets 84% right. So about 17 points are lost before the papers are filled in.
- **Names.** Only 26 of 107 customers were spelled right, and a name that sounds almost right counts as wrong. With the exact words it is 97 of 107. The app asks you to check nearly every wrong one (71 of 75, wrong or invented).
- **Noise and fast talking**, where about one word in six was misheard.
- **Longer corrections**, such as changing your mind a few sentences later.
- **One mistake spoils the total**, so fewer than half the invoice totals were right.

**How the test was made.** The notes are invented and read by computer-made voices, **which are easier to understand than real people**, so expect lower scores with real voices. Noise was added by code. Each of the ten kinds has 11 notes. The answers were saved in [this commit](https://github.com/jigar48/saydone/commit/302ba5b62f381cc1a4145c3c4c9f16672ffb31a5) before version 2 was built, and the app was frozen in [this one](https://github.com/jigar48/saydone/commit/d33c297c763b72a915cd8ed1143dda5a9a095c3f) before the run. The set shares no voice and no notes with the others. The rules for marking are in the [guide](bench/GUIDE.md).

**The first test.** Version 1 had its own sealed set and scored 60% ([report](reports/final.md)). I then used those notes for practice, so a score of version 2 on them would not be fair. On practice notes version 2 gets 72 to 78%, which is why the 67% on new notes is the number to trust.

### Choosing the models

Speech, on 120 short recordings of real people with different accents from [EdAcc](https://huggingface.co/datasets/edinburghcstr/edacc). This checks the words only, not the papers:

| Model | Words wrong | Work for one minute of speech, one thread |
|---|---|---|
| **Parakeet 110M (used here)** | **17.4%** | **2.3 s** |
| Whisper small | 19.9% | 31.4 s |
| Whisper base | 22.7% | 12.6 s |
| Moonshine base | 23.9% | 5.8 s |
| Moonshine tiny | 31.7% | 3.4 s |

For picking out the details, version 1 used hand-written rules. They scored 90% on the notes I wrote them with and 77% on new ones, given the exact words. Version 2 uses a small language model that I taught with 520 invented notes, written and marked with the help of an AI assistant ([marking guide](train/TAGS.md)). I also tried a small chat model (LFM2.5 350M): it got 86 of 359 details right on 20 notes and invented 85.

What I tried along the way: a list of 118,000 names to repair misheard ones made things worse, so I left it out. Teaching the model with misheard notes gave no clear gain by itself. Averaging that model with the first one helped a little, and that average is what the app uses.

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
  B --> C[Plain code: numbers, dates, corrections]
  B --> D[Small language model: which words are a name, a part, a price, a task?]
  C --> E[Three papers, each detail linked to its words]
  D --> E
  E --> F[Plain code: sums and tax]
  F --> G[You check, fix and save a PDF]
```

After the first visit the site is kept on your device, so it also works without internet. The first visit downloads about 170 MB.

**Stack:** TypeScript, Vite, ONNX Runtime Web, pdf-lib, a web worker and a service worker. No framework, no API key and no paid service.

## Limits to know about

- **It makes mistakes in almost every note:** 98 of the 110 test notes had at least one. Check every paper, above all names, prices and the total.
- **English only**, with dates and money for the US, the UK and euros.
- **It does not understand like a person.** It was taught on 520 invented notes, so unusual ways of saying things are missed.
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
| `npm run build && node bench/run.mjs more && node bench/report.mjs more` | Runs a set of practice notes |
| `node bench/read.mjs final2 --words` | Marks only the filling-in, with the exact words given |

## Credits

The code is under the [MIT license](LICENSE). The models and fonts keep their own licenses, which allow public and commercial use:

| What | From | License |
|---|---|---|
| Speech model | [Parakeet TDT_CTC 110M](https://huggingface.co/nvidia/parakeet-tdt_ctc-110m) by NVIDIA, made smaller by [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) | CC-BY-4.0 |
| Language model | [BGE-small-en-v1.5](https://huggingface.co/BAAI/bge-small-en-v1.5) by BAAI, taught further for Saydone | MIT |
| Sample and test voices | [Kokoro 82M](https://huggingface.co/hexgrad/Kokoro-82M) by hexgrad, [KittenTTS nano 0.2](https://huggingface.co/KittenML/kitten-tts-nano-0.2) by KittenML | Apache-2.0 |
| Real voices, for choosing the speech model only, not included here | [EdAcc](https://huggingface.co/datasets/edinburghcstr/edacc), University of Edinburgh | CC-BY-SA 4.0 |
| Fonts | Bricolage Grotesque, Atkinson Hyperlegible Next | OFL |
| Word lists | [word-list](https://github.com/sindresorhus/word-list), [zxcvbn](https://github.com/dropbox/zxcvbn) | MIT |

The full texts are in [`public/licenses`](public/licenses). The voices are the ones built into the two voice engines; I copied nobody's voice. The music in the video is made by [code in this repo](video/music.py). Every person, business, job and price is invented.

## Contact

[Portfolio](https://jigar48.github.io/automatewithjigar) | [LinkedIn](https://www.linkedin.com/in/buildaiwith-jigar-prajapati/)
