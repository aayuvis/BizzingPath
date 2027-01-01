"""Trains the coach's small neural net and writes what the phone needs (public/data/ask.json, ask.bin).

    python3 tools/ask/train.py <wink-embeddings-sg-100d.json>      (npm: wink-embeddings-sg-100d, MIT; GloVe vectors)

Word vectors, cut to about 8,000 words x 48 numbers, then one hidden layer, then one number per situation.
Nothing about any person is in here: it learns from phrases.txt (ours) and more.txt (written by a language model). heldout.json is never trained on.
"""
import json, re, sys
from collections import Counter
from pathlib import Path
import numpy as np

HERE = Path(__file__).parent; ROOT = HERE.parent.parent
RULES = json.loads((ROOT / "data/coach/ask-rules.json").read_text())
SKIP = set(RULES["skip"])
def tokens(s):
    s = s.lower().replace("’", "'")
    for a, b in RULES["same"]: s = re.sub(a, b, s)
    return [w for w in re.findall(r"[a-z]+", s.replace("'", "")) if w not in SKIP]
def phrases():
    X, Y = [], []
    for line in (HERE / "phrases.txt").read_text().splitlines() * 4 + (HERE / "more.txt").read_text().splitlines():
        if line and line[0] != "#":
            k, *ps = [x.strip() for x in line.split("|")]
            X += ps; Y += [k] * len(ps)
    g = json.loads((ROOT / "data/coach/guide.json").read_text())
    starts = {}
    for n in g["needs"]:
        for o in n["opts"]:
            if "refs" in o: X.append(o["label"]); Y.append(f"s:{n['id']}/{o['id']}"); starts.setdefault(o["refs"][0], Y[-1])
    classes = sorted(set(Y))
    for m in json.loads((ROOT / "data/coach/moments.json").read_text()):
        r = f"t:{m['id']}"; k = r if r in classes else starts.get(r)
        if k: X.append(m["name"]); Y.append(k); X += [o["label"] for o in m["start"]["opts"]]; Y += [k] * 4
    return X, Y, classes

def main(src):
    raw = json.load(open(src)); words = raw["words"]; vec = raw["vectors"]
    X, Y, classes = phrases(); held = json.loads((HERE / "heldout.json").read_text())
    used = Counter(w for s in X for w in set(tokens(s)))
    rank = {w: i for i, w in enumerate(words)}; vocab = []
    for w in words:
        if re.fullmatch(r"[a-z]{2,16}", w) and w not in SKIP and w in vec and (len(vocab) < TOP or used[w] >= 2): vocab.append(w)
    E = np.array([vec[w][:100] for w in vocab], np.float32); E /= np.linalg.norm(E, axis=1, keepdims=True)
    mu = E.mean(0); _, _, V = np.linalg.svd(E - mu, full_matrices=False); E = (E - mu) @ V[:DIM].T; E *= 1.5 / np.linalg.norm(E, axis=1).mean()
    E *= np.array([min(1, .3 + rank[w] / 3000) for w in vocab], np.float32)[:, None]  # common words say less
    at = {w: i for i, w in enumerate(vocab)}
    ids = lambda s: [at[w] for w in tokens(s) if w in at]
    def feat(E, batch):
        n = np.array([max(1, len(l)) for l in batch]); flat = np.array([i for l in batch for i in (l or [0])]); cut = np.concatenate([[0], np.cumsum(n)[:-1]])
        x = np.add.reduceat(E[flat], cut, 0) / np.sqrt(n)[:, None]; return x, flat, np.repeat(np.arange(len(batch)), n), n
    def out(P, batch):
        x = feat(P[4], batch)[0]; return np.tanh(x @ P[0] + P[1]) @ P[2] + P[3]
    def fit(L, yi, seed):
        rng = np.random.default_rng(seed); C = len(classes); E0 = E.copy()
        P = [rng.normal(0, .15, (DIM, HID)).astype(np.float32), np.zeros(HID, np.float32), rng.normal(0, .15, (HID, C)).astype(np.float32), np.zeros(C, np.float32), E.copy()]
        m = [np.zeros_like(p) for p in P]; v = [np.zeros_like(p) for p in P]; N = 256
        for t in range(1, STEPS + 1):
            pick = rng.integers(0, len(L), N); B = [[i for i in L[j] if rng.random() > .25] or L[j] for j in pick]  # words get lost, so it can't lean on one
            x, flat, row, n = feat(P[4], B); h = np.tanh(x @ P[0] + P[1]); drop = ((rng.random(h.shape) > .35) / .65).astype(np.float32); hd = h * drop; z = hd @ P[2] + P[3]
            p = np.exp(z - z.max(1, keepdims=True)); p /= p.sum(1, keepdims=True); g = p; g[np.arange(N), yi[pick]] -= .92; g -= .08 / C; g /= N
            gh = (g @ P[2].T) * drop * (1 - h * h); gx = gh @ P[0].T / np.sqrt(n)[:, None]; ge = (P[4] - E0) * PULL; np.add.at(ge, flat, gx[row])
            for k, d in enumerate([x.T @ gh + 1e-4 * P[0], gh.sum(0), hd.T @ g + 1e-4 * P[2], g.sum(0), ge]):
                m[k] = .9 * m[k] + .1 * d; v[k] = .999 * v[k] + .001 * d * d
                P[k] = P[k] - (.004 if k < 4 else .002) * min(1, 1.6 * (1 - t / STEPS) + .02) * (m[k] / (1 - .9 ** t)) / (np.sqrt(v[k] / (1 - .999 ** t)) + 1e-8)
        return P
    def test(P, name):
        ok = top3 = 0; miss = []
        for s, want in held.items():
            o = [classes[i] for i in np.argsort(-out(P, [ids(s)])[0])[:3]]; w = want.split("|"); ok += o[0] in w; top3 += any(x in w for x in o)
            if o[0] not in w: miss.append((s, want, o))
        print(f"{name}: sentences it never saw: first {ok}/{len(held)}, in the first three {top3}/{len(held)}", flush=True); return miss
    yi = np.array([classes.index(k) for k in Y]); L = [ids(s) for s in X]; keep = [i for i, l in enumerate(L) if l]; L = [L[i] for i in keep]; yi = yi[keep]
    P = fit(L, yi, 1); miss = test(P, "net")
    if "--show" in sys.argv: [print("  ", *x) for x in miss]
    q = []; scale = []
    for p in P: s = float(np.abs(p).max()); scale.append(s / 127); q.append(np.round(p / s * 127).astype(np.int8))
    Q = [a.astype(np.float32) * s for a, s in zip(q, scale)]; test(Q, "as shipped")
    folder = ROOT / "public/ask"; folder.mkdir(exist_ok=True)
    (folder / "net.bin").write_bytes(b"".join(a.tobytes() for a in q))
    (folder / "net.json").write_text(json.dumps({"dim": DIM, "hid": HID, "scale": scale, "classes": classes, "words": " ".join(vocab)}, separators=(",", ":")))
    # the phone must get the same numbers: tests/unit/net.test.ts compares
    (ROOT / "tests/unit/net-same.json").write_text(json.dumps({s: [classes[i] for i in np.argsort(-out(Q, [ids(s)])[0])[:3]] for s in held}, indent=0))
    print(len(vocab), "words,", len(classes), "situations,", len(X), "sentences (ours four times),", (folder / "net.bin").stat().st_size // 1024, "KB +", (folder / "net.json").stat().st_size // 1024, "KB")
DIM, HID, STEPS, TOP, PULL = 48, 96, 3000, 7000, 2e-4
if __name__ == "__main__": main(sys.argv[1])
