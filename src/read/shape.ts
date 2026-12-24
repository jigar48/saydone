import type { Token } from "./tokens.ts";
import type { Num } from "./numbers.ts";

/** A stretch of the note as one line of text, with numbers written as #1, #2, so plain patterns can be used on it. */
export interface Shape {
  text: string;
  at(offset: number): number;
  nums: Num[];
}
export function shape(t: Token[], nums: Num[], from: number, to: number): Shape {
  let text = " ";
  const where: [number, number][] = [],
    starts = new Map(nums.map((n, k) => [n.from, k]));
  for (let i = from; i <= to; i++) {
    const k = starts.get(i),
      n = k === undefined ? null : nums[k]!;
    let end: number;
    where.push([text.length, i]);
    if (n && n.to <= to) {
      text += `#${k}`;
      end = n.to;
      i = n.to;
    } else {
      text += t[i]!.w;
      end = i;
    }
    text += t[end]!.end ? ` ${t[end]!.end} ` : " ";
  }
  return {
    text,
    nums,
    at(offset) {
      let hit = from;
      for (const [o, i] of where) {
        if (o <= offset) hit = i;
        else break;
      }
      return hit;
    },
  };
}
