#!/usr/bin/env python3
"""mix.py: more outfits from photographs we already have. No model, no cost.

Every photograph of the fitting room (tools/art/fitting.py) is the same person on the same canvas, so a jacket from one can go over
the top from another, a trouser leg over other shoes, and plain cloth can be dyed.   python3 tools/art/mix.py [key,…] → public/dress/fit/
"""
import os, sys
import cv2, numpy as np
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); FIT = f'{ROOT}/public/dress/fit'
Y, X = np.mgrid[0:1376, 0:507]
CUT = f'{ROOT}/tools/art/next'  # photographs that are only an ingredient
load = lambda k: np.asarray(Image.open(f'{CUT}/{k}.webp' if os.path.exists(f'{CUT}/{k}.webp') else f'{FIT}/{k}.webp').convert('RGBA')).astype(np.float32) / 255
rgb = lambda a: (a[..., 0] * 255, a[..., 1] * 255, a[..., 2] * 255)
soft = lambda m, s=.8: cv2.GaussianBlur(m.astype(np.float32), (0, 0), s)
grow = lambda m, n: cv2.dilate(m.astype(np.uint8), np.ones((n, n))) > 0
close = lambda m, n: cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((n, n))) > 0
opened = lambda m, n: cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, np.ones((n, n))) > 0
def only(a, m): a = a.copy(); a[..., 3] *= m; return a
def over(top, low):
    ta, la = top[..., 3:], low[..., 3:]; a = ta + la * (1 - ta)
    return np.concatenate([(top[..., :3] * ta + low[..., :3] * la * (1 - ta)) / np.maximum(a, 1e-4), a], 2)
def biggest(m, least=900):
    n, lab, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8)); return np.isin(lab, [i for i in range(1, n) if st[i, 4] > least])
def dye(a, m, color, light=1.0):
    """Plain cloth in another color: the folds stay."""
    v = a[..., :3].mean(2); mid = np.median(v[(m > .5) & (a[..., 3] > .9)]); c = np.array(color, np.float32) / 255
    shade = np.clip((v / mid)[..., None] * light, 0, 1.6); to = c * shade; b = a.copy()
    b[..., :3] = a[..., :3] * (1 - m[..., None]) + np.clip(to, 0, 1) * m[..., None]; return b
def poly(pts, x0=60, y0=240, z=1.6):
    m = np.zeros((1376, 507), np.uint8); cv2.fillPoly(m, [np.array([(x0 + x / z, y0 + y / z) for x, y in pts], np.int32)], 1); return m > 0

# ---- the openings: where the top shows inside a jacket ----
def opening(photo, cloth, x=(165, 340), y=(262, 600)):
    """Not the jacket, not hair: the top and the skin of the neck."""
    r, g, b = rgb(photo); m = (photo[..., 3] > .5) & ~cloth & (np.maximum(np.maximum(r, g), b) > 74) & (X > x[0]) & (X < x[1]) & (Y > y[0]) & (Y < y[1])
    return grow(biggest(close(opened(m, 3), 9)), 3)
def under(photo, hole, top, dress=None):
    """The jacket over another top. dress: where the cloth of a dress is, which also shows below."""
    w = grow(hole, 5) if dress is None else grow(hole, 5) | (Y > 640) | (dress & (Y > 560))
    return over(only(photo, 1 - soft(hole)), only(top, soft(w, .6)))
green = lambda a: (lambda r, g, b: opened((g > r + 7) & (g > b + 3) & (a[..., 3] > .3), 3))(*rgb(a))
wine = lambda a: (lambda r, g, b: opened((r > g + 14) & (r - b > 4) & (r < 150) & (g < 75) & (a[..., 3] > .3), 3))(*rgb(a))
blue = lambda a: (lambda r, g, b: close((b > r + 14) & (b > g + 8), 5))(*rgb(a))
TWEED = poly([(262, 30), (222, 92), (219, 150), (240, 182), (266, 180), (235, 290), (207, 430), (180, 555), (150, 668), (150, 720), (482, 720), (482, 668), (455, 545), (432, 425), (404, 250), (386, 168), (411, 165), (432, 120), (425, 88), (382, 30)]) | \
    poly([(52, 650), (150, 666), (150, 910), (40, 910)]) | poly([(512, 666), (583, 648), (592, 780), (590, 910), (485, 910), (482, 672)])
def ivory(a):
    r, g, b = rgb(a); hi = np.maximum(r, 1); s = (r - b) / hi
    m = (a[..., 3] > .3) & (Y > 262) & (s > .012) & (s < .25) & (r - g < .115 * hi) & (r > 105)
    return soft(biggest(close(opened(m, 3), 7), 300))
CORAL = (205, 92, 80)
SKIN = poly([(258, 40), (388, 40), (392, 112), (345, 190), (318, 238), (296, 196), (268, 138)])
NECK = (X > 224) & (X < 299) & (Y > 262) & (Y < 322)

def women_up(l, t):
    if (l, t) == ('none', 'coral-blouse'):
        a = load('women-up-none-ivory-blouse'); r, g, b = rgb(a); hi = np.maximum(r, 1)
        skin = opened((r - g > .115 * hi) & (r > 90), 3) | (Y > 727); v = SKIN & (r - b > .2 * hi) & (r - g > .07 * hi); v = biggest(opened(close(v, 5), 7), 300)
        return dye(a, soft((a[..., 3] > .05) & (Y > 262) & (np.maximum(r, b) > 78) & ~(skin & ~SKIN) & ~v & (g > 62)), CORAL)
    if t == 'coral-blouse': top = women_up('none', t); d = None
    else:
        top = load('women-up-none-' + t); cloth = {'dress': green, 'wrap-dress': wine}.get(t); d = close(cloth(top), 9) if cloth else None
    if l == 'cobalt-blazer': 
        a = load('women-up-cobalt-blazer-ivory-blouse'); q, g, b = rgb(a); torn = (Y > 575) & (np.maximum(np.maximum(q, g), b) < 80) & ~grow(blue(a), 3) & (X > 170) & (X < 340)
        return under(only(a, 1 - soft(torn)), grow(opening(a, blue(a)), 3), top, d)
    if l == 'tweed-jacket':
        a = load('women-up-tweed-jacket-print-blouse'); r, g, b = rgb(a); a[..., 1] = np.where(~TWEED & (Y > 330), np.minimum(g, (r + b) / 2 + 2), g) / 255
        return under(a, TWEED, top, d)
    if l in ('black-blazer', 'suit-jacket'):  # dark cloth: against ivory it is easy to see
        a = load(f'women-up-{l}-ivory-blouse'); q, g, b = rgb(a); torn = (Y > 592) & (X > 170) & (X < 340) & (np.maximum(q, g) > 62) & (abs(q - b) < 22)
        return under(only(a, 1 - soft(grow(torn, 3))), grow(soft(opening(a, np.maximum(q, g) < 84), 2) > .5, 3), top, d)
    a = load(f'women-up-{l}-dress'); q, g, b = rgb(a); ok = green(a); dark = (g >= q + 2) & (g > b - 2) & (g < 60) & grow(ok, 9); hole = grow(soft(close(ok | dark, 9), 2.2) > .5, 5) & (Y > 280)
    if d is None: hole |= NECK & (np.maximum(q, g) > 74)
    return over(only(a, 1 - soft(hole)), only(top, soft(grow(hole, 5) & (Y < 640) | (d is not None) & (Y > 560), .6)))

# ---- trousers, skirts and shoes ----
def sides(a, y0, y1):
    """The hands were cut out of the cloth at the hips: draw the sides straight and fill in."""
    m = a[..., 3] > .5; ends = lambda y: np.array([np.where(m[y - 4:y + 4].any(0))[0][[0, -1]]]).ravel(); (l0, r0), (l1, r1) = ends(y0), ends(y1); k = np.clip((Y - y0) / (y1 - y0), 0, 1)
    want = (Y >= y0) & (Y <= y1) & (X > l0 + (l1 - l0) * k) & (X < r0 + (r1 - r0) * k); gap = want & ((X < l0 + (l1 - l0) * k + 60) | (X > r0 + (r1 - r0) * k - 60)) & ~cv2.erode(m.astype(np.uint8), np.ones((5, 5))).astype(bool)
    im = cv2.inpaint((a[..., :3] * 255).astype(np.uint8), gap.astype(np.uint8), 4, cv2.INPAINT_TELEA) / 255.; k = soft(gap); out = np.dstack([a[..., :3] * (1 - k[..., None]) + im * k[..., None], np.maximum(a[..., 3], k)]); out[..., 3] *= ~((Y >= y0) & (Y <= y1) & ~grow(want, 3)); return out.astype(np.float32)
def higher(a, y, by, y1):
    """Trousers that sit low in the photograph: stretched up to the waist."""
    src = np.where(Y < y1, y + (Y - (y - by)) * (y1 - y) / (y1 - y + by), Y).astype(np.float32); p = a.copy(); p[..., :3] *= p[..., 3:]; o = cv2.remap(p, X.astype(np.float32), src, cv2.INTER_LINEAR); o[..., 3] *= Y >= y - by; o[..., :3] /= np.maximum(o[..., 3:], 1e-3); return np.clip(o, 0, 1)
def mend(a):
    """Small holes between the pleats."""
    m = a[..., 3] > .5; gap = close(m, 25) & ~m & (Y > 700) & (Y < 1150) & (X > 200) & (X < 310); im = cv2.inpaint((a[..., :3] * 255).astype(np.uint8), grow(gap, 5).astype(np.uint8), 5, cv2.INPAINT_TELEA) / 255.
    k = soft(grow(gap, 5)); return np.dstack([a[..., :3] * (1 - k[..., None]) + im * k[..., None], np.maximum(a[..., 3], k)]).astype(np.float32)
def cloth_of(b):
    """→ the trousers or the skirt alone"""
    if b == 'pleated-skirt': a = load('women-low-pleated-skirt-red-pumps'); r, g, bl = rgb(a); m = close((r > bl + 22) & (r > g * 1.28) & (Y < 1182), 13) & ((Y < 1150) | (r > g * 1.45)); return sides(mend(only(a, soft(biggest(m), .6))), 640, 850)
    if b == 'wide-trousers': a = load('women-low-wide-trousers-leopard-flats'); r, g, bl = rgb(a); m = close((r - bl < .24 * r) & (r - g < .1 * r) & (r > 100) & (Y < 1262) & ~((r - bl < .045 * r) & (Y > 680) & (abs(X - 253) < 45)), 7) & ~((r - bl < .045 * r) & (Y > 680) & (abs(X - 253) < 30)); m &= (cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, np.ones((1, 15))) > 0) | (Y < 690) | (abs(X - 253) > 45); return higher(sides(only(a, soft(biggest(m, 4000), .6)), 650, 850), 608, 34, 720)
    a = load(f'women-low-{b}-loafers'); r, g, bl = rgb(a); m = (Y < 1190) | ((r - bl < 22) & (Y < 1262)); return only(a, soft(biggest(close(m & (a[..., 3] > .3), 5), 4000), .6))
def leopard(a):
    """The pointed flats, in another skin."""
    r, g, b = rgb(a); m = close((np.maximum(r, g) < 105) & (a[..., 3] > .3) & (Y > 1225), 5); src = load('women-low-wide-trousers-leopard-flats')[..., :3]
    bit = src[1284:1308, 192:226]; bit = np.concatenate([bit, bit[:, ::-1]], 1); tile = np.tile(np.concatenate([bit, bit[::-1]], 0), (40, 10, 1))[:1376, :507]
    v = a[..., :3].mean(2); lit = np.clip(.62 + v * 1.5, 0, 1.25)[..., None]; k = soft(m, .7)[..., None]; out = a.copy(); out[..., :3] = a[..., :3] * (1 - k) + np.clip(tile * lit, 0, 1) * k; return out
def women_low(b, s):
    legs = b in ('legs', 'midi-skirt', 'pleated-skirt')
    if s == 'leopard-flats' and legs: return leopard(women_low(b, 'flats') if b == 'pleated-skirt' else load(f'women-low-{b}-flats'))
    if s == 'red-pumps' and b == 'pleated-skirt': return over(cloth_of(b), only(load('women-low-pleated-skirt-red-pumps'), Y > 1150))
    if s == 'red-pumps' and legs:
        feet, a = load('women-low-pleated-skirt-red-pumps'), load(f'women-low-{b}-flats'); r, g, bl = rgb(feet); k = np.clip((Y - 1186) / 14, 0, 1)
        skin = (r > 120) & (Y > 1186); a2 = a.copy(); here = (a[..., 3] > .9) & (Y > 1150) & (Y < 1200); there = (feet[..., 3] > .9) & skin & (Y < 1225)
        gain = np.median(a[here][:, :3], 0) / np.median(feet[there][:, :3], 0); m = soft(skin, 1)[..., None]; feet = feet.copy(); feet[..., :3] = np.clip(feet[..., :3] * (1 - m + m * gain), 0, 1)
        A = a2[..., 3:] * (1 - k[..., None]); B = feet[..., 3:] * k[..., None]; al = A + B; return np.concatenate([(a2[..., :3] * A + feet[..., :3] * B) / np.maximum(al, 1e-4), al], 2)
    if s == 'red-pumps': foot = only(load('women-low-pleated-skirt-red-pumps'), Y > 1190)
    elif s == 'leopard-flats': foot = only(load('women-low-wide-trousers-leopard-flats'), Y > 1236); c = cloth_of('wide-trousers')[..., 3]; foot[..., 3] *= 1 - c; foot = over(foot, only(load('women-low-midi-skirt-flats'), (Y > 1215) & (Y < 1256) & (rgb(load('women-low-midi-skirt-flats'))[0] > 120)))
    else:
        a = load(f'women-low-{"midi-skirt" if legs else "black-trousers"}-{s}'); r = rgb(a)[0]
        foot = only(a, Y > 1124) if legs else only(a, (Y > (1240 if s == 'flats' else 1232)) | ((Y > 1210) & (r > 90)))
    return over(cloth_of(b), foot)

# ---- the men ----
def neck(a, x=(160, 345)):
    """White or blue shirt and the skin of the neck, inside a jacket."""
    r, g, b = rgb(a); hi = np.maximum(np.maximum(r, g), b); shirt = (hi > 150) & ((hi - np.minimum(np.minimum(r, g), b) < 45) | (b > r + 6)); skin = (r > g * 1.18) & (r > 100) & (Y < 372) & (Y > 268) & (X > 205) & (X < 300)
    return shirt, skin
def hole(a, y1=640):
    s, k = neck(a); m = (s | k) & (a[..., 3] > .5) & (Y > 268) & (Y < y1) & (X > 180) & (X < 325); return grow(biggest(close(opened(m, 2), 9)), 3)
def men_up(l, t):
    top = load('men-up-none-' + t)
    photo = {'quarter-zip': 'blue-shirt', 'check-coat': 'white-shirt'}.get(l, 'band-shirt'); a = load(f'men-up-{l}-{photo}')
    m = hole(a, {'quarter-zip': 420, 'sweater': 330}.get(l, 640)); m = grow(m, 5) if l == 'check-coat' else m; out = under(a, m, top)
    if t == 'stripe-shirt': s, _ = neck(a); cuff = soft(opened(s & (Y > 660), 2)); out = dye(out, cuff, (214, 176, 186)) if (cuff > .5).any() else out
    elif l == 'quarter-zip':
        s, _ = neck(a); cuff = soft(grow(opened(s & (Y > 660), 2), 3)); out = dye(out, cuff, (30, 58, 48) if t == 'polo' else (222, 223, 226))
    return out
def men_low(b, s):
    if b in ('navy-trousers', 'olive-chinos'):
        a = load(f'men-low-{"gray-trousers" if b[0] == "n" else "chinos"}-{s}'); r, g, bl = rgb(a); hi = np.maximum(np.maximum(r, g), bl)
        m = (hi - np.minimum(np.minimum(r, g), bl) < (34 if b[0] == 'n' else 46)) & (a[..., 3] > .2) & (Y < 1222) & (hi < 190 if b[0] == 'n' else (hi > 70) & (hi - bl > 9)) & (Y > (0 if b[0] == 'n' else 664)); m = biggest(close(opened(m, 3), 5), 3000)
        return dye(a, soft(m), (33, 41, 66) if b[0] == 'n' else (86, 88, 58))
    a = load(f'men-low-{b}-loafers'); r, g, bl = rgb(a); m = biggest(close(((Y < 1180) | (r - bl < 16)) & (Y < 1232) & (a[..., 3] > .3), 5), 4000)
    return over(only(a, soft(m, .6)), only(load('men-low-chinos-suede-boots'), (Y > 1196) & ((rgb(load('men-low-chinos-suede-boots'))[0] - rgb(load('men-low-chinos-suede-boots'))[2] > 38) | (Y > 1208))))


def tidy(a):
    """The grey of the studio, caught in the hair."""
    r, g, b = rgb(a); hi, lo = np.maximum(np.maximum(r, g), b), np.minimum(np.minimum(r, g), b); flat = (hi - lo < 18) & (a[..., 3] > .02); v = a[..., 3] < .02
    m = flat & (hi > 90) & (hi < 222) & (Y > 200) & (Y < 306) & ((X > 330) | (X < 178)); by = grow(v, 21)
    return only(a, 1 - soft(grow(m & by & ~opened(m, 25), 3)))


def need():
    import json
    G = json.load(open(f'{ROOT}/data/dress/guide.json'))
    for w in ('women', 'men'):
        of = lambda s: [p['id'] for p in G[w]['pieces'] if p['slot'] == s]
        for l in ['none'] + of('layer'):
            for t in of('top'): yield f'{w}-up-{l}-{t}', (women_up if w == 'women' else men_up), l, t
        for b in of('bottom') + (['legs'] if w == 'women' else []):
            for s in of('shoes'): yield f'{w}-low-{b}-{s}', (women_low if w == 'women' else men_low), b, s
if __name__ == '__main__':
    want = sys.argv[1].split(',') if len(sys.argv) > 1 else None
    for key, f, a, b in list(need()):
        if (key in want) if want else not os.path.exists(f'{FIT}/{key}.webp'):
            im = f(a, b)
            Image.fromarray((np.clip(tidy(im) if '-up-' in key and key[0] == 'w' else im, 0, 1) * 255).round().astype(np.uint8)).save(f'{FIT}/{key}.webp', quality=84, method=6, alpha_quality=90); print(key, flush=True)
