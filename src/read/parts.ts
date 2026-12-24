// Finds things (parts, materials) and how many, and links prices to them.
import { DAYS, PEOPLE, SUBJECT, TOOL, set } from "./lexicon.ts";
import { content, isPast } from "./clauses.ts";
import type { Num } from "./numbers.ts";
import type { Token } from "./tokens.ts";

export interface Thing {
  from: number;
  to: number;
  head: string;
  qty: number | null;
  qtyFrom: [number, number] | null;
  new: boolean;
}
export const MASS = set(
  "silicone sealant paint oil gravel sand cement concrete grout adhesive conduit cable cabling pipe piping tubing wire wiring tape cream shampoo weedkiller gloss emulsion varnish glue wool compost mulch bark fertiliser fertilizer soap bleach cleaner polish spray sandpaper timber lumber wood insulation salt antifreeze coolant refrigerant gas water plaster filler caulk putty felt lead lagging flashing seed turf sod topsoil soil descaler limescale grease foam primer undercoat eggshell stain solder flux inhibitor disinfectant detergent mastic mortar drywall plasterboard edging carpet lino vinyl underlay fabric mesh membrane steel shock chlorine bait poison dressing chemicals hardcore aggregate paper wallpaper",
);
const CONTAINER = set(
  "tub bag box tin roll tube bottle pack packet pair set length metre meter foot feet yard sheet litre liter gallon quart pint can bucket load piece pound kilo ton tonne case sack spool reel coil carton drum tray bit bundle stick cartridge jar crate pallet strip lot square",
);
export const single = (w: string) =>
  w === "feet"
    ? "foot"
    : w
        .replace(/'s$/, "")
        .replace(/(ch|sh|x|ss)es$/, "$1")
        .replace(/ies$/, "y")
        .replace(/ves$/, "ve")
        .replace(/([^su])s$/, "$1");
const NOT_THING = set(
  "use used charge write offer fee pay need help good fine gold ok nice great total bill price rate cost job hour day time visit lot same usual half thing stuff",
);
const MEASURE = set("metre meter foot yard litre liter gallon quart pint pound kilo ton tonne inch millimetre load mile");
const FEW = set(
  "new old spare proper different load fair morning today few some more last first other same proper usual big small little nice whole rest lot way time times day days hour hours job thing things bit stuff one ones two others money price cost receipt bill invoice number name address place house home work labour labor van truck half hold second minute minutes week",
);
const word = (t: Token[], i: number) =>
  content(t[i]!.w) &&
  !(
    isPast(t[i]!.w) &&
    !/^(treated|threaded|insulated|reinforced|galvanised|galvanized|laminated|armoured|recessed|painted|coated|fused|folded|double|sealed)$/.test(
      t[i]!.w,
    )
  ) &&
  !DAYS.has(t[i]!.w) &&
  !SUBJECT.has(t[i]!.w) &&
  !/^#/.test(t[i]!.w);

/** Every named thing between two places, with its number if one was said. */
export function things(t: Token[], nums: Num[], from: number, to: number): Thing[] {
  const out: Thing[] = [],
    ending = new Map(nums.map((n) => [n.to, n])),
    inside = (i: number) => nums.some((n) => n.from <= i && i <= n.to);
  for (let i = from; i <= to; i++) {
    if (!word(t, i) || inside(i)) continue;
    let b = i;
    while (b < to && !t[b]!.end && word(t, b + 1) && !inside(b + 1) && !/'s$/.test(t[b]!.w) && b - i < 4) b++;
    let a = i,
      first = i,
      qty: number | null = null,
      said: [number, number] | null = null;
    const count = (k: number) => {
      const n = ending.get(k);
      if (n && !t[k]!.end && (n.kind === "plain" || n.kind === "weight") && !n.per) {
        qty = n.pair ? n.pair[0] * 100 + n.pair[1] : n.value;
        said = [n.from, n.to];
        return;
      }
      const w = t[k]?.w ?? "";
      if (/^(a|an|another|one)$/.test(w)) {
        qty = 1;
        said = [k, k];
      } else if (w === "both") {
        qty = 2;
        said = [k, k];
      }
    };
    let q = i - 1;
    while (
      q > from &&
      /^(new|more|the|my|of|other|brand|good|proper|big|small)$/.test(t[q]!.w) &&
      !t[q - 1]!.end &&
      !(t[q]!.w === "of" && !/^(couple|pair)$/.test(t[q - 1]!.w))
    ) {
      if (ending.get(q)) break;
      q--;
    }
    if (CONTAINER.has(single(t[b]!.w)) && b - i < 2 && t[b + 1]?.w === "of" && !t[b]!.end) {
      let k = b + 2;
      while (k <= to && /^(the|that|this|new|my|some|a|an)$/.test(t[k]!.w)) k++;
      if (k <= to && word(t, k) && !inside(k)) {
        b = k;
        while (b < to && !t[b]!.end && word(t, b + 1) && !inside(b + 1) && b - k < 4) b++;
        first = k;
      }
      count(q);
      a = i;
    } else {
      count(q);
      // "twenty five metres armoured cable", "a big bucket"
      if (qty === null && ending.get(i - 1)?.kind === "weight" && t[i - 1 + 1]?.w === "of") count(i - 1);
      if (/^(new|spare)$/.test(t[i]!.w) && b > i) first = i + 1;
    }
    if (qty === null) {
      const w = ending.get(i - 2);
      if (w?.kind === "weight" && t[i - 1]!.w === "of") {
        qty = w.value;
        said = [w.from, w.to];
      }
    }
    const head = single(t[b]!.w);
    if (b === i && (MEASURE.has(head) || NOT_THING.has(head))) continue;
    if (
      b === i &&
      t[b]!.end &&
      /^(is|are|was|were|be|been|got|all|so|very|really|too|quite|as)$/.test(t[i - 1]?.w ?? "") &&
      !MASS.has(head)
    )
      continue;
    if (qty === null && t[a - 1]?.w === "the" && !/s$/.test(t[b]!.w.replace(/ss$/, "")) && !MASS.has(head)) {
      qty = 1;
      said = [a - 1, b];
    }
    if (qty === null && first > i && /^(new|spare)$/.test(t[i]!.w) && !/[^s]s$/.test(t[b]!.w) && !MASS.has(head)) {
      qty = 1;
      said = [i, b];
    }
    if (!FEW.has(head) || b > first)
      out.push({ from: first, to: b, head, qty, qtyFrom: said, new: t.slice(Math.max(from, a - 2), b).some((x) => x.w === "new") });
    i = b;
  }
  return out;
}
export const isTool = (x: Thing) => (TOOL.has(x.head) || PEOPLE.has(x.head)) && x.from === x.to;
