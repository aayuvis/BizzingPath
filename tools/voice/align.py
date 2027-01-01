#!/usr/bin/env python3
"""align.py — when each sound is said in each coach clip, so the drawn mouth moves with the voice.

    pip install pocketsphinx   (a build tool only; the app does not use it)
    npx tsx tools/voice/accent.ts > lines.json && python3 tools/voice/align.py lines.json [--all]
Writes data/accent/timing.json: text → the start of every sound and the end of the last, in ms of the clip. Only what is missing, unless --all.
"""
import json, os, re, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
from pocketsphinx import Decoder

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..', '..')
OUT = os.path.join(ROOT, 'data/accent/timing.json')
phones = {}
for f in ('words', 'accent'):
    bank = json.load(open(os.path.join(ROOT, f'data/accent/{f}.json')))
    phones |= {w['word']: sum(w['phones'], []) for w in bank['words']} | bank['pairPhones']
if '--library' in sys.argv:  # the words tools/voice/library.py --all --lines printed, given after the flag
    OUT = os.path.join(ROOT, 'data/accent/library-timing.json')
    phones = {w['word']: sum(w['phones'], []) for w in json.load(open(sys.argv[sys.argv.index('--library') + 1]))}
PLAIN = {'AX': 'AH', 'DX': 'D'}
dec = None


def one(c):
    global dec
    dec = dec or Decoder(samprate=16000, loglevel='FATAL')
    want = [PLAIN.get(p, p) for p in phones[c['text']]]
    pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(ROOT, os.environ.get('VOICE_OUT', 'public/audio'), c['id'] + '.mp3'), '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True, check=True).stdout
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
    except Exception:
        got = []
    return c['text'], [g[1] for g in got] + [got[-1][2]] if [g[0] for g in got] == want else None


if __name__ == '__main__':
    out = {} if '--all' in sys.argv else {k: v for k, v in (json.load(open(OUT)) if os.path.exists(OUT) else {}).items() if k in phones}
    todo = list({c['text']: c for c in json.load(open(sys.argv[1])) if c['text'] in phones and c['text'] not in out}.values())
    with ProcessPoolExecutor(3) as ex:
        done = list(ex.map(one, todo, chunksize=8))
    out |= {t: ms for t, ms in done if ms}
    json.dump(out, open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
    print(len(out), 'aligned; not aligned:', [t for t, ms in done if not ms])
