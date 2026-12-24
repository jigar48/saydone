import { describe, expect, test } from "vitest";
import { day, money, number, unday } from "../src/app/format.ts";
import { pdf } from "../src/app/pdf.ts";
import { resampler, wav } from "../src/app/sound.ts";
import { Splitter } from "../src/hear/split.ts";
import { emptyJob } from "../src/types.ts";

describe("typing", () => {
  test.each([
    ["9 July 2026", "2026-07-09"],
    ["July 9, 2026", "2026-07-09"],
    ["9th Jul 2026", "2026-07-09"],
    ["31 February 2026", "31 February 2026"],
    ["3/4/2026", "3/4/2026"],
    ["next spring", "next spring"],
  ])("date %s", (typed, kept) => expect(unday(typed)).toBe(kept));
  test("dates read the same everywhere", () => {
    expect(day("2026-07-09")).toBe("9 July 2026");
    expect(day("next spring")).toBe("next spring");
  });
  test.each([
    ["1,250.50", 1250.5],
    ["£40", 40],
    ["2,5", 2.5],
    ["12", 12],
    ["none", null],
    ["-3", null],
  ])("number %s", (typed, kept) => expect(number(typed)).toBe(kept));
  test("money", () => {
    expect(money(1234.5, "GBP")).toBe("£1,234.50");
    expect(money(3, null)).toBe("3.00");
  });
});

describe("sound", () => {
  const tone = (rate: number, hz: number, seconds = 1) =>
      Float32Array.from({ length: rate * seconds }, (_, i) => Math.sin((2 * Math.PI * hz * i) / rate)),
    loud = (x: Float32Array) => Math.sqrt(x.slice(400, -400).reduce((s, v) => s + v * v, 0) / (x.length - 800));
  const run = (x: Float32Array, rate: number) => {
    const change = resampler(rate),
      out: number[] = [];
    for (let i = 0; i < x.length; i += 4800) out.push(...change(x.slice(i, i + 4800)));
    return Float32Array.from(out);
  };
  test.each([48000, 44100, 24000])("%i samples a second become 16,000", (rate) => {
    const out = run(tone(rate, 440), rate);
    expect(Math.abs(out.length - 16000)).toBeLessThan(60);
    expect(loud(out)).toBeCloseTo(0.707, 1);
  });
  test("sounds too high for 16,000 are removed, not folded back", () => expect(loud(run(tone(48000, 12000), 48000))).toBeLessThan(0.02));
  test("a WAV file has the right size", async () => {
    const b = wav(new Float32Array(1600));
    expect(b.size).toBe(44 + 3200);
    expect(await b.slice(0, 4).text()).toBe("RIFF");
  });
  test("pieces are cut in pauses and nothing is lost", () => {
    const sound = new Float32Array(16000 * 30);
    for (let i = 0; i < sound.length; i++) sound[i] = i % (16000 * 5) > 16000 * 4.3 ? 0.001 : Math.sin(i / 9) * 0.3;
    const s = new Splitter(),
      out = [];
    for (let i = 0; i < sound.length; i += 1600) out.push(...s.add(sound.slice(i, i + 1600)));
    out.push(...s.end());
    expect(out.length).toBeGreaterThan(2);
    expect(out.reduce((n, p) => n + p.sound.length, 0)).toBe(sound.length);
    for (const p of out.slice(1)) expect(Math.abs(sound[Math.round(p.at * 16000)]!)).toBeLessThan(0.01);
  });
});

test("the PDF copes with blanks, long text and unusual letters", async () => {
  const v = <T>(value: T, check?: string) => ({ value, said: [] as [number, number][], ...(check ? { check } : {}) });
  const job = {
    ...emptyJob(),
    customer: v("Łucja Ünal 山田", "Not heard clearly"),
    work: [{ text: v("word ".repeat(900)) }, { text: v("x".repeat(400)) }],
  };
  const bytes = await pdf([job, emptyJob()], ["report", "tasks", "invoice"], "");
  expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
  const { PDFDocument } = await import("pdf-lib");
  expect((await PDFDocument.load(bytes)).getPageCount()).toBeGreaterThan(6);
});
