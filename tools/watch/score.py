"""score.py: the music of the films and the cartoons, played by a small band made here in code. Twelve styles; music.json says who gets which.
No samples, no licences.   python3 tools/watch/score.py <style> <out.wav> [seconds]   to hear one"""
import functools, json, os, sys
import numpy as np

SR = 44100
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
t_ = lambda s: np.arange(int(s * SR)) / SR
N = np.random.default_rng(11).normal(size=SR * 8)          # one bed of noise for everybody
MUSIC = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'music.json')))


def band(x, lo, hi):
    """Keep lo–hi Hz, with soft edges."""
    F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-9
    return np.fft.irfft(F / np.sqrt((1 + (lo / f) ** 4) * (1 + (f / hi) ** 4)), len(x))


def soft(x, a=.004, r=.02):
    n, m = int(a * SR), int(r * SR); x = x.copy(); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x


# ---------- the players: each gives one note ----------
@functools.lru_cache(None)
def string(m, d, bright=.5, damp=.4985):
    """A plucked string: noise going round a loop, then tuned exactly."""
    f = hz(m); n = max(2, int(SR / f)); b = band(np.tile(N[int(m) * 97:int(m) * 97 + n], 3), 20, 900 + 9000 * bright)[n:2 * n]; b = b / (np.abs(b).max() + 1e-9)
    L = int(d * SR * 1.02) + n; y = np.empty(L)
    for i in range(0, L, n): y[i:i + n] = b[:min(n, L - i)]; b = damp * (b + np.roll(b, 1))
    y = np.interp(np.arange(int(d * SR)) * f * (n + .5) / SR, np.arange(L), y)
    return soft(y - y.mean())


guitar = lambda m, d=2.2: string(m, d, .55, .4990)
nylon = lambda m, d=1.6: string(m, d, .22, .4982)
pizz = lambda m, d=.55: string(m, d, .2, .489)
muted = lambda m, d=.3: string(m, d, .9, .475)


@functools.lru_cache(None)
def upright(m, d=.8):
    t = t_(d); return soft((string(m, d, .12, .4988) * .8 + np.sin(2 * np.pi * hz(m) * t) * np.exp(-t * 3.2)) * .8, .006, .06)


@functools.lru_cache(None)
def fat(m, d=.4):
    """A synth bass."""
    t = t_(d); f = hz(m); return soft(sum(np.sin(2 * np.pi * f * h * t) / h * np.exp(-t * (2 + h * 1.8)) for h in range(1, 9)) * .8, .004, .03)


@functools.lru_cache(None)
def rhodes(m, d=2.):
    t = t_(d); f = hz(m)
    y = np.sin(2 * np.pi * f * t + 1.5 * np.exp(-t * 4) * np.sin(2 * np.pi * f * t)) + .12 * np.sin(2 * np.pi * f * 7 * t) * np.exp(-t * 14)
    return soft(y * np.exp(-t * 1.5) * (1 + .12 * np.sin(2 * np.pi * 4.6 * t)) * .6, .003, .15)


@functools.lru_cache(None)
def piano(m, d=3.):
    """A felt piano."""
    t = t_(d); f = hz(m); y = 0
    for h in range(1, 9):
        fh = f * h * np.sqrt(1 + 6e-5 * h * h)
        y = y + np.sin(2 * np.pi * fh * t + h) * h ** -1.7 * (.7 * np.exp(-t * (1.1 + .55 * h) * (m / 60) ** 2) + .3 * np.exp(-t * .6 * h))
    return soft(y * .7 + band(np.resize(N, len(t)), 80, 900) * np.exp(-t * 60) * .12, .004, .3)


@functools.lru_cache(None)
def strings(m, d=3., a=.5):
    t = t_(d); y = 0
    for k, c in enumerate((-.09, -.03, .04, .1)):
        ph = 2 * np.pi * np.cumsum(hz(m + c) * (1 + .0025 * np.sin(2 * np.pi * (5 + .3 * k) * t + k))) / SR
        y = y + sum(np.sin(h * ph + k * h) / h * np.exp(-h * hz(m) / 2600) for h in range(1, 14))
    return y * .3 * np.clip(t / a, 0, 1) * np.clip((d - t) / min(.5, d / 2), 0, 1)


spic = lambda m, d=.2: strings(m, d, .015)


@functools.lru_cache(None)
def mallet(m, d=.8):
    t = t_(d); f = hz(m); return soft(np.sin(2 * np.pi * f * t) * np.exp(-t * 7) + .3 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 22), .002)


@functools.lru_cache(None)
def celesta(m, d=1.8):
    t = t_(d); f = hz(m); return soft(np.sin(2 * np.pi * f * t) * np.exp(-t * 3) + .35 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 9) + .1 * np.sin(2 * np.pi * f * 10 * t) * np.exp(-t * 25), .002, .1) * .8


@functools.lru_cache(None)
def synth(m, d=.3):
    t = t_(d); f = hz(m); return soft(sum(np.sin(2 * np.pi * f * h * c * t) / h * np.exp(-t * (3 + 1.6 * h)) for h in range(1, 10) for c in (.998, 1.003)) * .35, .003)


@functools.lru_cache(None)
def pad(m, d=4.):
    t = t_(d); y = sum(a * np.sin(2 * np.pi * hz(m + c) * h * t + h + .5 * np.sin(2 * np.pi * .17 * t)) for h, a in ((1, 1), (2, .3), (3, .15)) for c in (-.05, .05))
    return y * .4 * np.clip(t / 1.4, 0, 1) * np.clip((d - t) / 1.4, 0, 1)


def _hit(f0, f1, k, d): t = t_(d); return np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t * 35)) / SR) * np.exp(-t * k)


def _noise(lo, hi, k, d, at=0): t = t_(d); y = band(N[at:at + len(t)], lo, hi); return y / (np.abs(y).max() + 1e-9) * np.exp(-t * k)


DRUM = {  # quiet and round: they sit under a voice
 'kick': _hit(130, 46, 11, .4), 'soft': _hit(95, 48, 9, .4) * .8, 'snare': soft(_hit(240, 180, 22, .25) * .5 + _noise(900, 7000, 17, .25)), 'lofi': soft(_hit(210, 170, 20, .25) * .5 + _noise(500, 3200, 20, .25)),
 'rim': soft(_hit(900, 820, 70, .08) + _noise(1500, 5000, 90, .08) * .5, .001), 'hat': _noise(6500, 15000, 65, .09), 'open': _noise(6000, 14000, 12, .3), 'shaker': soft(_noise(4500, 12000, 30, .12, 4000), .03),
 'brush': soft(_noise(1800, 8000, 9, .4, 9000), .06, .1), 'tap': soft(_noise(1500, 7000, 28, .2, 9000), .004), 'ride': soft(_noise(5000, 13000, 9, .5) * .5 + sum(np.sin(2 * np.pi * f * t_(.5)) for f in (3170, 4230, 5310)) * np.exp(-t_(.5) * 9) * .1),
 'snap': soft(_noise(1200, 3600, 55, .12, 2000), .001), 'clap': soft(sum(np.roll(np.pad(_noise(900, 4000, 40, .1, 500 * i), (0, SR // 10)), int(i * .011 * SR)) for i in range(3)), .001) * .7,
 'conga': _hit(260, 205, 13, .3), 'congo': _hit(180, 142, 10, .4), 'slap': soft(_hit(420, 330, 30, .14) + _noise(1500, 5000, 50, .14) * .4, .001), 'taiko': _hit(105, 52, 4.2, 1.1) + .35 * _noise(60, 700, 14, 1.1), 'swell': soft(_noise(3000, 9000, -2.2, 1.5) * np.exp(-3.3), .01, .08),
}
DRUM = {k: soft(v, .0015, .03) * .72 for k, v in DRUM.items()}   # no hit starts or stops dead


class Take:
    def __init__(self, secs): self.x = np.zeros((int(secs * SR) + 1, 2))
    def __call__(self, y, at, g=1., pan=.5):
        i = int(max(0, at) * SR); y = y[:max(0, len(self.x) - i)]
        self.x[i:i + len(y), 0] += y * g * np.sqrt(2) * np.cos(pan * np.pi / 2); self.x[i:i + len(y), 1] += y * g * np.sqrt(2) * np.sin(pan * np.pi / 2)


# ---------- the styles ----------
# Each: beats a minute, beats a bar, room, the chords (semitones from the key: bass, then voices), and bar(p, b, i, ch, full, r):
#   p(note, at, gain, pan) plays · b = seconds a beat · i = which bar · full = the band is in · r = this film's own dice
def noir(p, b, i, c, full, r):
    sw = lambda q: (int(q) + (.66 if q % 1 else 0)) * b
    walk = [c[0], c[0] + 7, c[0] + 12, c[0] + 7]
    for q, n in enumerate(walk if full else [c[0]]): p(upright(n - 12, .75 if full else 2.4), sw(q), .5)
    for q in ((1.5, 3) if i % 2 else (0, 2.5)): [p(rhodes(n + 12, 1.6), sw(q), .11, .4) for n in c[1:]]
    if full:
        for q in (0, 1, 1.5, 2, 3, 3.5): p(DRUM['ride'], sw(q), .10 if q % 1 else .15, .65)
        for q in (1, 3): p(DRUM['tap'], sw(q), .16, .35)
        p(DRUM['brush'], 0, .1, .35); p(DRUM['brush'], 2 * b, .1, .35)
    if i % 4 == 2: [p(rhodes(c[k] + 24, 1.4), sw(q), .14, .6) for q, k in ((2, 3), (2.5, 2), (3, 1))]


def lofi(p, b, i, c, full, r):
    sw = lambda q: (np.floor(q * 2) / 2 + (.08 if (q * 4) % 2 else 0) + (.25 if (q * 4) % 2 else 0)) * b
    for k, n in enumerate(c[1:]): p(rhodes(n + 12, 2.8), .02 * k, .15, .35 + .08 * k)
    if i % 2: [p(rhodes(n + 12, 1.), 2.5 * b + .015 * k, .09, .4) for k, n in enumerate(c[2:])]
    if full:
        for q in (0, 1.75, 2.5): p(DRUM['soft'], sw(q), .5)
        for q in (1, 3): p(DRUM['lofi'], q * b + .012, .24, .52)
        for q in np.arange(0, 4, .5): p(DRUM['hat'], sw(q) if q % 1 else q * b, .05 + .03 * (q % 1 == 0), .62)
        for q, n in ((0, c[0]), (1.75, c[0]), (2.5, c[0] + 7)): p(fat(n - 12, .5), sw(q), .3)
    if i % 4 >= 2: [p(celesta(c[1 + r.integers(3)] + 24, 1.2), q * b, .05, .7) for q in (1.5, 3)]


def solo(p, b, i, c, full, r):
    p(piano(c[0] - 12, 4), 0, .34, .4); p(piano(c[0], 3), 2 * b if full else 0, .16, .42)
    for q, k in zip(np.arange(.5, 4, .5) if full else (1, 2, 3), (1, 2, 3, 2, 1, 2, 3)): p(piano(c[k] + 12, 2.4), q * b + r.uniform(0, .012), .13 + .03 * r.random(), .5 + .05 * k)
    if i % 2: p(piano(c[1 + r.integers(3)] + 24, 3), (2 + r.integers(2) * .5) * b, .15, .66)
    if full and i % 8 >= 4: [p(strings(n, 4 * b + .5, 1.2), 0, .05, .3 + .15 * k) for k, n in enumerate(c[1:])]


def folk(p, b, i, c, full, r):
    for q, k in ((0, 0), (.5, 2), (1, 1), (1.5, 3), (2, 0), (2.5, 2), (3, 1), (3.5, 3)): p(guitar(c[k] + (0 if k else (-12 if q == 0 else -5))), q * b + r.uniform(0, .008), .26 if k == 0 else .2, .42 if q % 1 else .56)
    if full:
        for q in np.arange(0, 4, .5): p(DRUM['shaker'], q * b, .10 if q % 1 else .06, .7)
        p(DRUM['soft'], 0, .4); p(DRUM['soft'], 2 * b, .3); [p(DRUM['clap'], q * b, .06, .35) for q in (1, 3) if i % 8 >= 4]
        p(upright(c[0] - 12, 1.4), 0, .28)
        if i % 4 == 3: [p(mallet(c[k] + 24), q * b, .1, .65) for q, k in ((2, 1), (2.5, 2), (3, 3))]


def caper(p, b, i, c, full, r):
    for q, n in ((0, c[0]), (1, c[0] + 7), (2, c[0]), (3, c[0] + 7)): p(pizz(n - 12, .5), q * b, .55, .4)
    for q in (.5, 1.5, 2.5, 3.5): [p(pizz(n + 12, .3), q * b, .16, .6) for n in c[1:3]]
    if full:
        for q in (1, 3): p(DRUM['snap'], q * b, .22, .62)
        for q, k in (((0, 3), (.5, 2), (1, 1), (2.5, 2), (3, 3)), ((0, 1), (1.5, 2), (2, 3), (3, 1)), ((.5, 1), (1, 1), (1.5, 2), (3.5, 3)), ((0, 3), (2, 2)))[(i + (r.integers(2) if i % 4 == 1 else 0)) % 4]: p(mallet(c[k] + 24, .5), q * b, .15, .68)
        if i % 8 >= 4: [p(DRUM['tap'], q * b, .07, .3) for q in np.arange(0, 4, .5)]


def pulse(p, b, i, c, full, r):
    [p(pad(n, 4 * b + 1.4), -.5, .07, .3 + .13 * k) for k, n in enumerate(c[1:])]
    seq = (0, 2, 1, 3, 2, 1, 3, 2) if i % 8 < 4 else (3, 1, 2, 0, 3, 2, 1, 2)
    for q in range(16 if full else 8): p(synth(c[seq[q % 8]] + 12 + 12 * (q % 8 == 7), .28), q * b / (4 if full else 2), .10 + .05 * (q % 4 == 0), .3 + .4 * (q % 2))
    for q in np.arange(0, 4, .5): p(fat(c[0] - 12, .3), q * b, .24 if full else .1)
    if full:
        for q in range(4): p(DRUM['kick'], q * b, .4); p(DRUM['hat'], (q + .5) * b, .1, .6)
        for q in (1, 3): p(DRUM['clap'], q * b, .10, .45)


def epic(p, b, i, c, full, r):
    [p(strings(n, 4 * b + .6, .7), 0, .10, .25 + .17 * k) for k, n in enumerate(c[1:])]; p(strings(c[0] - 12, 4 * b + .4, .3), 0, .14, .5)
    if full:
        for q in np.arange(0, 4, .5): p(spic(c[0] + (12 if q % 2 == 1.5 else 0), .22), q * b, .20 + .08 * (q % 2 == 0), .38); p(spic(c[1 + int(q * 2) % 3] + 12, .18), (q + .25) * b, .09, .66)
        for q in ((0, 1.5, 2, 3.5) if i % 2 else (0, 1.5, 2)): p(DRUM['taiko'], q * b, .5 if q == 0 else .3, .45 + .1 * (q > 1))
        if i % 4 == 3: [p(DRUM['taiko'], q * b, .2 + .05 * k, .55) for k, q in enumerate((2.5, 3, 3.25, 3.5, 3.75))]


def funk(p, b, i, c, full, r):
    for q, n in ((0, 0), (.75, 12), (1.5, 0), (2.25, 10), (2.75, 7), (3.5, 3 if i % 2 else 5)): p(fat(c[0] - 12 + n, .28), q * b, .42)
    for q in (.5, 1.25, 1.75, 2.5, 3.25, 3.75): [p(muted(n + 12, .2), q * b, .13, .68) for n in c[1:3]]
    if full:
        for q in (0, .75, 2.5): p(DRUM['kick'], q * b, .45)
        for q in (1, 3): p(DRUM['snare'], q * b, .22)
        for q in np.arange(0, 4, .5): p(DRUM['hat'], q * b, .09, .38)
        p(DRUM['open'], 3.5 * b, .05, .38)
        if i % 4 >= 2: [p(rhodes(n + 12, .5), q * b, .10, .4) for q in (0, 1.5) for n in c[1:]]


def bossa(p, b, i, c, full, r):
    for q in (0, 1.5, 2, 3.5): p(nylon(c[0] - (0 if q in (0, 1.5) else 5), 1.), q * b, .30, .5)
    for q in ((.5, 1.5, 2.5, 3) if i % 2 else (0, 1, 2.5, 3.5)): [p(nylon(n + 12, .8), q * b + .008 * k, .15, .42 + .05 * k) for k, n in enumerate(c[1:])]
    if full:
        for q in ((0, 1.5, 3) if i % 2 == 0 else (1, 2.5)): p(DRUM['rim'], q * b, .13, .64)
        for q in np.arange(0, 4, .5): p(DRUM['shaker'], q * b, .05 + .05 * (q % 1 > 0), .3)
        for q in (0, 2): p(DRUM['soft'], q * b, .28)
        if i % 4 >= 2: [p(rhodes(c[k] + 24, 1.), q * b, .10, .66) for q, k in (((.5, 3), (1.5, 2), (2.5, 3)) if i % 4 == 2 else ((0, 1), (2, 2)))]


def waltz(p, b, i, c, full, r):
    p(upright(c[0] - 12, 1.2), 0, .34); [p(pizz(n + 12, .4), q * b, .14, .42) for q in (1, 2) for n in c[1:3]]
    for q, k in (((0, 3), (1, 2), (2, 1)), ((0, 2), (1.5, 3), (2, 2)), ((0, 1), (1, 3)), ((0, 2),))[i % 4]: p(celesta(c[k] + 24, 1.8), q * b, .14, .62)
    if full: [p(strings(n, 3 * b + .4, .4), 0, .055, .25 + .2 * k) for k, n in enumerate(c[1:])]; p(DRUM['brush'], b, .06, .6); p(DRUM['tap'], 2 * b, .07, .6)


def hands(p, b, i, c, full, r):
    for q, k in ((0, 0), (.5, 2), (.75, 3), (1.5, 1), (2, 2), (2.75, 3), (3.25, 1), (3.5, 2)): p(mallet(c[k] + 12 + (0 if k else 12), .9), q * b, .24, .35 + .1 * k)
    p(upright(c[0] - 12, 1.2), 0, .34); p(upright(c[0] - 5, .7), 2.5 * b, .24)
    if full:
        for q, d in ((0, 'congo'), (.5, 'tap'), (1, 'slap'), (1.5, 'conga'), (1.75, 'conga'), (2, 'congo'), (2.75, 'conga'), (3, 'slap'), (3.5, 'conga')): p(DRUM[d], q * b, .2 if d != 'tap' else .06, .6 if d == 'conga' else .4)
        for q in np.arange(0, 4, .5): p(DRUM['shaker'], (q + .25) * b, .06, .75)


def ember(p, b, i, c, full, r):
    [p(pad(n, 4 * b + 1.5), -.7 if i else 0, .15, .3 + .13 * k) for k, n in enumerate(c)]
    if full:
        for q in range(4): p(DRUM['soft'], q * b, .3 if q % 2 == 0 else .16)
        for q, k in enumerate((0, 1, 2, 1, 3, 2, 1, 2)): p(celesta(c[k] + 12, .6), q * b / 2, .06, .3 + .05 * q)


MIN9, TWO5 = [[0, 3, 7, 10], [5, 8, 12, 15], [-4, 3, 7, 12], [-5, 2, 5, 11]], [[2, 5, 9, 12], [7, 5, 9, 11], [0, 4, 7, 11], [9, 4, 7, 12]]
SAD, UP, POP = [[0, 3, 7, 12], [-4, 3, 8, 12], [3, 7, 10, 15], [-2, 5, 10, 14]], [[0, 4, 7, 12], [5, 5, 9, 12], [9, 4, 9, 12], [7, 2, 7, 11]], [[0, 4, 7, 12], [7, 2, 7, 11], [9, 4, 9, 12], [5, 5, 9, 12]]
SNEAK, SOUL, WARM = [[0, 3, 7, 12], [0, 3, 8, 12], [5, 5, 8, 12], [7, 5, 7, 11]], [[0, 4, 7, 10], [0, 4, 7, 10], [5, 3, 9, 12], [7, 5, 7, 11]], [[0, 4, 7, 11], [9, 4, 7, 12], [5, 4, 9, 12], [7, 2, 5, 11]]
STYLES = {  # play, bpm, beats, room, key, chords A, chords B
 'noir': (noir, 96, 4, .22, 50, MIN9, TWO5), 'lofi': (lofi, 78, 4, .15, 48, WARM, TWO5), 'piano': (solo, 70, 4, .35, 53, WARM, SAD), 'folk': (folk, 98, 4, .16, 52, UP, POP),
 'caper': (caper, 112, 4, .15, 50, SNEAK, MIN9), 'pulse': (pulse, 108, 4, .22, 45, SAD, MIN9), 'epic': (epic, 86, 4, .38, 45, SAD, SNEAK), 'funk': (funk, 100, 4, .08, 45, SOUL, MIN9),
 'bossa': (bossa, 126, 4, .16, 50, TWO5, WARM), 'waltz': (waltz, 116, 3, .3, 53, MIN9, WARM), 'hands': (hands, 102, 4, .16, 50, POP, SAD), 'ember': (ember, 76, 4, .3, 48, SAD, UP),
}


def room(x, much):
    """The same notes, a little later, off the walls."""
    n = int(1.6 * SR); L = len(x) + n; out = np.zeros_like(x); env = np.exp(-np.arange(n) / SR * 4.2)
    for ch in (0, 1):
        ir = band(N[ch * n:ch * n + n], 150, 5200) * env; ir /= np.sqrt((ir ** 2).sum())
        size = 1 << (L - 1).bit_length(); out[:, ch] = np.fft.irfft(np.fft.rfft(x[:, ch], size) * np.fft.rfft(ir, size), size)[:len(x)]
    return x * (1 - much * .4) + out * much


def play(style, secs, seed=0, title=0., law=None, faster=1.):
    """The band for `secs` seconds. It waits for `title` before everybody comes in, and lands on the home chord at `law`."""
    fn, bpm, beats, wet, key, A, B = STYLES[style]; r = np.random.default_rng(seed + 1)
    key += int(r.integers(-3, 4)); bpm *= faster * r.uniform(.97, 1.04); prog = B if seed % 2 else A; b = 60 / bpm; bar = b * beats
    law = secs - 2 * bar if law is None else law; take = Take(secs); at, i = 0., 0
    while at + bar * .6 < law:
        full = at + bar * .3 >= title and at + bar * 1.2 < law and not (i % 16 in (14, 15) and at > title + 20)   # now and then the drums step back
        c = [key + n for n in prog[i % 4]]
        fn(lambda y, q, g=1., pan=.5, at=at: take(y, at + q, g, pan), b, i, c, full, r); at += bar; i += 1
    home = [key + n for n in ((0, 7, 12, 16) if prog in (UP, POP, WARM, TWO5, SOUL) else (0, 7, 12, 15))]; left = max(2.5, secs - at)
    last = {'noir': rhodes, 'lofi': rhodes, 'piano': piano, 'folk': guitar, 'caper': pizz, 'pulse': pad, 'epic': strings, 'funk': rhodes, 'bossa': nylon, 'waltz': celesta, 'hands': mallet, 'ember': pad}[style]
    for k, n in enumerate(home): take(last(n + (12 if last in (celesta, mallet, rhodes) else 0), left), at + (.05 * k if style in ('folk', 'bossa', 'waltz', 'hands') else 0), .22, .3 + .13 * k)
    take(upright(home[0] - 12, 2.4), at, .4)
    if title > 2: take(DRUM['swell'], title - 1.5, .05); take(DRUM['taiko'] if style in ('epic', 'ember', 'pulse') else DRUM['soft'], title, .3)
    x = room(take.x, wet); x = np.stack([band(x[:, k], 35, 6500) for k in (0, 1)], 1); return x / (np.sqrt((x ** 2).mean()) + 1e-9) * .1


if __name__ == '__main__':
    import wave
    x = play(sys.argv[1], float(sys.argv[3]) if len(sys.argv) > 3 else 20., 0, 3.); x = np.tanh(x * 1.6) * .8
    w = wave.open(sys.argv[2], 'wb'); w.setparams((2, 2, SR, 0, 'NONE', '')); w.writeframes((x * 32000).astype('<i2').tobytes())
