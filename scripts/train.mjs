// Trains the light layer that sorts clauses, from scripts/clauses.tsv.   node scripts/train.mjs [--check]
import { readFileSync, writeFileSync } from "node:fs";
import * as ort from "onnxruntime-web";
import { makeMind } from "../src/read/mind.ts";
import { DEEP, HASH, LABELS, patterns } from "../src/read/sorter.ts";
const dir = new URL("../public/models/language/", import.meta.url),
  rows = readFileSync(new URL("clauses.tsv", import.meta.url), "utf8")
    .trim()
    .split("\n")
    .map((l) => l.split("\t"));
ort.env.wasm.numThreads = 1;
const mind = await makeMind(ort, readFileSync(new URL("model.bin", dir)), readFileSync(new URL("vocab.txt", dir), "utf8"));
const DEEPER = 1.6,
  wide = DEEP + HASH,
  data = [];
for (const [l, c] of rows) {
  const v = await mind(c);
  data.push({
    y: LABELS.indexOf(l),
    c,
    f: [...Array.from(v, (x, i) => [i, x * DEEPER]), ...[...patterns(c)].map(([k, x]) => [DEEP + k, x])],
  });
}
let seed = 1;
const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647,
  order = data
    .map((d) => [rand(), d])
    .sort((a, b) => a[0] - b[0])
    .map((x) => x[1]);
function fit(set) {
  const W = LABELS.map(() => new Float64Array(wide)),
    G = LABELS.map(() => new Float64Array(wide).fill(1e-6)),
    B = LABELS.map(() => 0),
    decay = 1.2e-4;
  for (let e = 0; e < 45; e++)
    for (const d of set
      .map((x) => [rand(), x])
      .sort((a, b) => a[0] - b[0])
      .map((x) => x[1])) {
      const p = probs(d, W, B);
      LABELS.forEach((_, l) => {
        const err = p[l] - (l === d.y ? 1 : 0);
        B[l] -= 0.02 * err;
        for (const [k, x] of d.f) {
          const g = err * x + decay * W[l][k];
          G[l][k] += g * g;
          W[l][k] -= (0.12 * g) / Math.sqrt(G[l][k]);
        }
      });
    }
  return { W, B };
}
function probs(d, W, B) {
  const s = LABELS.map((_, l) => d.f.reduce((a, [k, x]) => a + W[l][k] * x, B[l])),
    m = Math.max(...s),
    e = s.map((x) => Math.exp(x - m)),
    t = e.reduce((a, b) => a + b);
  return e.map((x) => x / t);
}
if (process.argv.includes("--check")) {
  const K = 4,
    grid = LABELS.map(() => LABELS.map(() => 0));
  let ok = 0;
  for (let k = 0; k < K; k++) {
    const { W, B } = fit(order.filter((_, i) => i % K !== k));
    order.forEach((d, i) => {
      if (i % K === k) {
        const p = probs(d, W, B),
          g = p.indexOf(Math.max(...p));
        grid[d.y][g]++;
        ok += g === d.y;
      }
    });
  }
  console.log(`${((100 * ok) / order.length).toFixed(1)}% right on clauses it was not trained on`);
  console.log(LABELS.join(" "));
  grid.forEach((r, i) => console.log(LABELS[i], r.join(" ")));
} else {
  const { W, B } = fit(order),
    top = Math.max(...W.map((r) => r.reduce((a, x) => Math.max(a, Math.abs(x)), 0))),
    scale = top / 127;
  writeFileSync(new URL("sorter.bin", dir), Buffer.from(Int8Array.from(W.flatMap((r) => [...r].map((x) => Math.round(x / scale)))).buffer));
  writeFileSync(new URL("sorter.json", dir), JSON.stringify({ deep: DEEPER, bias: B, scale }));
  console.log("saved");
}
