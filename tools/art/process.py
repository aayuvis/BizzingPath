"""Turn reviewed raw paintings (tools/art/raw/, gitignored) into what the app serves.

    python3 tools/art/process.py            

Photos  → public/art/<name>.webp (1600 w) and <name>-sm.webp (800 w).
The mark is not here: tools/art/logo.cjs draws it.
Only look at the raw files first; this script never decides what is good enough.
"""
import os
import sys

from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
RAW = os.path.join(ROOT, 'tools/art/raw')
ART = os.path.join(ROOT, 'public/art')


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


if __name__ == '__main__':
    print('scenes:', ', '.join(scenes()))
    print('photos:', ', '.join(photos()))
    print('faces:', ', '.join(faces()))
