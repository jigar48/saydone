import type { Currency } from "../types.ts";
const MONTHS = "January February March April May June July August September October November December".split(" ");
const SIGN: Record<Currency, string> = { GBP: "£", USD: "$", EUR: "€" };

/** "2026-07-09" becomes "9 July 2026", which reads the same in every country. Other words stay as they are. */
export function day(s: string): string {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s);
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : s;
}
/** The other way round. Anything that is not clearly a date, such as 3/4/2026, stays as typed. */
export function unday(s: string): string {
  const text = s
    .trim()
    .replace(/,/g, " ")
    .replace(/\b(\d+)(st|nd|rd|th)\b/gi, "$1")
    .replace(/\s+/g, " ");
  const m = /^(\d{1,2}) ([a-z]{3,}) (\d{4})$/i.exec(text),
    us = /^([a-z]{3,}) (\d{1,2}) (\d{4})$/i.exec(text);
  const [d, name, y] = m ? [m[1]!, m[2]!, m[3]!] : us ? [us[2]!, us[1]!, us[3]!] : ["", "", ""],
    month = name ? MONTHS.findIndex((x) => x.toLowerCase().startsWith(name.toLowerCase())) + 1 : 0;
  if (!month || Number(d) < 1 || Number(d) > new Date(Number(y), month, 0).getDate()) return s.trim();
  return `${y}-${String(month).padStart(2, "0")}-${d.padStart(2, "0")}`;
}
export const plain = (n: number) => String(Math.round(n * 100) / 100);
export function money(n: number, currency: Currency | null): string {
  return (currency ? SIGN[currency] : "") + n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
/** Reads a typed number: "1,250.50", "£40", "2.5 hours". Null when there is none. */
export function number(s: string): number | null {
  const m = /-?\d+(\.\d+)?/.exec(s.replace(/(\d),(?=\d{3}\b)/g, "$1").replace(/(\d),(\d{1,2})\b/g, "$1.$2"));
  return m && Number(m[0]) >= 0 ? Number(m[0]) : null;
}
export const local = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
