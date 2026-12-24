// The full test: plays every note's sound file through the published site's own AI worker, in a real browser, and saves what came out.
//   npm run build && node bench/run.mjs tune|final [--threads 1] [--part 1/2] [--out file.json]
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { preview } from "vite";
import { launch } from "../e2e/browser.mjs";
const set = process.argv[2],
  arg = (k) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : undefined),
  here = new URL("./", import.meta.url);
const [p, of] = (arg("--part") ?? "0/1").split("/").map(Number),
  out = arg("--out") ?? new URL(`../reports/${set}-heard.json`, import.meta.url);
if (set === "final" && !arg("--out") && existsSync(out)) throw new Error("The final set has been run already. It is meant to be run once.");
const notes = JSON.parse(readFileSync(new URL(`${set}/notes.json`, here))).filter((_, i) => i % of === p);
const site = await preview({ preview: { port: 4300 + p, strictPort: true }, logLevel: "error" }),
  base = `http://localhost:${4300 + p}/saydone/`;
const worker = readdirSync(new URL("../dist/assets/", import.meta.url)).find((f) => f.startsWith("worker-"));
const browser = await launch(),
  page = await (await browser.newContext()).newPage();
await page.goto(base);
await page.waitForFunction(() => self.crossOriginIsolated, null, { timeout: 60000 });
await page.waitForTimeout(500);
const load = await page.evaluate(
  async ([url, base, threads]) => {
    if (threads) Object.defineProperty(navigator, "hardwareConcurrency", { value: threads });
    const w = (self.ai = new Worker(url, { type: "module" })),
      from = performance.now();
    w.postMessage({ do: "load", base });
    await new Promise(
      (ok, no) => (w.onmessage = ({ data }) => (data.is === "ready" ? ok() : data.is === "trouble" && no(new Error(data.message)))),
    );
    return (performance.now() - from) / 1000;
  },
  [`${base}assets/${worker}`, base, Number(arg("--threads") ?? 0)],
);
const done = {};
for (const [i, n] of notes.entries()) {
  done[n.id] = await page.evaluate(
    async ([note, b64, recorded]) => {
      const raw = await (
        await fetch(`data:audio/ogg;base64,${b64}`).catch(() => new Response(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))))
      ).arrayBuffer();
      const sound = (await new OfflineAudioContext(1, 1, 16000).decodeAudioData(raw)).getChannelData(0),
        words = [],
        w = self.ai;
      const end = new Promise(
        (ok, no) =>
          (w.onmessage = ({ data }) => {
            if (data.is === "words") words.push(...data.words);
            else if (data.is === "jobs" && data.final) ok(data);
            else if (data.is === "trouble") no(new Error(data.message));
          }),
      );
      const from = performance.now();
      w.postMessage({ do: "start", note, recorded });
      for (let k = 0; k < sound.length; k += 80000) w.postMessage({ do: "sound", note, sound: sound.slice(k, k + 80000) });
      w.postMessage({ do: "end", note });
      const { jobs } = await end;
      return { seconds: (performance.now() - from) / 1000, length: sound.length / 16000, words, jobs };
    },
    [i + 1, readFileSync(new URL(`${set}/audio/${n.id}.ogg`, here)).toString("base64"), n.recorded],
  );
}
writeFileSync(
  out,
  JSON.stringify({
    set,
    machine: `${cpus().length} cores, ${cpus()[0].model}`,
    browser: browser.version(),
    threads: arg("--threads") ?? "as the app chooses",
    load,
    notes: done,
  }),
);
const all = Object.values(done);
console.log(
  `${all.length} notes, ${(all.reduce((s, n) => s + n.seconds, 0) / all.length).toFixed(1)} s a note, models ready in ${load.toFixed(1)} s`,
);
await browser.close();
await site.close();
process.exit(0);
