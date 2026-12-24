// Spoken corrections: "two hours, no, make that three". The later value replaces the earlier one.
import { DAYS } from "./lexicon.ts";
import { content, isPast } from "./clauses.ts";
import type { Num } from "./numbers.ts";
import type { Token } from "./tokens.ts";

/** Words that announce a correction, as patterns on the plain words from a position. */
const CUES: RegExp[] = [
  /^no,? (wait|sorry|make|hang|hold|actually|scratch|i tell|i mean|that's (not right|wrong)|it's|it was|that was|not|call|sorry)\b/,
  /^no [.,]/,
  /^(oh |well )?(sorry|correction|pardon me|excuse me|my mistake|my bad|oops|whoops)\b/,
  /^(scratch|strike|cancel|forget) that\b/,
  /^or was it\b/,
  /^(no,? )?that's the old\b/,
  /^i (tell a lie|lie|mean|meant|stand corrected)\b/,
  /^(or )?rather\b/,
  /^actually,? (no|it's|it was|make|that|sorry)\b/,
  /^make (it|that)\b/,
  /^(hang|hold) (on|about)\b/,
  /^wait\b/,
  /^(well )?more like\b/,
  /^call it\b/,
  /^(better )?(say|put) (it as )?(?=(a|an|one|two|three|four|five|six|seven|eight|nine|ten)\b)/,
  /^what am i saying\b/,
  /^let me (correct|start|try|do) (that|again)\b/,
  /^i('ve| have)? (got|said|told you) (that|it) wrong\b/,
  /^(that's|that is|that was) (not right|wrong)\b/,
  /^did i say\b/,
  /^i said\b/,
  /^i take that back\b/,
  /^(should be|should have been|ought to be)\b/,
  /^change that( to)?\b/,
  /^not\b.*\bbut\b/,
];
export interface Cue {
  at: number;
  to: number;
}
export function cues(t: Token[]): Cue[] {
  const out: Cue[] = [];
  for (let i = 0; i < t.length; i++) {
    const text = t
      .slice(i, i + 8)
      .map((x) => x.w + (x.end ? ` ${x.end}` : ""))
      .join(" ");
    for (const c of CUES) {
      const m = c.exec(text);
      if (m) {
        const n = m[0].split(" ").filter((x) => /\w/.test(x)).length;
        out.push({ at: i, to: i + Math.max(1, n) - 1 });
        i += Math.max(1, n) - 1;
        break;
      }
    }
    // "two hours no three", with no comma heard.
    if (
      t[i]!.w === "no" &&
      out[out.length - 1]?.to !== i &&
      i &&
      t[i + 1] &&
      /^(one|two|three|four|five|six|seven|eight|nine|ten|\w+teen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|monday|tuesday|wednesday|thursday|friday|saturday|sunday|a|an)$/.test(
        t[i + 1]!.w,
      ) &&
      !/^(there's|there|is|was|got|with|has|had|are|say|said)$/.test(t[i - 1]!.w)
    )
      out.push({ at: i, to: i });
  }
  return out;
}
const unit = (n: Num) => (n.kind === "money" || n.per ? "money" : n.kind);

/** Applies corrections to numbers. Returns the numbers that still count, and which words each one now leans on. */
export function repairNumbers(t: Token[], nums: Num[], list: Cue[]): { nums: Num[]; from: Map<Num, Num> } {
  const gone = new Set<Num>(),
    from = new Map<Num, Num>();
  // "not fifty, fifteen": the number after "not" is the wrong one.
  for (const n of nums) {
    const a = t[n.from - 1]?.w,
      b = t[n.from - 2]?.w;
    if (
      (a === "not" || (/^(number|a|the)$/.test(a ?? "") && /^(not|isn't|wasn't)$/.test(b ?? ""))) &&
      nums.some((m) => m !== n && Math.abs(m.from - n.from) < 12)
    )
      gone.add(n);
  }
  for (const c of list) {
    const before = nums.filter(
        (n) => n.to < c.at && !gone.has(n) && n.kind !== "clock" && c.at - n.to <= (/^(call|make|put|say)$/.test(t[c.at]!.w) ? 26 : 14),
      ),
      after = nums.filter((n) => n.from > c.at && n.from - c.to <= 14 && !gone.has(n)).sort((a, b) => a.from - b.from);
    for (const b of after.slice(0, 2)) {
      const same = [...before].reverse().find((a) => unit(a) === unit(b) && a.kind !== "ordinal"),
        wide = b.kind === "plain" ? before[before.length - 1] : undefined;
      let a: Num | undefined = same;
      if (b.kind === "plain" && !same) a = wide;
      else if (b.kind === "plain" && wide && wide !== same && wide.kind !== "ordinal") a = wide;
      if (!a && b.kind === "money") a = [...before].reverse().find((x) => x.kind === "plain");
      if (!a) {
        if (b.kind !== "plain" && b.kind !== "hours" && b.kind !== "money") continue;
        else break;
      }
      // The two must talk about the same thing: no new thing named in between, unless the cue is right there.
      if (a.kind === "clock" || b.kind === "clock") break;
      // "two Abbot's Yard ... five rolls": each number has its own noun, so they are not the same number.
      const noun = (n: Num) => (t[n.to]!.end || !t[n.to + 1] ? null : t[n.to + 1]!),
        na = noun(a),
        nb = noun(b),
        street = (x: Token | null) => Boolean(x?.cap) && !/^i\b/.test(x!.w);
      if (b.kind === "plain" && nb && content(nb.w) && !isPast(nb.w) && (!na || na.w !== nb.w) && !(na && street(na) && street(nb)))
        continue;
      if (street(na) && b.kind !== "plain") continue;
      if (a.value === b.value)
        for (const n of nums) if (n !== a && n.kind === "plain" && n.to < a.from && a.from - n.to <= 6 && b.value >= 100) gone.add(n);
      gone.add(a);
      const joined: Num = {
        ...b,
        kind: b.kind === "plain" ? a.kind : b.kind,
        ...(a.currency && !b.currency ? { currency: a.currency } : {}),
        ...(a.per && !b.per && (b.kind === "plain" || a.per === "each" || a.per === "hour") ? { per: a.per } : {}),
      };
      nums = nums.map((n) => (n === b ? joined : n));
      from.set(joined, a);
      before.splice(0);
      break;
    }
  }
  return { nums: nums.filter((n) => !gone.has(n)), from };
}
export const isDay = (w: string) => DAYS.has(w);
