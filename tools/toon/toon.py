#!/usr/bin/env python3
"""toon.py: the sound of a cartoon: the recorded voices (tools/voice/record.py), with effects made here and its own style of music (tools/watch/score.py).
    python3 tools/toon/toon.py <track.json> <seconds> <out.wav>"""
import json, sys, wave
import numpy as np
SR = 44100; rng = np.random.default_rng(3); t_ = lambda s: np.arange(int(s * SR)) / SR
track, secs, out = json.load(open(sys.argv[1])), float(sys.argv[2]), sys.argv[3]
mix = np.zeros(int((secs + .5) * SR))
def add(x, at, g=1.):
    i = int(at * SR); x = x[:max(0, len(mix) - i)]; mix[i:i + len(x)] += x * g
import os, subprocess
VOICE = os.environ.get('TOON_VOICE') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../docs/private/toons/voice')
for clip, at, d in track['voices']:
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{VOICE}/{clip}.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True)
    add(np.frombuffer(r.stdout, np.float32).astype(float), at, 1.15)
env = lambda t, k: np.exp(-t * k); tone = lambda f, d, k: np.sin(2 * np.pi * f * t_(d)) * env(t_(d), k)
def sweep(a, b, d): t = t_(d); return np.sin(2 * np.pi * np.cumsum(np.geomspace(a, b, len(t))) / SR) * np.sin(np.pi * t / d)
def hiss(d, lo=20): n = rng.normal(size=int(d * SR)); return np.convolve(n, np.ones(lo) / lo, 'same')
for s in track['s']:
    k, at, d = s[0], s[1], (s[2] if len(s) > 2 else 0)
    if k == 'pop': add(sweep(300, 900, .09), at, .5)
    if k == 'steps': [add(tone(95, .08, 45) + .3 * hiss(.08) * env(t_(.08), 60), at + i * .285, .5) for i in range(int(d / .285))]
    if k == 'tick': [add(tone(1900 if i % 2 else 1450, .03, 160), at + i * .5, .28) for i in range(int(d / .5))]
    if k == 'wind': t = t_(d); add(hiss(d, 60) * np.sin(np.pi * t / d) * (1 + .5 * np.sin(4 * t)), at, .8)
    if k in ('ding', 'ping'): [add(tone(f, .7, 6), at + i * .09, .16) for i, f in enumerate((1047, 1568) if k == 'ding' else (1319, 1760))]
    if k == 'bell': [add(tone(f, .9, 5), at + i * .16, .16) for i, f in enumerate((1568, 1245))]
    if k == 'flap': [add(hiss(.05, 8) * env(t_(.05), 50), at + i * .06, .6) for i in range(5)]
    if k == 'swoosh': add(hiss(.45, 14) * np.sin(np.pi * t_(.45) / .45) ** 2, at, 1.); add(sweep(400, 1600, .4), at, .08)
    if k == 'thud': add(sweep(150, 55, .22), at, .9)
    if k == 'yay': [add(tone(f, .5, 7), at + i * .08, .14) for i, f in enumerate((523, 659, 784, 1047))]
    if k == 'record': add(np.sin(2 * np.pi * np.cumsum(900 + 700 * np.sin(np.linspace(0, 16, int(.4 * SR)))) / SR) * np.linspace(1, 0, int(.4 * SR)) + .5 * hiss(.4, 5), at, .32)
    if k == 'toot': [add((np.sin(2 * np.pi * f * t_(d2)) + .15 * hiss(d2, 20)) * np.minimum(1, t_(d2) * 40) * np.minimum(1, (d2 - t_(d2)) * 25), at + a, .045) for a, d2 in ((0, .14), (.2, .4)) for f in (392, 494, 587)]   # a very small train
    if k == 'boom': add(sweep(120, 50, .6), at, .8)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../watch'))
from score import MUSIC, play
name = os.path.basename(sys.argv[1]).split('.')[0]; keep = mix.copy()
song = play(MUSIC[os.environ.get('TOON_SHELF', 'toons')][name], secs + .5, len(name), 0., secs - 1.2, 1.06).mean(1)
hush = [(s[1] - .05, s[1] + 2.4) for s in track['s'] if s[0] == 'record'] + [(a - .2, b) for a, b in track.get('quiet', [])]   # the band stops dead for the joke
gate = np.ones(len(song))
for a, b in hush: gate[max(0, int(a * SR)):int(b * SR)] = 0
mix[:] = 0; mix[:len(song)] = (song * np.convolve(gate, np.ones(900) / 900, 'same'))[:len(mix)] * .75
level = np.convolve(np.abs(keep), np.ones(4000) / 4000, 'same'); mix *= np.convolve(np.where(level > .01, .4, 1.), np.ones(3000) / 3000, 'same')
said = level > .01; power = lambda v: np.sqrt((v[said] ** 2).mean()); mix = keep + mix * power(keep) / power(mix) * 10 ** (-float(os.environ.get('TOON_BAND', 22)) / 20)   # 22 dB under the voices, unless asked
mix *= np.clip((secs - np.arange(len(mix)) / SR) / 1.2, 0, 1); mix = np.tanh(mix * 1.5) * .8
w = wave.open(out, 'wb'); w.setparams((1, 2, SR, 0, 'NONE', '')); w.writeframes((mix[:int(secs * SR)] * 32000).astype('<i2').tobytes())
