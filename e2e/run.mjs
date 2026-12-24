// Tests the finished site in a real browser. All traffic of the whole browser goes through a recorder outside the page,
// so the privacy test sees every request, whoever makes it: page, worker, service worker or the browser itself.
import assert from "node:assert/strict";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import http from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PDFDocument } from "pdf-lib";
import { preview } from "vite";
import { launch } from "./browser.mjs";

const dist = new URL("../dist/", import.meta.url),
  site = await preview({ preview: { port: 4177, strictPort: true }, logLevel: "error" }),
  home = "http://localhost:4177/saydone/";
const files = new Set(
  readdirSync(dist, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => join(f.parentPath, f.name).slice(dist.pathname.length)),
);

const seen = [];
let online = true;
const recorder = http.createServer((req, res) => {
  const chunks = [];
  req.on("data", (c) => chunks.push(c));
  req.on("end", () => {
    seen.push({ method: req.method, url: req.url, body: Buffer.concat(chunks).length });
    if (!online || !req.url.startsWith(home)) return res.destroy();
    const headers = { ...req.headers, host: "localhost:4177" };
    http
      .get(req.url, { headers }, (r) => {
        res.writeHead(r.statusCode, r.headers);
        r.pipe(res);
      })
      .on("error", () => res.destroy());
  });
});
recorder.on("connect", (req, socket) => {
  seen.push({ method: "CONNECT", url: req.url, body: 0 });
  socket.destroy();
});
await new Promise((r) => recorder.listen(0, "127.0.0.1", r));
const proxy = `http://127.0.0.1:${recorder.address().port}`;

// The microphone test needs a WAV file for the browser's pretend microphone.
const maker = await launch(),
  mp = await maker.newPage();
const wav = await mp.evaluate(
  async (b64) => {
    const x = (
        await new OfflineAudioContext(1, 1, 48000).decodeAudioData(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer)
      ).getChannelData(0),
      pcm = Int16Array.from(x, (v) => Math.max(-1, Math.min(1, v)) * 32767),
      bytes = new Uint8Array(pcm.buffer);
    let s = "";
    for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return btoa(s);
  },
  readFileSync(new URL("samples/cleaner.mp3", dist)).toString("base64"),
);
await maker.close();
const pcm = Buffer.from(wav, "base64"),
  head = Buffer.alloc(44),
  micFile = join(tmpdir(), `saydone-mic-${process.pid}.wav`);
head.write("RIFF", 0);
head.writeUInt32LE(36 + pcm.length, 4);
head.write("WAVEfmt ", 8);
head.writeUInt32LE(16, 16);
head.writeUInt16LE(1, 20);
head.writeUInt16LE(1, 22);
head.writeUInt32LE(48000, 24);
head.writeUInt32LE(96000, 28);
head.writeUInt16LE(2, 32);
head.writeUInt16LE(16, 34);
head.write("data", 36);
head.writeUInt32LE(pcm.length, 40);
writeFileSync(micFile, Buffer.concat([head, pcm]));

const browser = await launch({
  proxy: { server: proxy, bypass: "<-loopback>" },
  args: [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
    `--use-file-for-fake-audio-capture=${micFile}%noloop`,
    "--autoplay-policy=no-user-gesture-required",
  ],
});
const errors = [];
let failed = 0;
const context = async (o = {}) => {
  const c = await browser.newContext({ acceptDownloads: true, viewport: { width: 1360, height: 900 }, ...o });
  c.on("weberror", (e) => errors.push(e.error().message));
  c.on("console", (m) => m.type() === "error" && !/net::|Failed to load/.test(m.text()) && errors.push(m.text()));
  return c;
};
const test = async (name, f) => {
  const t = Date.now();
  try {
    await f();
    console.log(`ok    ${name} (${((Date.now() - t) / 1000).toFixed(1)} s)`);
  } catch (e) {
    failed++;
    console.log(`FAIL  ${name}\n      ${e.message}`);
  }
};
const done = (p, timeout = 90000) => p.waitForFunction(() => !document.querySelector("#bar").hidden, null, { timeout });
const val = (p, id) => p.locator(`#${id}`).inputValue(),
  total = (p) => p.locator(".total output").innerText();
const isolated = (p) => p.waitForFunction(() => crossOriginIsolated, null, { timeout: 20000 });

const c = await context(),
  p = await c.newPage();
await test("the start page opens, with four samples", async () => {
  await p.goto(home);
  await isolated(p);
  assert.equal(await p.locator("#samples button").count(), 4);
  await p.locator("#samples button").first().waitFor();
});
await test("a sample fills in all three papers, and the sums are right", async () => {
  await p.locator("#samples button").first().click();
  await p.waitForFunction(() => document.querySelectorAll(".w").length > 5 && document.querySelector("#bar").hidden, null, {
    timeout: 90000,
  }); // Words come before the end.
  await done(p);
  assert.equal(await val(p, "report-customer"), "Mrs Hartley");
  assert.equal(await val(p, "report-place"), "22 Orchard Lane");
  assert.equal(await val(p, "report-hours"), "3");
  assert.equal(await val(p, "invoice-rate"), "45.00");
  assert.equal(await total(p), "£249.00");
  assert.equal(await val(p, "tasks-due-0"), "17 September 2026");
  assert.equal(await val(p, "report-date"), "");
  assert.equal(await p.locator("#report-date").getAttribute("placeholder"), "Not mentioned");
  assert.equal(await p.locator("#sheet-invoice h2").innerText(), "Draft invoice");
});
await test("tapping a value shows its words and plays that part, then stops", async () => {
  await p.locator("#play").click(); // Pause the sample.
  if (await p.locator("#play.on").count()) await p.locator("#play").click();
  await p
    .locator("#sheet-report .field", { has: p.locator("#report-hours") })
    .locator(".hear")
    .click();
  const quote = await p.locator("#quote").innerText();
  assert.match(quote, /two hours.*make that three/);
  assert.match((await p.locator(".w.lit").allInnerTexts()).join(" "), /two hours\? three|two hours. three|two hours three/);
  await p.waitForFunction(() => document.querySelector("#play.on"), null, { timeout: 5000 });
  await p.waitForFunction(() => !document.querySelector("#play.on"), null, { timeout: 15000 });
});
await test("typing fixes a value everywhere and the sums follow", async () => {
  await p.locator("#invoice-price-1").fill("10");
  await p.locator("#invoice-price-1").press("Tab");
  await p.waitForFunction(() => document.querySelector(".total output").textContent === "£251.40");
  await p.locator("#report-customer").fill("Mrs J Hartley");
  await p.locator("#report-customer").press("Enter");
  await p.waitForFunction(() => document.querySelector("#invoice-customer").value === "Mrs J Hartley");
  assert.equal(
    await p
      .locator("#sheet-report .field", { has: p.locator("#report-customer") })
      .locator(".typed")
      .count(),
    1,
  );
  await p.locator("#invoice-rate").fill("");
  await p.locator("#invoice-rate").press("Tab");
  await p.waitForFunction(
    () => document.querySelector("#invoice-rate").value === "" && /^£89\.40$/.test(document.querySelector(".total output").textContent),
  );
  await p.locator("#invoice-rate").fill("45");
  await p.locator("#invoice-rate").press("Tab");
  await p.waitForFunction(() => document.querySelector(".total output").textContent === "£251.40");
});
await test("unclear words ask for a check, and “It's right” settles it", async () => {
  const before = await p.locator("#sheet-report .ask").count();
  if (before) {
    await p.locator("#sheet-report .ask button").first().click();
    await p.waitForFunction((n) => document.querySelectorAll("#sheet-report .ask").length === n - 1, before);
  }
  await p.locator("#sheet-tasks .add").click();
  await p.waitForFunction(() => /^tasks-text/.test(document.activeElement.id));
  await p.keyboard.type("Order a spare valve");
  await p.keyboard.press("Tab");
  await p.waitForFunction(() => [...document.querySelectorAll("#sheet-tasks textarea")].some((t) => t.value === "Order a spare valve"));
});
await test("saving gives a real PDF with a page for each paper", async () => {
  const [file] = await Promise.all([p.waitForEvent("download"), p.locator("#save").click()]);
  assert.equal(file.suggestedFilename(), "job-papers-2026-09-10.pdf");
  assert.equal((await PDFDocument.load(readFileSync(await file.path()))).getPageCount(), 3);
});
await test("two jobs in one note become two sets of papers", async () => {
  await p.locator("#again").click();
  await p.locator("#samples button").nth(3).click();
  await done(p);
  assert.equal(await p.locator("#jobs button").count(), 2);
  await p.locator("#jobs button").nth(1).click();
  assert.equal(await val(p, "report-customer"), "Riverside Bakery");
  assert.equal(await val(p, "invoice-qty-0"), "4");
  assert.equal(await total(p), "$156.00");
});
await test("a file that is not sound, and a silent one, are handled kindly", async () => {
  await p.locator("#again").click();
  await p.locator("#file").setInputFiles({ name: "notes.mp3", mimeType: "audio/mpeg", buffer: Buffer.from("this is not sound") });
  await p.locator("#trouble", { hasText: "could not be opened" }).waitFor();
  const quiet = Buffer.concat([head, Buffer.alloc(96000 * 3)]);
  quiet.writeUInt32LE(96000 * 3, 40);
  quiet.writeUInt32LE(96036 * 3, 4);
  await p.locator("#file").setInputFiles({ name: "quiet.wav", mimeType: "audio/wav", buffer: quiet });
  await done(p);
  assert.match(await p.locator("#status").innerText(), /No words were heard|No job details/);
  assert.equal(await val(p, "report-customer"), "");
});
await test("the microphone works: words appear while recording", async () => {
  await p.locator("#again").click();
  await p.locator("#record").click();
  await p.waitForFunction(() => document.querySelectorAll(".w").length > 5 && !document.querySelector("#stop").hidden, null, {
    timeout: 30000,
  });
  await p.waitForTimeout(19000);
  await p.locator("#stop").click();
  await done(p);
  const said = await p.locator("#words").innerText();
  assert.match(said, /mirrors/i);
  assert.match(said, /soap before friday/i);
  // Two things done in one breath may share a line, so look at what is on the paper, not at how many lines it takes.
  const lines = (part) => p.locator(`#sheet-report textarea[id^="report-${part}-"]`).evaluateAll((l) => l.map((e) => e.value).join(" "));
  assert.match(await lines("work"), /vacuumed.*mirrors/i);
  assert.match(await lines("problems"), /towel rail.*loose/i);
});
await test("everything works with the keyboard alone", async () => {
  await p.locator("#again").focus();
  await p.keyboard.press("Enter");
  await p.waitForFunction(() => document.activeElement.id === "record");
  for (let i = 0; i < 4; i++) await p.keyboard.press("Tab"); // Choose a file, then the samples.
  assert.match(await p.evaluate(() => document.activeElement.textContent), /Carer/);
  await p.keyboard.press("Enter");
  await done(p);
  await p.locator("#report-customer").focus();
  await p.keyboard.press("Tab");
  assert.match(await p.evaluate(() => document.activeElement.className), /hear/);
  await p.keyboard.press("Enter");
  await p.locator("#quote", { hasText: "visit with Mr" }).waitFor();
});
await test("the browser blocks a request to another site", async () => {
  const before = seen.length;
  assert.equal(
    await p.evaluate(() =>
      fetch("https://example.com/").then(
        () => "sent",
        () => "blocked",
      ),
    ),
    "blocked",
  );
  assert.equal(seen.slice(before).filter((r) => r.url.includes("example.com")).length, 0);
});
await test("a phone: papers in tabs, big enough to touch, nothing wider than the screen", async () => {
  const phone = await context({ viewport: { width: 375, height: 700 }, hasTouch: true, isMobile: true }),
    q = await phone.newPage();
  await q.goto(home);
  await isolated(q);
  const wide = () => q.evaluate(() => document.documentElement.scrollWidth);
  assert.ok((await wide()) <= 375);
  await q.locator("#samples button").nth(1).tap();
  await done(q);
  for (const tab of ["report", "tasks", "invoice"]) {
    await q.locator(`#tab-${tab}`).tap();
    assert.ok(await q.locator(`#sheet-${tab}`).isVisible());
    assert.equal(await q.locator(".sheet:visible").count(), 1);
    assert.ok((await wide()) <= 375, `${tab} is too wide`);
    for (const b of await q.locator(".sheet:visible .hear:visible, #bar button:visible").all()) {
      const r = await b.boundingBox();
      assert.ok(r.height >= 36 && r.width >= 36, `${await b.innerText()} is ${r.width} by ${r.height}`);
    }
  }
  assert.equal(await val(q, "report-hours"), "");
  await phone.close();
});
await test("after the first visit it works with no internet", async () => {
  await p.waitForFunction(
    async (n) =>
      (
        await Promise.all(
          (await caches.keys()).filter((k) => k.startsWith("big-")).map(async (k) => (await (await caches.open(k)).keys()).length),
        )
      ).reduce((a, b) => a + b, 0) >= n,
    [...files].filter((f) => /^(models|engine)\//.test(f)).length,
    { timeout: 60000 },
  );
  online = false;
  await p.reload();
  await p.locator("#samples button").nth(2).click();
  await done(p);
  // This name is hard to hear. Right or wrong, the page must ask for a check unless it is right.
  if ((await val(p, "report-customer")) !== "Mr Abernethy") assert.equal(await p.locator("#report-customer-ask").count(), 1);
  assert.equal(await val(p, "report-hours"), "0.75");
});
await test("a field stays put when you click into it and type, also the first time", async () => {
  const f = p.locator("#report-customer"),
    top = () => f.evaluate((e) => e.getBoundingClientRect().top);
  assert.ok(await p.locator("#quote").isHidden());
  const before = await top();
  await f.click({ clickCount: 3 });
  assert.ok(Math.abs((await top()) - before) < 2, `it moved from ${before} to ${await top()}`);
  await p.keyboard.type("Mr A Bell");
  await p.keyboard.press("Enter");
  await p.waitForFunction(() => document.querySelector("#invoice-customer").value === "Mr A Bell");
  online = true;
});
await test("privacy: only this site's own files were fetched, and nothing was sent", async () => {
  assert.ok(seen.length > 20, "the recorder saw too little to prove anything");
  for (const r of seen) {
    assert.ok(r.url.startsWith(home), `request to another place: ${r.method} ${r.url}`);
    assert.equal(r.method, "GET", `${r.method} ${r.url}`);
    assert.equal(r.body, 0, `something was sent to ${r.url}`);
    const path = r.url.slice(home.length);
    assert.ok(path === "" || files.has(path), `not a file of this site: ${r.url}`);
  }
  console.log(`      ${seen.length} requests, all of them GET requests for this site's own files, all of them empty`);
});
await test("no errors in the console", async () =>
  assert.deepEqual(
    errors.filter((e) => !/example\.com|Content Security Policy/.test(e)),
    [],
  ));
await browser.close();
recorder.close();
await site.close();
console.log(failed ? `\n${failed} failed` : "\nAll browser tests passed");
process.exit(failed ? 1 : 0);
