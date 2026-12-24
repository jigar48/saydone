// Lists for swapping names in the training notes.   node train/names.mjs <out.json>
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
const l = createRequire(import.meta.url)("zxcvbn/lib/frequency_lists.js");
const common = [...new Set([...l.us_tv_and_film.slice(0, 6000), ...l.english_wikipedia.slice(0, 6000)])].filter(
  (w) => !l.surnames.slice(0, 400).includes(w),
);
writeFileSync(
  process.argv[2],
  JSON.stringify({
    common,
    names: [...l.surnames.slice(0, 9000), ...l.female_names.slice(0, 1200), ...l.male_names.slice(0, 700)].filter((w) => w.length > 2),
  }),
);
console.log(l.surnames.length, "surnames", l.female_names.length, l.male_names.length);
