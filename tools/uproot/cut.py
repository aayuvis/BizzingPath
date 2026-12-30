#!/usr/bin/env python3
"""cut.py: cut the paper figures out of their magenta ground.   python3 tools/uproot/cut.py <raw dir> <out dir> [names]
The ground is anything close to magenta; the rim loses its pink cast, and what is left is trimmed to its edge."""
import glob, os, sys
import numpy as np
from PIL import Image, ImageFilter
raw, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True)
for f in sorted(glob.glob(f'{raw}/*.png')):
    n = os.path.basename(f)[:-4]
    if n.endswith('-v1') or (sys.argv[3:] and n not in sys.argv[3:]): continue
    a = np.asarray(Image.open(f).convert('RGB')).astype(float)
    pink = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]                       # 255 on the ground, about 0 on ink, cream, grey, lime and skin
    alpha = 1 - np.clip((pink - 40) / 110, 0, 1)
    alpha = np.asarray(Image.fromarray((alpha * 255).astype('uint8')).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.7))) / 255.
    spill = np.clip(pink, 0, None); a[..., 0] -= spill; a[..., 2] -= spill    # no pink rim
    im = Image.fromarray(np.dstack([a.clip(0, 255), alpha * 255]).astype('uint8'), 'RGBA')
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox()); im.save(f'{out}/{n}.webp', quality=92); print(n, im.size)
