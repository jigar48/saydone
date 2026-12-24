import type { FromWorker, ToWorker } from "../worker.ts";
import type { Job, Said, Span, Word } from "../types.ts";
import { $, clock, h } from "./dom.ts";
import { local } from "./format.ts";
import { blank, NAMES, open as unsure, sheets, type Page, type Sheet } from "./sheets.ts";
import * as sound from "./sound.ts";
import { Wave } from "./wave.ts";

const RATE = 16000,
  LONGEST = 15 * 60;
interface Sample {
  file: string;
  who: string;
  about: string;
  seconds: number;
  recorded: string;
}

// ---- The AI, in its own thread ----
let worker: Worker | null = null,
  ready = false;
const send = (m: ToWorker, move: Transferable[] = []) => worker!.postMessage(m, move);
function ai() {
  if (worker) return;
  worker = new Worker(new URL("../worker.ts", import.meta.url), { type: "module" });
  worker.onmessage = ({ data }: MessageEvent<FromWorker>) => hearFrom(data);
  worker.onerror = () => failed("load", "The AI could not start in this browser.");
  send({ do: "load", base: new URL(import.meta.env.BASE_URL, location.href).href });
}

// ---- What is on the page now ----
let note = 0,
  words: Word[] = [],
  jobs: Job[] = [],
  which = 0,
  sheet: Sheet = "report",
  busy = false,
  recorder: sound.Recorder | null = null,
  got: Float32Array[] = [],
  length = 0,
  name = "note",
  ending = false;
const audio = new Audio(),
  wave = new Wave($<HTMLCanvasElement>("wave"), (t) => {
    audio.currentTime = t;
  });
let until: number | null = null;
const page: Page = { words, busy, business: "", show, changed: () => setTimeout(draw), save: (s) => void save([s]) };

function hearFrom(m: FromWorker) {
  if (m.is === "loading") {
    $("load").hidden = !busy;
    ($("load").querySelector("i") as HTMLElement).style.width = `${(100 * m.done) / m.all}%`;
    $("load").querySelector("p")!.textContent =
      `Getting the AI ready: ${Math.round(m.done / 1e6)} of ${Math.round(m.all / 1e6)} MB. This is needed only once.`;
  } else if (m.is === "ready") {
    ready = true;
    $("load").hidden = true;
    navigator.serviceWorker?.controller?.postMessage("keep");
    if (busy && !recorder) status("Writing down the words…");
  } else if (m.is === "trouble") {
    if (m.where === "load" || m.note === note) failed(m.where, m.message);
  } else if (m.note !== note) return;
  else if (m.is === "words") {
    m.words.forEach((w) => addWord(w));
    wave.read = m.upTo;
  } else {
    jobs = m.jobs;
    if (m.final) finished(m.seconds);
    else draw();
  }
}
function failed(where: "load" | "note", message: string) {
  console.error(message);
  if (where === "load") {
    worker?.terminate();
    worker = null;
    ready = false;
  }
  void stopMic();
  trouble(
    where === "load"
      ? "The AI could not load. Check your internet and try again."
      : "Something went wrong with this note. Please try again.",
  );
  if (where === "load" || !words.length) home();
  else finished(0);
}
const status = (s: string) => {
  $("status").textContent = s;
};
function trouble(s: string) {
  $("trouble").textContent = s;
  $("trouble").hidden = !s;
}

// ---- Starting ----
function begin(recorded: string, called: string) {
  ai();
  trouble("");
  note++;
  words = page.words = [];
  jobs = [];
  got = [];
  which = length = 0;
  sheet = "report";
  name = called;
  busy = page.busy = true;
  ending = false;
  audio.pause();
  if (audio.src) URL.revokeObjectURL(audio.src);
  audio.removeAttribute("src");
  $("words").replaceChildren();
  $("quote").hidden = $("bar").hidden = $("tools").hidden = true;
  $<HTMLButtonElement>("play").disabled = true;
  $<HTMLInputElement>("day").value = recorded;
  $("start").hidden = true;
  $("work").hidden = false;
  $("load").hidden = ready;
  document.body.classList.add("working");
  wave.clear();
  send({ do: "start", note, recorded });
  draw();
  scrollTo(0, 0);
  $("work-title").focus({ preventScroll: true });
}
function home() {
  note++;
  busy = page.busy = false;
  audio.pause();
  $("work").hidden = $("bar").hidden = $("tools").hidden = true;
  $("start").hidden = false;
  document.body.classList.remove("working");
}
async function record() {
  if (!navigator.mediaDevices?.getUserMedia) return trouble("This browser cannot record here. You can choose an audio file instead.");
  begin(local(), "note");
  const mine = note;
  status("Listening. Talk as you normally would, then press Finish.");
  try {
    const r = await sound.record(
      (x) => {
        if (mine !== note) return;
        got.push(x);
        length += x.length / RATE;
        wave.add(x);
        $("time").textContent = clock(length);
        send({ do: "sound", note, sound: x.slice() });
        if (length > LONGEST) void finishMic();
      },
      () => void finishMic(),
    );
    if (mine !== note) return void r.stop();
    recorder = r;
    $("stop").hidden = false;
    $("stop").focus();
  } catch (e) {
    home();
    const no = e instanceof DOMException && e.name === "NotAllowedError";
    trouble(
      no
        ? "The microphone is blocked. Allow it for this site, or choose an audio file instead."
        : "No microphone was found. You can choose an audio file instead.",
    );
  }
}
async function stopMic() {
  const r = recorder;
  recorder = null;
  $("stop").hidden = true;
  await r?.stop();
}
async function finishMic() {
  if (ending || !recorder) return;
  ending = true;
  await stopMic();
  if (length < 0.5) {
    home();
    return trouble("That was too short. Press Record and talk for a little while.");
  }
  playable(sound.join(got));
  status("Writing down the last words…");
  send({ do: "end", note });
}
async function take(file: Blob, recorded: string, called: string, play = false) {
  begin(recorded, called);
  const mine = note;
  status(ready ? "Writing down the words…" : "");
  let all: Float32Array;
  try {
    all = await sound.open(file);
  } catch {
    home();
    return trouble("This file could not be opened as sound. Try MP3, M4A, WAV, OGG or WebM.");
  }
  if (mine !== note) return;
  if (all.length / RATE > LONGEST) {
    home();
    return trouble("This recording is longer than 15 minutes. Please choose a shorter one.");
  }
  wave.add(all);
  playable(all);
  if (play) void audio.play().catch(() => {});
  // In pieces, so the first words appear soon.
  for (let i = 0; i < all.length; i += RATE * 5) send({ do: "sound", note, sound: all.slice(i, i + RATE * 5) });
  send({ do: "end", note });
}
function playable(all: Float32Array) {
  length = all.length / RATE;
  audio.src = URL.createObjectURL(sound.wav(all));
  wave.length = length;
  $("time").textContent = clock(length);
  $<HTMLButtonElement>("play").disabled = false;
}
function finished(seconds: number) {
  busy = page.busy = false;
  $("load").hidden = true;
  const empty = !jobs.length;
  if (empty) jobs = [blank()];
  if (length) wave.read = length;
  $("tools").hidden = $("bar").hidden = false;
  status(
    empty
      ? words.length
        ? "No job details were found in this note. You can fill the papers in by typing."
        : "No words were heard. Try again closer to the microphone, or fill the papers in by typing."
      : `Done in ${Math.max(1, Math.round(seconds))} seconds on this device. Please check the papers before you use them.`,
  );
  draw();
}

// ---- The words ----
const spots: HTMLElement[] = [];
function addWord(w: Word) {
  const i = words.push(w) - 1,
    e = h(
      "span",
      {
        class: "w",
        onclick: () => {
          until = null;
          audio.currentTime = Math.max(0, words[i]!.s - 0.1);
          void audio.play();
        },
      },
      w.t,
    );
  if (!i) spots.length = 0;
  spots.push(e);
  $("words").append(e, " ");
  if (!audio.src || audio.paused) $("words").scrollTop = $("words").scrollHeight;
}
/** The words a value came from, with the words between and a few around them. */
function around(said: Span[]): Span {
  const last = words.length - 1,
    a = said[0]!,
    near = said.filter((s) => s[0] - a[1] < 30 && a[0] - s[1] < 30);
  return [Math.max(0, Math.min(...near.map((s) => s[0])) - 2), Math.min(last, Math.max(...near.map((s) => s[1])) + 2)];
}
function show(s: Said<unknown>, play: boolean) {
  if (!s.said.length || busy) return;
  const at = document.activeElement,
    top = at?.getBoundingClientRect().top;
  spots.forEach((e, i) =>
    e.classList.toggle(
      "lit",
      s.said.some(([a, b]) => a <= i && i <= b),
    ),
  );
  const [a, b] = around(s.said);
  // Someone who taps to type must not have the field jump away, so the page moves only when they asked to hear the words.
  if (play) spots[s.said[0]![0]]?.scrollIntoView({ block: "nearest" });
  const box = $("words"),
    first = spots[s.said[0]![0]]!;
  box.scrollTop = first.offsetTop - box.offsetTop - box.clientHeight / 3;
  $("quote").replaceChildren(
    "You said: “",
    ...words
      .slice(a, b + 1)
      .flatMap((w, k) => [s.said.some(([x, y]) => x <= a + k && a + k <= y) ? h("b", {}, w.t) : w.t, k < b - a ? " " : ""]),
    "”",
  );
  $("quote").hidden = false;
  if (!play) {
    // The line above can grow or shrink. The field being typed in must not move under the finger.
    if (at && top !== undefined) scrollBy({ top: at.getBoundingClientRect().top - top, behavior: "instant" });
    return;
  }
  audio.currentTime = Math.max(0, words[a]!.s - 0.15);
  until = words[b]!.e + 0.25;
  void audio.play();
}

// ---- Playing ----
$("play").onclick = () => {
  until = null;
  if (!audio.paused) audio.pause();
  else void audio.play();
};
const playState = () => {
  $("play").classList.toggle("on", !audio.paused);
  $("play").setAttribute("aria-label", audio.paused ? "Play" : "Pause");
};
audio.onplay = audio.onpause = audio.onended = playState;
let lit = -1;
(function tick() {
  requestAnimationFrame(tick);
  if ($("work").hidden) return;
  const t = audio.currentTime;
  wave.draw(audio.src ? t : null);
  if (!audio.src) return;
  if (until !== null && t >= until) {
    until = null;
    audio.pause();
  }
  if (audio.paused && lit < 0) return;
  $("time").textContent = `${clock(t)} / ${clock(length)}`;
  const now = audio.paused ? -1 : words.findIndex((w, i) => w.s <= t && t < (words[i + 1]?.s ?? w.e + 0.3));
  if (now !== lit) {
    spots[lit]?.classList.remove("now");
    const e = spots[now],
      box = $("words");
    e?.classList.add("now");
    if (e && until === null) box.scrollTop = e.offsetTop - box.offsetTop - box.clientHeight / 3;
    lit = now;
  }
})();

// ---- The papers ----
const phone = matchMedia("(max-width: 899px)");
phone.onchange = () => draw();
function draw() {
  const active = document.activeElement,
    at = active instanceof HTMLElement ? active.id : "",
    caret = active instanceof HTMLInputElement && active.type === "text" ? active.selectionStart : null;
  const job = jobs[which] ?? blank(),
    all = sheets(job, page);
  $("sheets").replaceChildren(
    ...(Object.keys(NAMES) as Sheet[]).map((k) => {
      all[k].classList.toggle("away", phone.matches && k !== sheet);
      return all[k];
    }),
  );
  $("sheets").classList.toggle("filling", busy);
  $("tabs").hidden = !phone.matches;
  $("tabs").replaceChildren(
    ...(Object.keys(NAMES) as Sheet[]).map((k) =>
      h(
        "button",
        {
          type: "button",
          id: `tab-${k}`,
          "aria-pressed": String(k === sheet),
          onclick: () => {
            sheet = k;
            draw();
          },
        },
        NAMES[k],
      ),
    ),
  );
  $("jobs").replaceChildren(
    ...(jobs.length > 1
      ? jobs.map((j, i) =>
          h(
            "button",
            {
              type: "button",
              id: `job-${i}`,
              "aria-pressed": String(i === which),
              onclick: () => {
                which = i;
                draw();
              },
            },
            `${i + 1}. ${j.customer?.value ?? j.place?.value ?? "Job"}`,
          ),
        )
      : []),
  );
  const n = jobs.reduce((s, j) => s + unsure(j).length, 0);
  $("next-check").textContent = n ? `${n} to check` : "";
  $("next-check").hidden = !n;
  if (at) {
    const again = document.getElementById(at);
    if (again && again !== document.activeElement) {
      again.focus({ preventScroll: true });
      if (caret !== null && again instanceof HTMLInputElement) again.setSelectionRange(caret, caret);
    }
  }
}
$("next-check").onclick = () => {
  const i = [which, ...jobs.keys()].find((k) => unsure(jobs[k]!).length);
  if (i === undefined) return;
  which = i;
  draw();
  const here = [...document.querySelectorAll<HTMLElement>(".sheet .asks")],
    past = here.findIndex((e) => e.contains(document.activeElement)),
    next = here[(past + 1) % here.length];
  if (!next) return;
  sheet = next.closest(".sheet")!.id.replace("sheet-", "") as Sheet;
  const id = next.querySelector<HTMLElement>("input, textarea")!.id;
  draw();
  const field = document.getElementById(id)!;
  field.focus({ preventScroll: true });
  field.scrollIntoView({ block: "center", behavior: "smooth" });
};
async function save(which: Sheet[]) {
  // Lines that were added but never filled in do not belong on paper.
  for (const j of jobs) {
    j.work = j.work.filter((x) => x.text.value);
    j.problems = j.problems.filter((x) => x.text.value);
    j.tasks = j.tasks.filter((x) => x.text.value);
    j.parts = j.parts.filter((x) => x.name.value || x.price);
    j.fees = j.fees.filter((x) => x.name.value || x.price);
  }
  draw();
  const { pdf } = await import("./pdf.ts"),
    file = new Blob([await pdf(jobs, which, page.business)], { type: "application/pdf" }),
    url = URL.createObjectURL(file);
  const day = $<HTMLInputElement>("day").value;
  h("a", {
    href: url,
    download: `${which.length === 1 ? NAMES[which[0]!].toLowerCase().replace(" ", "-") : "job-papers"}-${day || name}.pdf`,
  }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  status("Saved to your downloads.");
}
$("save").onclick = () => void save(Object.keys(NAMES) as Sheet[]);
$("again").onclick = () => {
  home();
  $("record").focus();
};
$("day").onchange = () => {
  const recorded = $<HTMLInputElement>("day").value,
    typed = jobs.some((j) => JSON.stringify(j).includes('"typed":true'));
  if (!recorded || !words.length) return;
  if (typed && !confirm("Changing the day fills in the papers again. What you typed will be lost. Continue?")) return;
  which = 0;
  send({ do: "date", note, recorded });
};

// ---- Ways in ----
$("record").onclick = () => void record();
$("stop").onclick = () => void finishMic();
const picker = $<HTMLInputElement>("file"),
  pick = (f: File | undefined | null) => {
    if (f) void take(f, local(new Date(Math.min(f.lastModified || Date.now(), Date.now()))), f.name.replace(/\.\w+$/, ""));
  };
$("choose").onclick = () => picker.click();
picker.onchange = () => {
  pick(picker.files?.[0]);
  picker.value = "";
};
addEventListener("dragover", (e) => {
  e.preventDefault();
  document.body.classList.add("drop");
});
addEventListener("dragleave", (e) => {
  if (!e.relatedTarget) document.body.classList.remove("drop");
});
addEventListener("drop", (e) => {
  e.preventDefault();
  document.body.classList.remove("drop");
  if (!recorder) pick(e.dataTransfer?.files[0]);
});
addEventListener("beforeunload", (e) => {
  if (!$("work").hidden && jobs.some((j) => JSON.stringify(j).includes('"typed":true'))) e.preventDefault();
});

async function samples() {
  const list = (await (await fetch(`${import.meta.env.BASE_URL}samples/samples.json`)).json()) as Sample[];
  $("samples").replaceChildren(
    ...list.map((s) =>
      h(
        "li",
        {},
        h(
          "button",
          {
            type: "button",
            onclick: async () =>
              take(
                await (await fetch(`${import.meta.env.BASE_URL}samples/${s.file}`)).blob(),
                s.recorded,
                s.file.replace(/\.\w+$/, ""),
                true,
              ),
          },
          h("b", {}, s.who),
          h("span", {}, s.about),
          h("i", {}, clock(s.seconds)),
        ),
      ),
    ),
  );
}
void samples();

// The service worker keeps the site on this device. The first visit needs one reload before the AI may use several processor cores.
if (!import.meta.env.DEV && "serviceWorker" in navigator) {
  const sw = navigator.serviceWorker;
  void sw
    .register(`${import.meta.env.BASE_URL}sw.js`)
    .then(async () => {
      await sw.ready;
      if (crossOriginIsolated || sessionStorage.getItem("reloaded")) return;
      if (!sw.controller) await new Promise((r) => sw.addEventListener("controllerchange", r, { once: true }));
      if (!$("start").hidden && !worker) {
        sessionStorage.setItem("reloaded", "1");
        location.reload();
      }
    })
    .catch(() => {});
}
