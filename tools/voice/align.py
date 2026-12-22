#!/usr/bin/env python3
"""align.py — when each sound is said in each coach clip, so the drawn mouth moves with the voice.

    pip install pocketsphinx   (a build tool only; the app does not use it)
    npx tsx tools/voice/accent.ts > lines.json && python3 tools/voice/align.py lines.json
Writes data/accent/timing.json: text → the start of every sound and the end of the last, in ms of the clip.
"""
import json, os, re, subprocess, sys
from pocketsphinx import Decoder

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..', '..')
bank = json.load(open(os.path.join(ROOT, 'data/accent/accent.json')))
phones = {w['word']: sum(w['phones'], []) for w in bank['words']} | bank['pairPhones']
PLAIN = {'AX': 'AH', 'DX': 'D'}
dec = Decoder(samprate=16000, loglevel='FATAL')
out, bad = {}, []
for c in json.load(open(sys.argv[1])):
    if c['text'] not in phones or c['text'] in out:
        continue
    want = [PLAIN.get(p, p) for p in phones[c['text']]]
    pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(ROOT, 'public/audio', c['id'] + '.mp3'), '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True, check=True).stdout
    name = 'zzq' + re.sub(r'\W', '', c['text'])
    dec.add_word(name, ' '.join(want), True) if dec.lookup_word(name) is None else None
    got = []
    try:
        dec.set_align_text(name)
        dec.start_utt(); dec.process_raw(pcm, full_utt=True); dec.end_utt()
        dec.set_alignment()
        dec.start_utt(); dec.process_raw(pcm, full_utt=True); dec.end_utt()
        for w in dec.get_alignment():
            if w.name.startswith(name):
                got = [(p.name, p.start * 10, (p.start + p.duration) * 10) for p in w]
    except Exception as e:
        got = []
    if [g[0] for g in got] != want:
        bad.append(c['text']); continue
    out[c['text']] = [g[1] for g in got] + [got[-1][2]]
json.dump(out, open(os.path.join(ROOT, 'data/accent/timing.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'aligned; not aligned:', bad)
