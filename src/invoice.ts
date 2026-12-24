import type { Job } from "./types.ts";

export interface Line {
  kind: "labor" | "part" | "fee";
  name: string;
  detail: string;
  amount: number | null;
  missing: string[];
}
export interface Totals {
  lines: Line[];
  subtotal: number;
  tax: number | null;
  total: number;
  complete: boolean;
  empty: boolean;
}

/** Adds in whole pennies, so 0.1 + 0.2 is 0.30. */
const pennies = (n: number) => Math.round((n + Number.EPSILON) * 100);
export const times = (a: number, b: number) => pennies(a * b) / 100;

/** The draft invoice. Every sum is done here, by plain code, from the values on the page. */
export function invoice(job: Job): Totals {
  const lines: Line[] = [],
    v = <T>(f: { value: T } | null) => f?.value ?? null;
  const hours = v(job.hours),
    rate = v(job.rate),
    fixed = v(job.fixed),
    tax = v(job.tax);
  if (fixed !== null) lines.push({ kind: "labor", name: "Labor", detail: "fixed price", amount: fixed, missing: [] });
  else if (rate !== null)
    lines.push({
      kind: "labor",
      name: "Labor",
      detail: "",
      amount: hours === null ? null : times(hours, rate),
      missing: hours === null ? ["hours"] : [],
    });
  for (const p of job.parts) {
    const qty = v(p.qty),
      price = v(p.price),
      each = p.each && price !== null;
    lines.push({
      kind: "part",
      name: p.name.value,
      detail: "",
      amount: price === null || (each && qty === null) ? null : each ? times(qty!, price) : price,
      missing: [...(price === null ? ["price"] : []), ...(each && qty === null ? ["quantity"] : [])],
    });
  }
  for (const f of job.fees) {
    const price = v(f.price);
    lines.push({ kind: "fee", name: f.name.value, detail: "", amount: price, missing: price === null ? ["price"] : [] });
  }
  const sub = lines.reduce((s, l) => s + pennies(l.amount ?? 0), 0),
    taxed = tax === null ? null : Math.round((sub * pennies(tax)) / 10000);
  return {
    lines,
    subtotal: sub / 100,
    tax: taxed === null ? null : taxed / 100,
    total: (sub + (taxed ?? 0)) / 100,
    complete: lines.length > 0 && lines.every((l) => l.amount !== null),
    empty: lines.every((l) => l.amount === null),
  };
}
