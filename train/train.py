"""Teaches BGE-small to mark the useful words in a voice note.   python3 train/train.py <samples.jsonl> <bge folder> <names.json> <out folder> [epochs]
For each word it gives: the mark (customer, place, price ...), whether a marked stretch begins, the kind of clause, whether a clause begins,
and whether a new job begins. Needs torch, onnx and onnxruntime. Runs on a processor in under an hour."""
import json, math, random, re, sys, time
from pathlib import Path
import torch, torch.nn as nn, torch.nn.functional as F
from safetensors.torch import load_file

random.seed(5); torch.manual_seed(5)
src, bge, names, out = Path(sys.argv[1]), Path(sys.argv[2]), json.loads(Path(sys.argv[3]).read_text()), Path(sys.argv[4])
EPOCHS = int(sys.argv[5]) if len(sys.argv) > 5 else 14
out.mkdir(exist_ok=True)
vocab = {w: i for i, w in enumerate((bge / "vocab.txt").read_text().split("\n"))}
MARKS, CLAUSES = 16, 5

class Layer(nn.Module):
    def __init__(s, d=384, h=12, f=1536):
        super().__init__(); s.h = h
        s.q, s.k, s.v, s.o, s.n1 = nn.Linear(d, d), nn.Linear(d, d), nn.Linear(d, d), nn.Linear(d, d), nn.LayerNorm(d, 1e-12)
        s.up, s.down, s.n2 = nn.Linear(d, f), nn.Linear(f, d), nn.LayerNorm(d, 1e-12)
    def forward(s, x, mask, drop=0.0):
        b, n, d = x.shape
        q, k, v = (l(x).view(b, n, s.h, d // s.h).transpose(1, 2) for l in (s.q, s.k, s.v))
        a = (q @ k.transpose(-1, -2)) / math.sqrt(d // s.h) + mask
        a = F.dropout(a.softmax(-1), drop, s.training)
        x = s.n1(x + F.dropout(s.o((a @ v).transpose(1, 2).reshape(b, n, d)), drop, s.training))
        return s.n2(x + F.dropout(s.down(F.gelu(s.up(x))), drop, s.training))

class Marker(nn.Module):
    def __init__(s):
        super().__init__()
        s.words, s.places, s.kinds, s.norm = nn.Embedding(30522, 384), nn.Embedding(512, 384), nn.Embedding(2, 384), nn.LayerNorm(384, 1e-12)
        s.layers = nn.ModuleList(Layer() for _ in range(12)); s.head = nn.Linear(384, MARKS + CLAUSES + 3)
    def forward(s, ids, mask, kinds):
        x = s.norm(s.words(ids) + s.places(torch.arange(ids.shape[1], device=ids.device))[None] + s.kinds(kinds))
        m = (1.0 - mask[:, None, None, :].to(x.dtype)) * -1e4
        for l in s.layers: x = l(x, m, 0.1)
        return s.head(F.dropout(x, 0.1, s.training))

def start():
    m, w = Marker(), load_file(str(bge / "model.safetensors")); g = lambda k: w[k] if k in w else w["bert." + k]
    put = lambda p, k: p.data.copy_(g(k))
    put(m.words.weight, "embeddings.word_embeddings.weight"); put(m.places.weight, "embeddings.position_embeddings.weight"); put(m.kinds.weight, "embeddings.token_type_embeddings.weight")
    put(m.norm.weight, "embeddings.LayerNorm.weight"); put(m.norm.bias, "embeddings.LayerNorm.bias")
    for i, l in enumerate(m.layers):
        for a, b in (("q", "attention.self.query"), ("k", "attention.self.key"), ("v", "attention.self.value"), ("o", "attention.output.dense"), ("n1", "attention.output.LayerNorm"), ("up", "intermediate.dense"), ("down", "output.dense"), ("n2", "output.LayerNorm")):
            for p in ("weight", "bias"): put(getattr(getattr(l, a), p), f"encoder.layer.{i}.{b}.{p}")
    return m

cache = {}
def pieces(w):
    if w in cache: return cache[w]
    got = []
    for part in re.findall(r"[a-z0-9]+|[^\sa-z0-9]", w):
        i, mine = 0, []
        while i < len(part):
            j = len(part)
            while j > i and (("##" if i else "") + part[i:j]) not in vocab: j -= 1
            if j == i: mine = [100]; break
            mine.append(vocab[("##" if i else "") + part[i:j]]); i = j
        got += mine
    cache[w] = got or [100]
    return cache[w]

SOUNDS = [("th", "f"), ("ck", "k"), ("ph", "f"), ("sh", "ch"), ("ey", "y"), ("ie", "y"), ("ll", "l"), ("tt", "t"), ("ou", "u"), ("ai", "ay"), ("ee", "ea"), ("er", "a"), ("or", "er"), ("an", "en"), ("on", "en"), ("in", "en"), ("d", "t"), ("b", "p"), ("g", "k"), ("m", "n"), ("v", "f"), ("z", "s"), ("a", "o"), ("e", "i"), ("o", "a"), ("u", "o")]
def misheard(w):
    """A name written the way it might be heard."""
    for _ in range(random.choice((1, 1, 2, 3))):
        hits = [(a, b) for a, b in SOUNDS if a in w[1:]] + [(b, a) for a, b in SOUNDS if b in w[1:]]
        if not hits: break
        a, b = random.choice(hits); w = w[0] + w[1:].replace(a, b, 1)
    return w
COMMON = set(names["common"]); SMALL = set("the a an of and at in on for to mr mrs ms miss dr doctor saint st".split())
def vary(row):
    """The same note with other names, and with the kinds of slips a speech model makes."""
    row = [dict(x) for x in row]; swap = {}
    marks, caps, slips = random.random() < 0.8, random.random() < 0.85, random.random() < 0.6
    out = []
    for i, x in enumerate(row):
        w = x["w"]; tail = "'s" if w.endswith("'s") else ""; stem = w[: len(w) - len(tail)]
        if x["cap"] and x["tag"] in (1, 2, 14) and stem not in COMMON and stem not in SMALL and len(stem) > 2 or (x["cap"] and stem in swap):
            if stem not in swap: swap[stem] = random.choice(names["names"]) if random.random() < 0.55 else stem
            stem = swap[stem]
            if slips and random.random() < 0.45: stem = misheard(stem)
            if random.random() < 0.06 and len(stem) > 6:  # heard as two words
                k = random.randint(3, len(stem) - 3); y = dict(x); y["w"] = stem[:k]; y["end"] = ""; out.append(y); x["b"] = x["cb"] = x["j"] = 0; stem = stem[k:]
            x["w"] = stem + tail
        elif slips:
            r = random.random()
            if r < 0.03 and w.endswith("ed") and len(w) > 4: x["w"] = w[:-2] if not w.endswith("ied") else w[:-3] + "y"
            elif r < 0.05 and w in ("a", "the", "and", "i", "it", "to", "of", "was") and i + 1 < len(row) and x["tag"] == 0:
                for k in ("cb", "j"): row[i + 1][k] = max(row[i + 1][k], x[k])
                continue
            elif r < 0.065 and len(w) > 4: x["w"] = misheard(w)
        if slips and x["cap"] and random.random() < 0.08: x["cap"] = 0
        if slips and not x["cap"] and random.random() < 0.01: x["cap"] = 1
        if not marks: x["end"] = ""
        elif random.random() < 0.15: x["end"] = random.choice(("", ",", "."))
        if not caps: x["cap"] = 0
        out.append(x)
    return out
def encode(row):
    ids, kinds, lab = [101], [0], [(-1,) * 5]
    for x in row:
        p = pieces(x["w"]); ids += p; kinds += [x["cap"]] * len(p)
        lab += [(x["tag"], x["b"], x["c"], x["cb"], x["j"])] + [(-1,) * 5] * (len(p) - 1)
        if x["end"]: ids.append(vocab[x["end"]]); kinds.append(0); lab.append((-1,) * 5)
    return ids[:510] + [102], kinds[:510] + [0], lab[:510] + [(-1,) * 5]
def batch(rows):
    enc = [encode(r) for r in rows]; n = max(len(e[0]) for e in enc); pad = lambda l, v: l + [v] * (n - len(l))
    return torch.tensor([pad(e[0], 0) for e in enc]), torch.tensor([[1] * len(e[0]) + [0] * (n - len(e[0])) for e in enc]), torch.tensor([pad(e[1], 0) for e in enc]), torch.tensor([pad(e[2], (-1,) * 5) for e in enc])
WEIGHT = torch.ones(MARKS); WEIGHT[0] = 0.6
def loss(y, lab):
    ok = lab[..., 2] >= 0; y, lab = y[ok], lab[ok]; has = lab[:, 0] >= 0; bits = y[:, MARKS + CLAUSES:]
    def bit(k, col, w):
        t = lab[:, col]; g = t >= 0
        return F.binary_cross_entropy_with_logits(bits[g, k], t[g].float(), pos_weight=torch.tensor(w)) if g.any() else 0.0
    a = F.cross_entropy(y[has, :MARKS], lab[has, 0], weight=WEIGHT, label_smoothing=0.03) if has.any() else 0.0
    return 2 * a + F.cross_entropy(y[:, MARKS:MARKS + CLAUSES], lab[:, 2], label_smoothing=0.05) + 0.5 * bit(0, 1, 1.0) + 0.7 * bit(1, 3, 1.0) + 0.5 * bit(2, 4, 3.0)

def f1(m, rows):
    m.eval(); hit = {k: [0, 0, 0] for k in range(1, MARKS)}; right = total = 0
    with torch.no_grad():
        for i in range(0, len(rows), 8):
            ids, mask, kinds, lab = batch(rows[i:i + 8]); y = m(ids, mask, kinds)
            t, c = y[..., :MARKS].argmax(-1), y[..., MARKS:MARKS + CLAUSES].argmax(-1); ok = lab[..., 0] >= 0
            right += (c[ok] == lab[..., 2][ok]).sum().item(); total += ok.sum().item()
            for k in hit: a, b = (t == k) & ok, lab[..., 0] == k; hit[k][0] += (a & b).sum().item(); hit[k][1] += a.sum().item(); hit[k][2] += b.sum().item()
    m.train(); s = {"-cpdhmqaerfgkxnu"[k]: round(2 * v[0] / max(1, v[1] + v[2]), 2) for k, v in hit.items()}
    return s, right / total

if __name__ == "__main__":
    data = [json.loads(l)["row"] for l in src.read_text().splitlines()]; random.shuffle(data)
    held = data[:40] if "--check" in sys.argv else []; data = data[len(held):]
    extra = [json.loads(l)["row"] for l in Path(names["heard"]).read_text().splitlines()] if names.get("heard") else []
    m = start(); m.train(); size = 8
    steps = EPOCHS * ((len(data) + len(extra)) // size + 1)
    fast = [p for n, p in m.named_parameters() if n.startswith("head")]; slow = [p for n, p in m.named_parameters() if not n.startswith("head")]
    o = torch.optim.AdamW([{"params": slow, "lr": 1.2e-4}, {"params": fast, "lr": 1e-3}], weight_decay=0.01)
    plan = torch.optim.lr_scheduler.LambdaLR(o, lambda s: min(1, (s + 1) / 80) * max(0.02, 1 - s / steps))
    began = time.time()
    for e in range(EPOCHS):
        rows = [vary(r) for r in data] + [r if random.random() < 0.5 else vary(r) for r in extra]; random.shuffle(rows); rows.sort(key=lambda r: len(r) // 25 + random.random())
        groups = [rows[i:i + size] for i in range(0, len(rows), size)]; random.shuffle(groups); s = 0.0
        for g in groups:
            ids, mask, kinds, lab = batch(g); l = loss(m(ids, mask, kinds), lab)
            o.zero_grad(); l.backward(); nn.utils.clip_grad_norm_(m.parameters(), 1.0); o.step(); plan.step(); s += l.item()
        print(e + 1, f"loss {s / len(groups):.3f}", f"{time.time() - began:.0f} s", *(f1(m, held) if held and (e % 3 == 2 or e == EPOCHS - 1) else ()), flush=True)
    torch.save(m.state_dict(), out / "marker.pt")
