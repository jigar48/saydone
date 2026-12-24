// The plain code, without any AI: numbers, dates, corrections, sums, and the promise that what was not said stays blank.
// The marks that the language model would make are written into the notes by hand, as in train/TAGS.md.
import { describe, expect, test } from "vitest";
import { invoice, times } from "../src/invoice.ts";
import { KINDS, TAGS, type Mark, type Marker } from "../src/read/marks.ts";
import { readNote } from "../src/read/note.ts";
import { cues, repairNumbers } from "../src/read/repair.ts";
import { numbers } from "../src/read/numbers.ts";
import { tokens } from "../src/read/tokens.ts";
import { emptyJob, type Word } from "../src/types.ts";
// @ts-expect-error a plain script
import { parse, sample } from "../train/samples.mjs";

const words = (s: string, unsure: Record<string, number> = {}): Word[] =>
  s.split(/\s+/).map((t, i) => ({ t, s: i * 0.4, e: i * 0.4 + 0.3, p: unsure[t.toLowerCase().replace(/\W/g, "")] ?? 0.99 }));
type Row = { tag: number; b: number; c: number; cb: number; j: number };
const sure = (n: number, at: number, p: number) => Float32Array.from({ length: n }, (_, i) => (i === at ? p : (1 - p) / (n - 1)));
const plain = (note: string): string =>
  parse(`# x\n${note}`)
    .words.map((w: { t: string }) => w.t)
    .join(" ");
const read = (note: string, unsure?: Record<string, number>, p = 0.95) => {
  const marker: Marker = async () =>
    (sample(parse(`# x\n${note}`)).row as Row[]).map((r): Mark => ({
      tag: sure(TAGS.length, r.tag, p),
      kind: sure(KINDS.length, r.c, p),
      begins: r.b,
      clause: r.cb,
      job: r.j,
    }));
  return readNote(words(plain(note), unsure), "2026-09-10", marker);
};
const nums = (s: string) => numbers(tokens(words(s))).map((n) => n.value);
const repaired = (s: string) => {
  const t = tokens(words(s));
  return repairNumbers(t, numbers(t), cues(t)).nums.map((n) => n.value);
};

describe("numbers", () => {
  test.each([
    ["sixty four pounds fifty", [64.5]],
    ["fifteen", [15]],
    ["fifty", [50]],
    ["a hundred and forty dollars", [140]],
    ["two and a half hours", [2.5]],
    ["three quarters of an hour", [0.75]],
    ["forty five minutes", [0.75]],
    ["one thousand two hundred pounds", [1200]],
    ["nought point six", [0.6]],
    ["half past eight", [8.5]],
    ["an hour and a half", [1.5]],
  ])("%s", (s, want) => expect(nums(s)).toEqual(want));
});

describe("corrections", () => {
  test.each([
    ["It took two hours. No, make that three.", [3]],
    ["not fifty, fifteen pounds", [15]],
    ["twenty pounds, sorry, thirty pounds", [30]],
  ])("%s", (s, want) => expect(repaired(s)).toEqual(want));
});

const NOTE = `o I was at [c Mrs Hartley's], [p twenty two Orchard Lane], [d today].
w I fitted [q a] new [m tap].
$ The tap was [a sixty four pounds fifty].
$ I was there two hours. No, make that [h three].
$ It's [r forty five pounds] an hour, plus VAT at [x twenty percent].
b The stopcock is seized.
t [n I'll] replace the stopcock [u next Thursday].`;

describe("a whole note", () => {
  test("fills in what was said", async () => {
    const [job] = await read(NOTE);
    expect(job!.customer!.value).toBe("Mrs Hartley");
    expect(job!.place!.value).toBe("22 Orchard Lane");
    expect(job!.date!.value).toBe("2026-09-10");
    expect(job!.hours!.value).toBe(3);
    expect(job!.rate!.value).toBe(45);
    expect(job!.tax!.value).toBe(20);
    expect(job!.currency!.value).toBe("GBP");
    expect(job!.parts.map((p) => [p.name.value, p.qty?.value, p.price?.value])).toEqual([["Tap", 1, 64.5]]);
    expect(job!.tasks.map((x) => [x.who!.value, x.due!.value])).toEqual([["Me", "2026-09-17"]]);
    expect(job!.problems.map((x) => x.text.value)).toEqual(["The stopcock is seized"]);
    expect(invoice(job!).total).toBe(239.4);
  });
  test("every value points at words in the note", async () => {
    const [job] = await read(NOTE),
      n = plain(NOTE).split(" ").length,
      all: { said: [number, number][] }[] = [];
    JSON.stringify(job, (_, v) => {
      if (v && typeof v === "object" && Array.isArray(v.said)) all.push(v);
      return v;
    });
    expect(all.length).toBeGreaterThan(12);
    for (const v of all) {
      expect(v.said.length).toBeGreaterThan(0);
      for (const [a, b] of v.said) {
        expect(a).toBeGreaterThanOrEqual(0);
        expect(b).toBeGreaterThanOrEqual(a);
        expect(b).toBeLessThan(n);
      }
    }
  });
  test("a corrected number shows both what was said first and what replaced it", async () => {
    const [job] = await read(NOTE),
      w = plain(NOTE).split(" ");
    expect(job!.hours!.said.map(([a, b]) => w.slice(a, b + 1).join(" ")).join(" ")).toMatch(/two hours.*three/);
  });
  test("the correction counts even when the model marks the first number", async () => {
    const [job] = await read(NOTE.replace("two hours. No, make that [h three]", "[h two hours]. No, make that three"));
    expect(job!.hours!.value).toBe(3);
  });
  test("what was not said stays blank", async () => {
    const [job] = await read(`o I was at [c Mr Dunn's] [d today].
w I cleaned the oven
w and mopped the hall.
b The oven door is loose.`);
    expect(job!.customer!.value).toBe("Mr Dunn");
    for (const f of ["place", "hours", "rate", "fixed", "tax", "currency"] as const) expect(job![f]).toBeNull();
    expect(job!.parts).toEqual([]);
    expect(job!.fees).toEqual([]);
    expect(invoice(job!).empty).toBe(true);
  });
  test("chatter gives no job", async () => {
    expect(await read("o Testing, testing, one, two, three. Is this thing on? Right, that will do.")).toEqual([]);
    expect(await read("o Hello")).toEqual([]);
  });
  test("two jobs are kept apart, and a shared rate goes to both", async () => {
    const jobs = await read(`o First one was [c Mrs Bell] at [p nine Mill Lane].
w I replaced the lock.
$ That took [h two hours].
---
o The second job was [c Mr Shah] at [p four Station Road].
w I fitted a new shelf.
$ That was [h one hour].
$ Both at [r thirty pounds] an hour.`);
    expect(jobs.map((j) => [j.customer?.value, j.place?.value, j.hours?.value, j.rate?.value])).toEqual([
      ["Mrs Bell", "9 Mill Lane", 2, 30],
      ["Mr Shah", "4 Station Road", 1, 30],
    ]);
  });
  test("start and end times become hours, and addresses get digits", async () => {
    const [job] = await read(`o This is for [c the Lamb and Lantern], [p unit four B, eighteen hundred Fulton].
w I painted the porch.
$ I was there from [h nine] till [h half past eleven].`);
    expect(job!.customer!.value).toBe("Lamb and Lantern");
    expect(job!.place!.value).toBe("Unit 4B, 1800 Fulton");
    expect(job!.hours!.value).toBe(2.5);
  });
  test("asks when a word was not heard clearly, and when the model is unsure", async () => {
    const [job] = await read(NOTE, { hartleys: 0.4 });
    expect(job!.customer!.check).toMatch(/Hartley/);
    expect(job!.place!.check).toBeUndefined();
    const [shaky] = await read(NOTE, {}, 0.6);
    expect(shaky!.customer!.check).toBeTruthy();
  });
  test("offers both when fifteen could be fifty", async () => {
    const [job] = await read(
      `o I was at [c Mr Dunn's].
w I replaced the pump.
$ I was there [h two hours].
$ It's [r fifteen pounds] an hour.`,
      { fifteen: 0.55 },
    );
    expect(job!.rate!.options).toEqual([15, 50]);
  });
});

describe("sums", () => {
  const v = <T>(value: T) => ({ value, said: [] as [number, number][] });
  test("are done in whole pennies", () => {
    expect(times(3, 0.1)).toBe(0.3);
    expect(times(1.75, 44)).toBe(77);
    expect(times(3, 19.99)).toBe(59.97);
  });
  test("add labor, parts, charges and tax", () => {
    const job = {
      ...emptyJob(),
      hours: v(2.5),
      rate: v(40),
      tax: v(20),
      parts: [
        { name: v("Tap"), qty: v(2), price: v(9.99), each: true },
        { name: v("Screws"), qty: v(50), price: v(3), each: false },
      ],
      fees: [{ name: v("Parking"), price: v(6) }],
    };
    expect(invoice(job)).toMatchObject({ subtotal: 128.98, tax: 25.8, total: 154.78, complete: true });
  });
  test("a missing price is never treated as nothing owed", () => {
    const sum = invoice({ ...emptyJob(), rate: v(40), parts: [{ name: v("Tap"), qty: v(1), price: null, each: true }] });
    expect(sum.complete).toBe(false);
    expect(sum.empty).toBe(true);
    expect(sum.lines.map((l) => l.missing)).toEqual([["hours"], ["price"]]);
  });
});
test("“um” and false starts are left out, but positions stay true", () => {
  const t = tokens(words("So, um, the, the main valve"));
  expect(t.map((x) => x.w)).toEqual(["so", "the", "main", "valve"]);
  expect(t[1]!.i).toBe(3);
});
