// Records the product video from the real app.   npm run build && node video/make.mjs
// Needs ffmpeg. Writes docs/saydone-demo.mp4, docs/thumbnail.png, docs/demo.gif and public/share.png.
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer, request } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { preview } from "vite";
import { launch } from "../e2e/browser.mjs";

const root = new URL("..", import.meta.url).pathname,
  here = join(root, "video"),
  work = mkdtempSync(join(tmpdir(), "saydone-video-"));
const K = 4 / 3,
  FPS = 30,
  INTRO = 6,
  OUTRO = 9,
  X = 0.5,
  PORT = 4290,
  home = `http://localhost:${PORT}/saydone/`;
const run = (args) =>
  new Promise((ok, bad) =>
    spawn("ffmpeg", ["-v", "error", "-y", ...args], { stdio: "inherit" }).on("exit", (c) =>
      c === 0 ? ok() : bad(new Error("ffmpeg failed")),
    ),
  );
const X264 = ["-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", "-r", String(FPS)];
const r = JSON.parse(readFileSync(join(root, "reports/final2.json"), "utf8")),
  n = (x) => x.toLocaleString("en-US");
const WORDS = {
  big: `${Math.round((100 * r.correct) / r.details)}% right`,
  line: `${n(r.correct)} of ${n(r.details)} details, in ${r.notes} new test notes, run once`,
  small: `${r.wrong} wrong, ${r.missed} missed, ${r.invented} invented. Computer-made voices, which are easier than real ones. A first draft to check, not finished paperwork.`,
  by: "Built by Jigar Prajapati",
  link: "jigar48.github.io/automatewithjigar",
};

/* Everything the browser sends passes through this proxy and is written down. */
const site = await preview({ preview: { port: PORT, strictPort: true }, logLevel: "error" }),
  log = [];
let online = true;
const proxy = createServer((req, res) => {
  if (!online) return req.socket.destroy();
  const e = { method: req.method, url: req.url, body: 0 };
  log.push(e);
  const out = request(req.url, { method: req.method, headers: req.headers }, (a) => {
    res.writeHead(a.statusCode, a.headers);
    a.pipe(res);
  });
  out.on("error", () => res.destroy());
  req.on("data", (d) => (e.body += d.length));
  req.pipe(out);
});
for (const kind of ["connect", "upgrade"])
  proxy.on(kind, (req, socket) => {
    log.push({ method: kind.toUpperCase(), url: req.url, body: 0 });
    socket.destroy();
  });
await new Promise((ok) => proxy.listen(PORT + 1, ok));
const browser = await launch({
  args: [`--force-device-scale-factor=${K}`, "--autoplay-policy=no-user-gesture-required"],
  proxy: { server: `http://localhost:${PORT + 1}`, bypass: "<-loopback>" },
});
try {
  mkdirSync(join(root, "docs"), { recursive: true });
  const app = process.argv.includes("--cards") ? null : await recordApp();
  await Promise.all([card("intro", INTRO), card("outro", OUTRO), thumbnail()]);
  if (app) await assemble(app);
} finally {
  await browser.close();
  rmSync(work, { recursive: true, force: true });
}
process.exit(0);

async function cards(width, height, deviceScaleFactor) {
  const p = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor })).newPage();
  await p.goto(pathToFileURL(join(here, "cards.html")).href);
  await p.evaluate(() => Promise.all(["700 20px B", "500 20px A"].map((f) => document.fonts.load(f))));
  await p.evaluate((w) => window.words(w), WORDS);
  return p;
}
async function thumbnail() {
  const p = await cards(1920, 1080, 1);
  await p.evaluate(() => window.seek("thumb", 0));
  await p.screenshot({ path: join(root, "docs/thumbnail.png") });
  await run(["-i", join(root, "docs/thumbnail.png"), "-vf", "scale=1200:-2:flags=lanczos,crop=1200:630", join(root, "public/share.png")]);
}
async function card(kind, seconds) {
  const p = await cards(1920, 1080, 1),
    dir = join(work, kind);
  mkdirSync(dir);
  for (let i = 0; i < seconds * FPS; i++) {
    await p.evaluate(([k, t]) => window.seek(k, t), [kind, i / FPS]);
    await p.screenshot({ path: join(dir, `${String(i).padStart(4, "0")}.jpg`), type: "jpeg", quality: 95 });
  }
  await run(["-framerate", String(FPS), "-i", join(dir, "%04d.jpg"), ...X264, `${dir}.mp4`]);
}

async function recordApp() {
  const strip = await cards(1440, 90, K),
    ctx = await browser.newContext({ viewport: { width: 1440, height: 720 }, deviceScaleFactor: K, acceptDownloads: true }),
    heard = [];
  await ctx.exposeFunction("heard", (e) => void heard.push(e));
  await ctx.addInitScript(() => {
    // Notes when the app itself plays sound, so the same part of the recording can be laid under the picture.
    const play = HTMLMediaElement.prototype.play,
      known = new WeakSet();
    HTMLMediaElement.prototype.play = function () {
      if (!known.has(this)) {
        known.add(this);
        for (const type of ["playing", "pause"])
          this.addEventListener(type, () => window.heard({ type, now: Date.now() / 1000, at: this.currentTime }));
      }
      return play.call(this);
    };
    addEventListener("DOMContentLoaded", () => {
      const c = document.createElement("div");
      c.innerHTML =
        '<svg width="30" height="30" viewBox="0 0 24 24"><path d="M4 2l15 11-7 1 4 7-3 1.500-4-7-5 5z" fill="#171a33" stroke="#fff" stroke-width="1.500"/></svg>';
      Object.assign(c.style, { position: "fixed", left: "900px", top: "430px", pointerEvents: "none", zIndex: 99 });
      document.body.append(c);
      addEventListener(
        "mousemove",
        (e) => {
          c.style.left = `${e.clientX - 4}px`;
          c.style.top = `${e.clientY - 2}px`;
        },
        true,
      );
    });
  });
  const p = await ctx.newPage(),
    sleep = (ms) => p.waitForTimeout(ms),
    now = () => Date.now() / 1000;
  p.setDefaultTimeout(60_000);
  await p.goto(home);
  await p.waitForFunction(() => crossOriginIsolated);
  await p.waitForLoadState("networkidle");
  await sleep(2500);

  // The first visit downloads the AI. Do that before the recording starts, with another sample; the caption says so.
  await p.locator("#samples button").nth(3).click();
  await p.waitForFunction(() => !document.querySelector("#bar").hidden);
  await p.locator("#again").click();
  await sleep(800);

  const frames = [],
    caps = [],
    marks = {},
    cdp = await ctx.newCDPSession(p);
  cdp.on("Page.screencastFrame", (f) => {
    const name = `f${String(frames.length).padStart(5, "0")}.jpg`;
    writeFileSync(join(work, name), Buffer.from(f.data, "base64"));
    frames.push([f.metadata.timestamp, name]);
    cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
  });
  let x = 900,
    y = 430;
  const say = async (text) => {
    const name = `c${String(caps.length).padStart(2, "0")}.png`;
    await strip.evaluate((t) => window.caption(t), text);
    await strip.screenshot({ path: join(work, name) });
    caps.push([now(), name]);
  };
  const scroll = async (loc, top) => {
    await loc.evaluate((e, top) => scrollTo({ top: scrollY + e.getBoundingClientRect().top - top, behavior: "smooth" }), top);
    await sleep(700);
  };
  const glide = async (tx, ty, steps = 26) => {
    const [fx, fy] = [x, y];
    for (let i = 1; i <= steps; i++) {
      const t = i / steps,
        e = t * t * (3 - 2 * t);
      await p.mouse.move(fx + (tx - fx) * e, fy + (ty - fy) * e);
      await sleep(14);
    }
    [x, y] = [tx, ty];
  };
  const go = async (loc) => {
    const b = await loc.boundingBox();
    await glide(b.x + Math.min(b.width / 2, 120), b.y + b.height / 2);
  };
  const click = async (loc) => {
    await go(loc);
    await sleep(180);
    await p.mouse.down();
    await p.mouse.up();
  };
  const done = () => p.waitForFunction(() => !document.querySelector("#bar").hidden);
  const field = (id) => p.locator("#sheet-report .field", { has: p.locator(id) }).first();
  const must = async (id, value) => {
    const v = await p.locator(id).inputValue();
    if (v !== value) throw new Error(`${id} is “${v}”, not “${value}”, so a caption would be untrue.`);
  };

  await say("A plumber talks for 40 seconds after a job");
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 95, maxWidth: 1920, maxHeight: 960 });
  await p.mouse.move(x, y);
  await sleep(1300);
  await click(p.locator("#samples button").first());
  marks.start = now();
  await say("AI on this device writes down the words. Real speed, AI already loaded");
  await done();
  await must("#report-hours", "3");
  await must("#invoice-rate", "45.00");
  await say("Three papers fill in: a job report, a task list and a draft invoice");
  await sleep(5200);
  await scroll(p.locator("#sheets"), 20);
  await sleep(3600);
  marks.filled = now();
  await scroll(p.locator("#strip"), 12);
  await say("Listen: “two hours. No, make that three”");
  await p.waitForFunction(() => /^0:2[2-9]/.test(document.querySelector("#time").textContent));
  await click(p.locator("#play"));
  await say("Where did 3 hours come from? Tap it to see the words and hear them");
  await scroll(p.locator("#sheets"), 210);
  await click(field("#report-hours").locator(".hear"));
  await p.waitForFunction(() => document.querySelector("#play.on"));
  await p.waitForFunction(() => !document.querySelector("#play.on"));
  await sleep(700);
  await say("Plain code does the sums, using the corrected 3 hours");
  await scroll(p.locator("#sheet-invoice .total"), 560);
  await go(p.locator("#sheet-invoice .total"));
  await sleep(2600);
  const [file] = await Promise.all([p.waitForEvent("download"), click(p.locator("#save"))]);
  await file.saveAs(join(work, "papers.pdf"));
  await say("Saved as a PDF. Now, what left this computer?");
  await sleep(1700);

  const paths = log.map((e) => ({ ...e, path: e.url.replace(`http://localhost:${PORT}`, "") }));
  const data = {
    total: log.length,
    outside: log.filter((e) => !e.url.startsWith(home)).length,
    posts: log.filter((e) => e.method !== "GET").length,
    body: log.reduce((s, e) => s + e.body, 0),
  };
  if (data.outside || data.posts || data.body) throw new Error(`Something was sent: ${JSON.stringify(data)}`);
  data.rows = paths
    .filter(
      (e, i, a) =>
        /(saydone\/|\.js|\.0|model\.bin|vocab\.txt|plumber\.mp3|\.wasm)$/.test(e.path) && a.findIndex((o) => o.path === e.path) === i,
    )
    .slice(-9);
  const cover = await cards(1440, 720, K);
  await cover.evaluate((d) => window.net(d), data);
  const png = await cover.screenshot({ path: join(work, "net.png") });
  await p.evaluate(async (b64) => {
    const i = new Image();
    i.src = `data:image/png;base64,${b64}`;
    i.id = "video-net";
    i.style.cssText = "position:fixed;inset:0;width:1440px;height:720px;max-width:none;z-index:98";
    await i.decode();
    document.body.append(i);
  }, png.toString("base64"));
  marks.net = now();
  await say(`${data.total} requests, all to load the app itself. No other site, nothing uploaded`);
  await sleep(4600);
  await p.evaluate(() => {
    document.querySelector("#video-net").remove();
    scrollTo(0, 0);
  });

  online = false;
  await ctx.setOffline(true);
  await say("Internet switched off. A second note, from a carer, still works");
  await click(p.locator("#again"));
  await sleep(500);
  await click(p.locator("#samples button").nth(2));
  await done();
  await sleep(1500);
  const name = p.locator("#report-customer"),
    got = await name.inputValue();
  if (got === "Mr Abernethy" || !(await p.locator("#report-customer-ask").count()))
    throw new Error(`The name came out as “${got}”, so the caption would be untrue.`);
  await say(`It misheard a name, “${got}”, and asks for a check`);
  await scroll(p.locator("#sheets"), 240);
  await go(name);
  await sleep(1700);
  await say("So fix it by typing. The invoice changes too");
  await name.click({ clickCount: 3 });
  await p.keyboard.type("Mr Abernethy", { delay: 95 });
  await p.keyboard.press("Enter");
  await p.waitForFunction(() => document.querySelector("#invoice-customer").value === "Mr Abernethy");
  await sleep(2400);
  await cdp.send("Page.stopScreencast");

  const end = now(),
    t0 = frames[0][0];
  const list = (a) =>
    `${a.map(([t, f], i) => `file '${f}'\nduration ${Math.max(0.001, (a[i + 1]?.[0] ?? end) - Math.max(t, t0)).toFixed(4)}`).join("\n")}\nfile '${a.at(-1)[1]}'\n`;
  writeFileSync(join(work, "frames.txt"), list(frames));
  writeFileSync(join(work, "caps.txt"), list(caps));
  await run([
    "-f",
    "concat",
    "-i",
    join(work, "frames.txt"),
    "-f",
    "concat",
    "-i",
    join(work, "caps.txt"),
    "-filter_complex",
    `[0:v]fps=${FPS},scale=1920:960,setsar=1[a];[1:v]fps=${FPS},scale=1920:120,setsar=1[b];[a][b]vstack`,
    "-t",
    String(end - t0),
    ...X264,
    join(work, "app.mp4"),
  ]);
  await run([
    "-ss",
    String(marks.start - t0 - 0.8),
    "-t",
    String(marks.filled - marks.start + 0.8),
    "-i",
    join(work, "app.mp4"),
    "-vf",
    "setpts=PTS/1.5,fps=8,scale=900:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=none",
    join(root, "docs/demo.gif"),
  ]);
  // The parts of the recordings the app played, and when.
  const spoken = [];
  for (const [i, e] of heard.entries())
    if (e.type === "playing" && e.now > t0)
      spoken.push({
        file: e.now < marks.net ? "plumber" : "carer",
        at: e.at,
        from: e.now - t0,
        long: Math.min(end, heard.slice(i + 1).find((o) => o.type === "pause")?.now ?? end) - e.now,
      });
  console.log(data.total, "requests", spoken);
  return { seconds: end - t0, spoken };
}

async function assemble({ seconds, spoken }) {
  const a = INTRO - X,
    b = a + seconds - X,
    all = b + OUTRO;
  if (all < 60 || all > 90) throw new Error(`The video is ${all.toFixed(0)} seconds long, outside 60 to 90.`);
  const voices = spoken.map(
    (s, i) =>
      `[${i + 4}:a]atrim=${s.at.toFixed(3)}:${(s.at + s.long).toFixed(3)},asetpts=PTS-STARTPTS,aresample=44100,aformat=channel_layouts=stereo,afade=t=in:d=0.02,afade=t=out:st=${Math.max(0, s.long - 0.12).toFixed(3)}:d=0.12,adelay=${Math.round((a + s.from) * 1000)}:all=1[s${i}]`,
  );
  await run([
    "-i",
    join(work, "intro.mp4"),
    "-i",
    join(work, "app.mp4"),
    "-i",
    join(work, "outro.mp4"),
    "-i",
    join(here, "assets/music.m4a"),
    ...spoken.flatMap((s) => ["-i", join(root, `public/samples/${s.file}.mp3`)]),
    "-filter_complex",
    [
      `[0:v]settb=AVTB[i];[1:v]settb=AVTB[m];[2:v]settb=AVTB[o];[i][m]xfade=duration=${X}:offset=${a}[v];[v][o]xfade=duration=${X}:offset=${b},fade=t=out:st=${all - 0.6}:d=0.6,format=yuv420p[vo]`,
      ...voices,
      `${spoken.map((_, i) => `[s${i}]`).join("")}amix=inputs=${spoken.length}:normalize=0,volume=1.5,apad=whole_dur=${all},asplit[v1][v2]`,
      `[3:a]afade=t=in:d=0.4,afade=t=out:st=${all - 3.5}:d=3.5[mu];[mu][v1]sidechaincompress=threshold=0.015:ratio=12:attack=40:release=700[low];[low][v2]amix=inputs=2:normalize=0,alimiter=limit=0.89[ao]`,
    ].join(";"),
    "-map",
    "[vo]",
    "-map",
    "[ao]",
    "-t",
    String(all),
    ...X264,
    "-c:a",
    "aac",
    "-b:a",
    "160k",
    "-movflags",
    "+faststart",
    join(root, "docs/saydone-demo.mp4"),
  ]);
  console.log(`${all.toFixed(1)} seconds`);
}
