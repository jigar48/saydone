// Writes the documents as a PDF, on this device. Nothing that is blank or still unsure is hidden: the paper says so.
import type { PDFFont, PDFPage } from "pdf-lib";
import { invoice } from "../invoice.ts";
import type { Job, Maybe } from "../types.ts";
import { day, money, plain } from "./format.ts";
import { NAMES, type Sheet } from "./sheets.ts";

const NONE = "Not mentioned",
  LEFT = 56,
  RIGHT = 539,
  WIDE = RIGHT - LEFT;

export async function pdf(jobs: Job[], which: Sheet[], business: string): Promise<Uint8Array<ArrayBuffer>> {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const doc = await PDFDocument.create(),
    plainFont = await doc.embedFont(StandardFonts.Helvetica),
    bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.08, 0.09, 0.2),
    blue = rgb(0.11, 0.165, 0.61),
    soft = rgb(0.4, 0.42, 0.53),
    known = new Set(plainFont.getCharacterSet());
  doc.setTitle(which.length === 1 ? NAMES[which[0]!] : "Job papers");
  doc.setProducer("Saydone");
  doc.setCreator("Saydone");
  // The built-in PDF letters cover Western European languages. Other letters become "?".
  const safe = (s: string) => [...s.normalize("NFC").replace(/\s+/g, " ")].map((c) => (known.has(c.codePointAt(0)!) ? c : "?")).join("");
  const wrap = (s: string, font: PDFFont, size: number, width: number) => {
    const out: string[] = [];
    let line = "";
    for (let w of safe(s).split(" ")) {
      while (font.widthOfTextAtSize(w, size) > width) {
        let n = w.length;
        while (n > 1 && font.widthOfTextAtSize(w.slice(0, n), size) > width) n--;
        if (line) out.push(line);
        out.push(w.slice(0, n));
        w = w.slice(n);
        line = "";
      }
      const next = line ? `${line} ${w}` : w;
      if (font.widthOfTextAtSize(next, size) > width) {
        out.push(line);
        line = w;
      } else line = next;
    }
    return [...out, line];
  };
  let page: PDFPage,
    y = 0;
  const room = (n: number) => {
    if (y - n < 60) {
      page = doc.addPage([595, 842]);
      y = 786;
    }
  };
  const text = (s: string, o: { x?: number; size?: number; font?: PDFFont; color?: typeof ink; width?: number; after?: number } = {}) => {
    const { x = LEFT, size = 11, font = plainFont, color = ink, width = RIGHT - x, after = 4 } = o;
    for (const line of wrap(s, font, size, width)) {
      room(size + 5);
      page.drawText(line, { x, y: y - size, size, font, color });
      y -= size + 5;
    }
    y -= after;
  };
  const say = <T>(v: Maybe<T>, show: (x: T) => string = String) => (v ? show(v.value) + (v.check ? " (to check)" : "") : NONE);
  const pair = (label: string, value: string) => {
    room(20);
    page.drawText(label, { x: LEFT, y: y - 11, size: 10, font: plainFont, color: soft });
    text(value, { x: LEFT + 110, color: value === NONE ? soft : ink });
  };
  const head = (s: string) => {
    room(50);
    y -= 10;
    text(s, { size: 12, font: bold, color: blue });
  };
  const amount = (left: string, right: string, font = plainFont, size = 11) => {
    room(24);
    page.drawText(safe(right), {
      x: RIGHT - font.widthOfTextAtSize(safe(right), size),
      y: y - size,
      size,
      font,
      color: right === "No price yet" ? soft : ink,
    });
    text(left, { font, size, width: WIDE - 120 });
  };
  const list = (items: string[]) => {
    if (!items.length) text(NONE, { color: soft });
    for (const s of items) {
      room(18);
      page.drawText("•", { x: LEFT, y: y - 11, size: 11, font: plainFont, color: blue });
      text(s, { x: LEFT + 14 });
    }
  };

  for (const job of jobs)
    for (const kind of which) {
      page = doc.addPage([595, 842]);
      page.drawRectangle({ x: 0, y: 830, width: 595, height: 12, color: blue });
      y = 790;
      text(NAMES[kind], { size: 24, font: bold, color: blue, after: 10 });
      if (kind === "report") {
        if (business) pair("From", business);
        pair("Customer", say(job.customer));
        pair("Place", say(job.place));
        pair("Date", say(job.date, day));
        pair("Hours", say(job.hours, plain));
        head("Work done");
        list(job.work.map((x) => say(x.text)));
        head("Problems found");
        list(job.problems.map((x) => say(x.text)));
        head("Parts used");
        list(job.parts.map((p) => (p.qty ? `${say(p.qty, plain)} × ${say(p.name)}` : `${say(p.name)} (how many: not mentioned)`)));
      } else if (kind === "tasks") {
        pair("Customer", say(job.customer));
        pair("Place", say(job.place));
        if (!job.tasks.length) text("No tasks mentioned", { color: soft });
        for (const x of job.tasks) {
          room(70);
          y -= 8;
          page.drawRectangle({ x: LEFT, y: y - 12, width: 11, height: 11, borderColor: blue, borderWidth: 1.2 });
          text(say(x.text), { x: LEFT + 22, font: bold });
          text(`Who: ${say(x.who)}`, { x: LEFT + 22, after: 0 });
          text(`By when: ${say(x.due, day)}`, { x: LEFT + 22 });
        }
      } else {
        const sum = invoice(job),
          cur = job.currency?.value ?? null,
          cash = (n: number | null) => (n === null ? "No price yet" : money(n, cur));
        text("This is a draft to check, not a final bill.", { color: soft, after: 10 });
        pair("From", business || NONE);
        pair("To", say(job.customer));
        pair("Place", say(job.place));
        pair("Date of work", say(job.date, day));
        if (!cur) pair("Currency", NONE);
        y -= 12;
        if (!sum.lines.length) text("No prices mentioned", { color: soft });
        for (const l of sum.lines) {
          const part = l.kind === "part" ? job.parts[sum.lines.filter((x) => x.kind === "part").indexOf(l)]! : null;
          const detail =
            l.kind === "labor"
              ? job.fixed
                ? "Labor, fixed price"
                : `Labor, ${say(job.hours, plain)} hours at ${say(job.rate, (n) => money(n, cur))} an hour`
              : part
                ? `${say(part.name)}${part.qty ? `, ${say(part.qty, plain)}` : ""}${part.each && part.price ? ` at ${money(part.price.value, cur)} each` : ""}${part.price?.check ? " (price to check)" : ""}`
                : say(job.fees[sum.lines.filter((x) => x.kind === "fee").indexOf(l)]!.name);
          amount(
            l.kind === "labor" && !job.fixed && !job.hours
              ? `Labor, hours not mentioned, at ${say(job.rate, (n) => money(n, cur))} an hour`
              : detail,
            cash(l.amount),
          );
        }
        y -= 6;
        room(80);
        page.drawLine({ start: { x: LEFT, y }, end: { x: RIGHT, y }, thickness: 1, color: blue });
        y -= 10;
        if (!sum.empty) {
          amount("Subtotal", cash(sum.subtotal));
          amount(job.tax ? `Tax at ${say(job.tax, plain)}%` : "Tax", sum.tax === null ? NONE : cash(sum.tax));
          amount(sum.complete ? "Total" : "Total so far", cash(sum.total), bold, 14);
        }
      }
    }
  return new Uint8Array(await doc.save());
}
