#!/usr/bin/env python3
"""depth.py: how far away each part of a film picture is, and where its people are, so the player can move through it.

    python3 tools/watch/depth.py <models dir> <pictures dir> <out dir> [key...]
Writes <out>/<key>.webp: nearness on top, people below; and <out>/heads.json: the first head (x, y), then the box round everyone (x0, y0, x1, y1).
Models (free, run on this machine): MiDaS v2.1 `midas.onnx`, U2-Net human `human.onnx`, IS-Net `isnet.onnx`. Pictures never leave it.
"""
import json, os, sys
import cv2, numpy as np, onnxruntime as ort

models, src, out, *keys = sys.argv[1:]
os.makedirs(out, exist_ok=True)
keys = keys or sorted(f[:-5] for f in os.listdir(src))
opt = ort.SessionOptions(); opt.intra_op_num_threads = 4
net = {k: ort.InferenceSession(f'{models}/{k}.onnx', opt) for k in ('midas', 'human', 'isnet')}
run = lambda k, x: net[k].run(None, {net[k].get_inputs()[0].name: x.transpose(2, 0, 1)[None].astype(np.float32)})[0].squeeze()
unit = lambda a: (a - a.min()) / max(1e-6, a.max() - a.min())
M, D = np.array([.485, .456, .406]), np.array([.229, .224, .225])
hp = f'{out}/heads.json'; heads = json.load(open(hp)) if os.path.exists(hp) else {}
W, H = 540, 670
for k in keys:
    if os.path.exists(f'{out}/{k}.webp') and k in heads: continue
    im = cv2.cvtColor(cv2.imread(f'{src}/{k}.webp'), cv2.COLOR_BGR2RGB) / 255.
    fit = lambda n: cv2.resize(im, (n, n), interpolation=cv2.INTER_AREA)
    near = cv2.resize(unit(run('midas', (fit(384) - M) / D)), (W, H), interpolation=cv2.INTER_CUBIC)
    who = cv2.resize(np.clip(run('human', (fit(320) - M) / D), 0, 1), (W, H))
    edge = cv2.resize(np.clip(run('isnet', fit(1024) - .5), 0, 1), (W, H))
    who = np.where(cv2.dilate((who > .5).astype(np.uint8), np.ones((9, 9))) > 0, np.maximum(who, edge) if (who * edge).sum() < .6 * who.sum() else edge, 0)
    who = np.clip((who - .35) / .4, 0, 1)
    near = cv2.GaussianBlur(cv2.dilate(near, np.ones((7, 7))), (0, 0), 2.5)  # spread the near edge outward: it tears less when it moves
    cv2.imwrite(f'{out}/{k}.webp', (np.vstack([unit(near), who]) * 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 82])
    n, lab, st, _ = cv2.connectedComponentsWithStats((who > .5).astype(np.uint8))
    x = y = None
    if n > 1:
        b = 1 + int(np.argmax(st[1:, 4])); ys, xs = np.where(lab == b); top = ys.min(); band = ys < top + .09 * H
        x, y = float(xs[band].mean() / W), float((top + .055 * H) / H)
    box = [.2, .1, .8, .6]
    if n > 1:
        big = np.isin(lab, [i for i in range(1, n) if st[i, 4] > .08 * st[1:, 4].max()]); big[int(.68 * H):] = False
        ys, xs = np.where(big); box = [xs.min() / W, ys.min() / H, xs.max() / W, ys.max() / H] if len(ys) else box
    heads[k] = [round(float(v), 3) for v in ([x, y] if n > 1 else [.5, .35]) + box]
    json.dump(heads, open(hp, 'w'), separators=(',', ':'))
