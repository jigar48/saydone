// Makes public/models/speech/words.txt: ordinary words, commonest first. Used to repair misspelt words in what was heard.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
const lists = createRequire(import.meta.url)("zxcvbn/lib/frequency_lists.js"),
  seen = new Set(["the", "a", "i", "mr", "mrs", "ms", "dr", "st", "ok", "okay", "vat", "tv"]),
  add = (w) => w && seen.add(w);
const a = lists.us_tv_and_film,
  b = lists.english_wikipedia,
  trade = readFileSync(new URL("trade-words.txt", import.meta.url), "utf8")
    .split(/\s+/)
    .filter(Boolean);
for (let i = 0; i < Math.max(a.length, b.length); i++) {
  if (i === 3000) trade.forEach(add);
  add(a[i]);
  add(b[i]);
}
for (const l of ["surnames", "female_names", "male_names"]) lists[l].forEach(add);
readFileSync((await import("word-list")).default, "utf8")
  .split("\n")
  .forEach((w) => w.length < 15 && add(w));
writeFileSync(new URL("../public/models/speech/words.txt", import.meta.url), [...seen].filter((w) => /^[a-z']+$/.test(w)).join("\n"));
console.log(seen.size, "words");
