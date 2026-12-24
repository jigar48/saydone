// The rules, without any AI: numbers, dates, corrections, sums, and the promise that what was not said stays blank.
import { describe, expect, test } from "vitest";
import { invoice, times } from "../src/invoice.ts";
import type { Label } from "../src/read/clauses.ts";
import { prepare, readNote } from "../src/read/note.ts";
import { cues, repairNumbers } from "../src/read/repair.ts";
import { numbers } from "../src/read/numbers.ts";
import { tokens } from "../src/read/tokens.ts";
import { emptyJob, type Word } from "../src/types.ts";

const words = (s: string, unsure: Record<string, number> = {}): Word[] =>
  s.split(/\s+/).map((t, i) => ({ t, s: i * 0.4, e: i * 0.4 + 0.3, p: unsure[t.toLowerCase().replace(/\W/g, "")] ?? 0.99 }));
/** Stands in for the small language model, so these tests need no download. */
const sort = async (list: string[]) =>
  list.map((c) => {
    const label: Label = /pound|dollar|hour|percent|vat/.test(c)
      ? "money"
      : /going to|i'll|needs? to/.test(c)
        ? "task"
        : /leak|broken|cracked|seized|loose/.test(c)
          ? "problem"
          : /fitted|replaced|cleaned|changed|mopped/.test(c)
            ? "work"
            : "other";
    return { work: 0.02, problem: 0.02, task: 0.02, money: 0.02, other: 0.02, [label]: 0.92 } as Record<Label, number>;
  });
const read = async (s: string, unsure?: Record<string, number>) => readNote(words(s, unsure), "2026-09-10", sort);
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

const NOTE =
  "I was at Mrs Hartley's, twenty two Orchard Lane, today. I fitted a new tap. The tap was sixty four pounds fifty. I was there two hours. No, make that three. It's forty five pounds an hour, plus VAT at twenty percent. The stopcock is seized. I'll replace the stopcock next Thursday.";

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
    expect(job!.tasks[0]!.who!.value).toBe("Me");
    expect(job!.tasks[0]!.due!.value).toBe("2026-09-17");
    expect(invoice(job!).total).toBe(239.4);
  });
  test("every value points at words in the note", async () => {
    const [job] = await read(NOTE),
      n = words(NOTE).length,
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
      w = words(NOTE),
      quote = job!.hours!.said.map(([a, b]) =>
        w
          .slice(a, b + 1)
          .map((x) => x.t)
          .join(" "),
      );
    expect(quote.join(" ")).toMatch(/two hours.*three/);
  });
  test("what was not said stays blank", async () => {
    const [job] = await read("I was at Mr Dunn's today. I cleaned the oven and mopped the hall. The oven door is loose.");
    expect(job!.customer!.value).toBe("Mr Dunn");
    for (const f of ["place", "hours", "rate", "fixed", "tax", "currency"] as const) expect(job![f]).toBeNull();
    expect(job!.parts).toEqual([]);
    expect(job!.fees).toEqual([]);
    expect(invoice(job!).empty).toBe(true);
  });
  test("chatter gives no job", async () => {
    expect(await read("Testing, testing, one, two, three. Is this thing on? Right, that will do.")).toEqual([]);
    expect(await read("Hello")).toEqual([]);
    expect(await readNote([], "2026-09-10", sort)).toEqual([]);
  });
  test("two jobs are kept apart", async () => {
    const jobs = await read(
      "Two jobs today. First one was Mrs Bell at nine Mill Lane. I replaced the lock. That took two hours. The second job was Mr Shah at four Station Road. I fitted a new shelf. That was one hour.",
    );
    expect(jobs.map((j) => [j.customer?.value, j.place?.value, j.hours?.value])).toEqual([
      ["Mrs Bell", "9 Mill Lane", 2],
      ["Mr Shah", "4 Station Road", 1],
    ]);
  });
  test("asks when a word was not heard clearly", async () => {
    const [job] = await read(NOTE, { hartleys: 0.4 });
    expect(job!.customer!.check).toMatch(/Hartley/);
    expect(job!.place!.check).toBeUndefined();
  });
  test("offers both when fifteen could be fifty", async () => {
    const [job] = await read("I was at Mr Dunn's. I replaced the pump. I was there two hours. It's fifteen pounds an hour.", {
      fifteen: 0.55,
    });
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
  const { t } = prepare(words("So, um, the, the main valve"));
  expect(t.map((x) => x.w)).toEqual(["so", "the", "main", "valve"]);
  expect(t[1]!.i).toBe(3);
});
