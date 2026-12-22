#!/usr/bin/env python3
"""eval.py — voices the written test answers for the rehearsal coach (tests/eval/rehearsals.json) as 16 kHz wav, the app's own upload format."""
import concurrent.futures as cf, json, os, subprocess
import numpy as np
import record as r

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'tests', 'eval', 'audio')
D = json.load(open(os.path.join(OUT, '..', 'rehearsals.json')))


def one(j):
    c, i = j
    out = os.path.join(OUT, f"{c['id']}-{i + 1}.wav")
    if os.path.exists(out):
        return
    if os.path.exists(out[:-3] + 'mp3'):
        wav = open(out[:-3] + 'mp3', 'rb').read()
    elif c['say'][i]:
        wav = r.riff(r.samples(r.speak(c['say'][i], c['voice'], 'en-IN')))
    else:
        wav = r.riff(np.random.default_rng(i).normal(0, .05 if c['want'].get('noise') else .0004, 24000 * 6))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '-', '-ar', '16000', '-ac', '1', out], input=wav, check=True)


with cf.ThreadPoolExecutor(12) as ex:
    list(ex.map(one, [(c, i) for c in D['answers'] + D['tricks'] for i in range(len(c['say']))]))
print(len(os.listdir(OUT)))
