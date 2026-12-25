#!/usr/bin/env python3
"""fitting.py: the fitting room of the styling guide. One person per side, standing still, dressed again and again.

The upper half (jacket and top) and the lower half (bottom and shoes) are photographed apart, over plain green trousers, and
stacked by the app: 20 uppers and 16 lowers make every outfit. The clothes sent along are the ones in public/dress/wear.
    NB_MODELS=… python3 tools/art/fitting.py draw [key,key]   → tools/art/raw/fit/<key>.png
Keys: <who>-base, <who>-up-<layer|none>-<top>, <who>-low-<bottom|legs>-<shoes>
"""
import base64, concurrent.futures as cf, io, json, os, sys, time, urllib.request
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..'); RAW = os.path.join(HERE, 'raw', 'fit')
G = json.load(open(f'{ROOT}/data/dress/guide.json')); NAME = {w: {p['id']: p['name'].lower() for p in G[w]['pieces']} for w in ('men', 'women')}
of = lambda w, s: [p['id'] for p in G[w]['pieces'] if p['slot'] == s]
STILL = "Photograph 1 is the master. Keep it exactly: the same person, face, hair, expression, body, pose, hands, camera, framing, scale, light and plain grey background, pixel for pixel in the same place. Change ONLY the clothes named here. "
GREEN = "flat, evenly lit, pure bright chroma-green (#00E000)"
NO = " Hyper-realistic studio photograph, true cloth texture, natural folds, clothes that fit well. No text, no logos. One single photograph, not a collage; never show the product pictures themselves."
BASE = {
 'men': f"Make a new full-length studio photograph of the person in the attached photograph, same face, hair, beard and build. He stands straight, square to the camera, feet a little apart, arms hanging a little away from the body so that both hands are clear of the thighs, relaxed and quietly confident, a hint of a smile. He wears a plain fitted white crew-neck T-shirt tucked in, {GREEN} straight trousers and {GREEN} plain shoes. Plain seamless light-grey background, soft even light. The whole body from hair to shoes in frame, filling the height, a little space above and below." + NO,
 'women': f"Make a new full-length studio photograph of the person in the attached photograph, same face, hair and build. She stands straight, square to the camera, feet a little apart, arms hanging a little away from the body so that both hands are clear of the thighs, relaxed and quietly confident, a hint of a smile. She wears a plain fitted white crew-neck T-shirt tucked in, {GREEN} straight trousers and {GREEN} plain flat shoes. Plain seamless light-grey background, soft even light. The whole body from hair to shoes in frame, filling the height, a little space above and below." + NO,
}
HOW = {'sweater': 'worn over it, the shirt collar out, no shirt tail showing', 'overshirt': 'worn open over it', 'navy-blazer': 'worn over it, one button closed', 'suit-jacket': 'worn over it, one button closed',
       'cardigan': 'worn open over it', 'camel-blazer': 'worn open over it', 'black-blazer': 'worn open over it', 'cobalt-blazer': 'worn open over it', 'tweed-jacket': 'worn open over it', 'suede-jacket': 'worn open over it',
       'check-coat': 'worn over it, one button closed', 'quarter-zip': 'worn over it, the shirt collar out, the zip a little open, no shirt tail showing'}
EXTRA = {'scarf': 'the silk scarf of photograph 2, folded and knotted softly around the neck, its ends short, on top of the T-shirt', 'necklace': 'the bold, thick gold chain necklace of photograph 2, its links as wide as a finger, around the neck, lying on the T-shirt just below the collarbone', 'bag': 'the bag of photograph 2, held by its handles in the hand on the LEFT side of the picture, hanging straight down beside the leg'}


def job(key):
    """→ prompt, pictures sent along"""
    w, kind, *rest = key.split('-', 2)
    if kind == 'base': return BASE[w], [f'{ROOT}/public/dress/fit-{w}.webp']
    wear = lambda p: f'{ROOT}/public/dress/wear/{w}-{p}.webp'
    ids = lambda s: next((a, b) for a in s[0] for b in s[1] if f'{a}-{b}' == rest[0])
    if kind == 'low':
        b, sh = ids((of(w, 'bottom') + ['legs'], of(w, 'shoes')))
        if b == 'legs': return STILL + f"Take away the green trousers and shoes. The legs are in sheer natural stockings from well above the knee down to the feet, and on the feet the {NAME[w][sh]} of photograph 2. The skirt is plain, straight and {GREEN}, and its hem is a hand's width above the knee." + NO, [wear(sh)]
        belt = f" with a plain {'black' if sh == 'oxfords' else 'brown'} leather belt" if w == 'men' else ''
        return STILL + f"In place of the green trousers: the {NAME[w][b]} of photograph 2{belt}, full length, waistband visible. In place of the green shoes: the {NAME[w][sh]} of photograph 3, seen from the front on the feet. The white T-shirt stays, tucked in." + NO, [wear(b), wear(sh)]
    if kind == 'x': return STILL + f"Add one thing and change nothing else: {EXTRA[rest[0]]}. The green trousers, green shoes and white T-shirt stay." + NO, [wear(rest[0])]
    l, t = ids((['none'] + of(w, 'layer'), of(w, 'top')))
    top = f"the {NAME[w][t]} of photograph 2"
    tail = f" The {GREEN} trousers and shoes stay exactly as they are, evenly green, no shadow colour change."
    if t.endswith('dress'): top, tail = top + ", worn as a dress to the knee, long sleeves", f" Below the hem of the dress the legs and shoes stay {GREEN}, as tight green stockings."
    tuck = '' if t in ('polo', 'tee', 'striped-knit', 'dress', 'wrap-dress') else ', tucked in' if t in ('turtleneck', 'silk-stand') else ', tucked in, collar open'
    return STILL + f"In place of the white T-shirt: {top}{tuck}." + (f" And the {NAME[w][l]} of photograph 3, {HOW.get(l, 'worn over it')}." if l != 'none' else ' No jacket.') + tail + NO, [wear(t)] + ([wear(l)] if l != 'none' else [])


def draw(key):
    text, pics = job(key); why = ''
    if '-base' not in key: pics = [f"{RAW}/{key.split('-')[0]}-base.png"] + pics
    parts = []
    for p in pics:
        b = io.BytesIO(); Image.open(p).convert('RGB').save(b, 'PNG'); parts.append({'inlineData': {'mimeType': 'image/png', 'data': base64.b64encode(b.getvalue()).decode()}})
    for n, model in enumerate(os.environ['NB_MODELS'].split(',') * 3):
        body = {'contents': [{'parts': parts + [{'text': text}]}], 'generationConfig': {'responseModalities': ['IMAGE'], 'imageConfig': {'aspectRatio': '9:16'}}}
        r = urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent', data=json.dumps(body).encode(),
                                   headers={'Content-Type': 'application/json', 'x-goog-api-key': open(os.environ.get('GKEY_FILE', '/root/.gkey')).read().strip()})
        try:
            got = json.load(urllib.request.urlopen(r, timeout=100))['candidates'][0]['content']['parts']
            open(f'{RAW}/{key}.png', 'wb').write(base64.b64decode(next(p['inlineData']['data'] for p in got if 'inlineData' in p))); return f'{key}: ok'
        except Exception as e:
            why = str(e)[:120]; time.sleep(2 * n)
    return f'{key}: FAILED {why}'


def every(w):
    ups = [f'{w}-up-{l}-{t}' for l in ['none'] + of(w, 'layer') for t in of(w, 'top')]
    return [f'{w}-base'] + ups + [f'{w}-low-{b}-{s}' for b in of(w, 'bottom') + (['legs'] if w == 'women' else []) for s in of(w, 'shoes')] + [f"{w}-x-{x['id']}" for x in G[w]['extras']]


if __name__ == '__main__' and sys.argv[1] == 'draw':
    os.makedirs(RAW, exist_ok=True)
    keys = sys.argv[2].split(',') if len(sys.argv) > 2 else [k for w in ('men', 'women') for k in every(w) if not os.path.exists(f'{ROOT}/public/dress/fit/{k}.webp') and not os.path.exists(f'{RAW}/{k}.png')]
    with cf.ThreadPoolExecutor(10) as ex:
        for wave in ([k for k in keys if k.endswith('-base')], [k for k in keys if not k.endswith('-base')]):
            for line in ex.map(draw, wave): print(line, flush=True)


def cut(models, keys):
    """Cuts the person out, and each half from the green: public/dress/fit/<who>-{up,low}-….webp, all on one canvas so that they stack."""
    import cv2, numpy as np, onnxruntime as ort
    opt = ort.SessionOptions(); opt.intra_op_num_threads = 3
    isnet, human = (ort.InferenceSession(f'{models}/{m}.onnx', opt) for m in ('isnet', 'human'))
    run = lambda n, x: n.run(None, {n.get_inputs()[0].name: x.transpose(2, 0, 1)[None].astype(np.float32)})[0].squeeze()
    out = f'{ROOT}/public/dress/fit'; os.makedirs(out, exist_ok=True)
    base = {}
    for w in ('men', 'women'): base[w] = cv2.imread(f'{RAW}/{w}-base.png')
    box = {}
    def person(im):
        h, w = im.shape[:2]; rgb = cv2.cvtColor(im, cv2.COLOR_BGR2RGB) / 255.
        # the figure is tall: look at it in two overlapping squares, so that the edges are fine
        a = np.zeros((h, w), np.float32); s = int(h * .62)
        for y0 in (0, h - s):
            pad = np.full((s, max(s, w), 3), rgb[5, 5], np.float32); x0 = (pad.shape[1] - w) // 2; pad[:, x0:x0 + w] = rgb[y0:y0 + s]
            m = np.clip(run(isnet, cv2.resize(pad, (1024, 1024), interpolation=cv2.INTER_AREA) - .5), 0, 1)
            m = cv2.resize(m, (pad.shape[1], s))[:, x0:x0 + w]; a[y0:y0 + s] = np.maximum(a[y0:y0 + s], m)
        return np.clip((a - .42) / .5, 0, 1)
    def register(im, ref, low):
        """Small shifts between photographs: line the head up (and for the lower half, the feet stay where they fall)."""
        g = lambda x: cv2.cvtColor(x, cv2.COLOR_BGR2GRAY)[:int(x.shape[0] * .21)].astype(np.float32)
        M = np.eye(2, 3, dtype=np.float32)
        try: c, M = cv2.findTransformECC(g(ref), g(im), M, cv2.MOTION_EUCLIDEAN, (3, 60, 1e-5), None, 5)
        except cv2.error: return im, 0
        return cv2.warpAffine(im, M, (ref.shape[1], ref.shape[0]), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE), float(np.hypot(M[0, 2], M[1, 2]))
    for key in keys:
        w, kind, _ = key.split('-', 2); im = cv2.imread(f'{RAW}/{key}.png'); im = cv2.resize(im, base[w].shape[1::-1])
        im, moved = register(im, base[w], kind == 'low'); a = person(im); H, W = a.shape
        hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV); b, g, r = [im[..., i].astype(np.float32) for i in range(3)]
        over = g - np.maximum(r, b); green = np.clip((over - 26) / 38, 0, 1) * (hsv[..., 1] > 110)
        if kind == 'x':
            # only what is new against the base photograph: the thing itself, and the hand that holds it
            ref = cv2.GaussianBlur(base[w], (0, 0), 1.2).astype(np.float32); d = np.abs(cv2.GaussianBlur(im, (0, 0), 1.2).astype(np.float32) - ref).max(2)
            m = (d > 26).astype(np.uint8); m = cv2.morphologyEx(cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3))), cv2.MORPH_CLOSE, np.ones((9, 9)))
            m[:int(H * .17)] = 0; n, lab, st, _ = cv2.connectedComponentsWithStats(m); big = 1 + int(np.argmax(st[1:, 4])); m = (lab == big).astype(np.uint8)
            a = cv2.GaussianBlur(cv2.erode(m, np.ones((3, 3))).astype(np.float32), (0, 0), .8) * (1 - green)
        elif kind == 'up':
            dress = key.endswith('dress'); z = 9 if dress else 5; green = cv2.GaussianBlur(cv2.dilate(green.astype(np.float32), np.ones((z, z))), (0, 0), .9)
            a = a * (1 - green); by = (cv2.dilate(green, np.ones((41, 41))) > .1) & (not dress); im[..., 1] = np.where(by, np.minimum(g, (r + b) / 2 + 4), g).clip(0, 255).astype(np.uint8)  # no green light on the cloth beside it
            n, lab, st, _ = cv2.connectedComponentsWithStats((a > .4).astype(np.uint8))
            keep = np.isin(lab, [i for i in range(1, n) if st[i, 4] > 900 and st[i, 1] < H * .62]); a *= cv2.dilate(keep.astype(np.uint8), np.ones((3, 3)))
            a[int(H * .72):] = 0
        else:
            # from the waistband down: the shirt, the arms and the hands belong to the upper half
            ref = base[w]; bb, bg, br = [ref[..., i].astype(np.float32) for i in range(3)]
            legs = ((bg - np.maximum(br, bb)) > 40).astype(np.uint8); legs = cv2.morphologyEx(legs, cv2.MORPH_CLOSE, np.ones((9, 9)))
            top = int(np.argmax(legs.sum(1) > W * .12)); grow = cv2.dilate(legs, np.ones((25, 45)))
            grow[:max(0, top - 10)] = 0; grow[int(H * .88):] = 1; hands = (a > .5) & (cv2.dilate(legs, np.ones((5, 5))) == 0); hands[int(H * .62):] = False
            skin = (hsv[..., 0] < 20) & (hsv[..., 1] > 55) & (r > 95) & (legs == 0); skin[int(H * .60):] = False
            a = a * grow * (1 - cv2.GaussianBlur(skin.astype(np.float32), (0, 0), 1.))
            a *= 1 - green
            tee = (hsv[..., 1] < 30) & (hsv[..., 2] > 205); tee[top + 16:] = False; a *= 1 - cv2.GaussianBlur(cv2.dilate(tee.astype(np.float32), np.ones((3, 3))), (0, 0), .8)
        # the grey of the studio, seen through the hair
        y = int(H * .2); v = hsv[..., 2].astype(np.float32); wall = float(np.median(v[:y, :20])); edge = cv2.erode((a > .5).astype(np.uint8), np.ones((37, 37))) == 0
        gap = edge & (hsv[..., 1] < 34) & (v < wall + 25); gap[y:] = False
        a = np.where(gap, a * np.clip((wall - 22 - v) / (wall - 90), 0, 1), a)
        rgba = np.dstack([im[..., ::-1], (a * 255).astype(np.uint8)]); x0, x1 = int(W * .17), int(W * .83)
        i = Image.fromarray(rgba[:, x0:x1]); i.save(f'{out}/{key}.webp', quality=84, method=6, alpha_quality=90)
        print(key, 'moved %.1f' % moved, os.path.getsize(f'{out}/{key}.webp') // 1024, 'KB', flush=True)


if __name__ == '__main__' and sys.argv[1] == 'cut':
    cut(sys.argv[2], sys.argv[3].split(',') if len(sys.argv) > 3 else [k for w in ('men', 'women') for k in every(w) if '-base' not in k and not os.path.exists(f'{ROOT}/public/dress/fit/{k}.webp')])
