"""Turn reviewed raw paintings (tools/art/raw/, gitignored) into what the app serves.

    python3 tools/art/process.py            # photos + the chosen mark
    MARK=mark-b python3 tools/art/process.py

Photos  → public/art/<name>.webp (1600 w) and <name>-sm.webp (800 w).
The mark → public/brand/mark.webp (256), app/icon.png (512), app/apple-icon.png (180),
           app/favicon.ico (16/32/48), public/brand/icon-{192,512}.png and a maskable 512.
Only look at the raw files first; this script never decides what is good enough.
"""
import os
import sys

import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
RAW = os.path.join(ROOT, 'tools/art/raw')
ART = os.path.join(ROOT, 'public/art')
BRAND = os.path.join(ROOT, 'public/brand')
APP = os.path.join(ROOT, 'app')
MARK = os.environ.get('MARK', 'mark-a')


def photos():
    os.makedirs(ART, exist_ok=True)
    done = []
    for f in sorted(os.listdir(RAW)):
        if not (f.startswith('photo-') and f.endswith('.png')):
            continue
        name = f[:-4]
        im = Image.open(os.path.join(RAW, f)).convert('RGB')
        for suffix, w in (('', 1600), ('-sm', 800)):
            h = round(im.height * w / im.width)
            im.resize((w, h), Image.LANCZOS).save(os.path.join(ART, f'{name}{suffix}.webp'), 'WEBP', quality=76, method=6)
        done.append(name)
    return done


def faces():
    """Portraits for the Daily: 4:5, one size (720 w)."""
    done = []
    for f in sorted(os.listdir(RAW)):
        if f.startswith('face-') and f.endswith('.png'):
            im = Image.open(os.path.join(RAW, f)).convert('RGB')
            im.resize((720, round(im.height * 720 / im.width)), Image.LANCZOS).save(os.path.join(ART, f[:-4] + '.webp'), 'WEBP', quality=74, method=6)
            done.append(f[:-4])
    return done


def trim(im):
    """Cut a white picture border, if the model painted one, then back to 4:5."""
    def white(box):
        return min(im.crop(box).convert('L').resize((40, 40), Image.BOX).getdata()) > 215
    l, t, r, b = 0, 0, im.width, im.height
    while l < im.width // 3 and white((l, t, l + 3, b)): l += 3
    while r > im.width * 2 // 3 and white((r - 3, t, r, b)): r -= 3
    while t < im.height // 3 and white((l, t, r, t + 3)): t += 3
    while b > im.height * 2 // 3 and white((l, b - 3, r, b)): b -= 3
    if (l, t, r, b) == (0, 0, im.width, im.height):
        return im
    l, t, r, b = l + 8, t + 8, r - 8, b - 8  # the soft edge of the border
    w, h = r - l, b - t
    if w * 5 > h * 4:
        cut = (w - h * 4 // 5) // 2; l, r = l + cut, r - cut
    else:
        b = t + w * 5 // 4
    return im.crop((l, t, r, b))


def scenes():
    """scene-<item>.webp: 900 px wide, 4:5, behind each lesson."""
    done = []
    for f in sorted(os.listdir(RAW)):
        if f.startswith('scene-') and f.endswith('.png'):
            im = trim(Image.open(os.path.join(RAW, f)).convert('RGB'))
            im.resize((900, round(im.height * 900 / im.width)), Image.LANCZOS).save(os.path.join(ART, f[:-4] + '.webp'), 'WEBP', quality=74, method=6)
            done.append(f[6:-4])
    return done


def mark_square(margin):
    """Crop the mark to what differs from the navy ground, then centre it on a navy square."""
    im = Image.open(os.path.join(RAW, MARK + '.png')).convert('RGB')
    px = im.load()
    w, h = im.size
    corners = [px[x, y] for x in (4, w - 5) for y in (4, h - 5)]
    ground = tuple(round(sum(c[i] for c in corners) / 4) for i in range(3))
    xs, ys = [], []
    for y in range(0, h, 2):
        for x in range(0, w, 2):
            r, g, b = px[x, y]
            if abs(r - ground[0]) + abs(g - ground[1]) + abs(b - ground[2]) > 60:
                xs.append(x)
                ys.append(y)
    if not xs:
        sys.exit(f'{MARK}: nothing found on the ground')
    box = (min(xs), min(ys), max(xs) + 2, max(ys) + 2)
    art = im.crop(box)
    side = round(max(art.size) * (1 + 2 * margin))
    sq = Image.new('RGB', (side, side), ground)  # the painting's own ground: no seam
    sq.paste(art, ((side - art.width) // 2, (side - art.height) // 2))
    return sq


def performance(im):
    """The painted navy, cobalt and brass, mapped to the app's black, volt and white."""
    a = np.asarray(im).astype(float)
    ground = a[2, 2]
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    blue = np.clip((b - ground[2] - 14) / 60, 0, 1) * (b > r + 12)  # how much route
    light = np.clip((g - 60) / 100, 0, 1)[..., None]                # its lit or shaded side
    brass = np.clip((r - ground[0] - 14) / 110, 0, 1) * (r >= b)
    out = np.array([10., 11., 13.]) * np.ones_like(a)
    route = np.array([112., 143., 20.]) * (1 - light) + np.array([212., 255., 63.]) * light
    out = out * (1 - blue[..., None]) + route * blue[..., None]
    out = out * (1 - brass[..., None]) + np.array([244., 245., 246.]) * brass[..., None]
    return Image.fromarray(out.round().astype('uint8'))


def brand():
    os.makedirs(BRAND, exist_ok=True)
    tight = performance(mark_square(0.14))
    loose = performance(mark_square(0.32))  # maskable: the safe zone is the inner 80% circle
    tight.resize((256, 256), Image.LANCZOS).save(os.path.join(BRAND, 'mark.webp'), 'WEBP', quality=90)
    for s in (192, 512):
        tight.resize((s, s), Image.LANCZOS).save(os.path.join(BRAND, f'icon-{s}.png'), optimize=True)
    loose.resize((512, 512), Image.LANCZOS).save(os.path.join(BRAND, 'icon-maskable-512.png'), optimize=True)
    tight.resize((512, 512), Image.LANCZOS).save(os.path.join(APP, 'icon.png'), optimize=True)
    tight.resize((180, 180), Image.LANCZOS).save(os.path.join(APP, 'apple-icon.png'), optimize=True)
    tight.convert('RGBA').save(os.path.join(APP, 'favicon.ico'), sizes=[(16, 16), (32, 32), (48, 48)])  # Next decodes RGBA only


if __name__ == '__main__':
    print('scenes:', ', '.join(scenes()))
    print('photos:', ', '.join(photos()))
    print('faces:', ', '.join(faces()))
    brand()
    print('brand:', MARK)
