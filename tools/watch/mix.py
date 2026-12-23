#!/usr/bin/env python3
"""mix.py — one mp3 per audio film: the recorded lines, a score composed here in code, and the time of every line.

    python3 tools/watch/mix.py <films.json> <clips dir> <out dir>
Writes <out>/<id>.mp3 and <out>/film/<id>.json (beats with start and length, pictures resolved), and puts each film in its place in
<out>/films.json, the list. Films already there stay. No samples, no licences.
    python3 tools/watch/mix.py asks <out dir>   puts asks.json (the "what would you say?" choices) and shots.json (looks and camera) into films already mixed
"""
import fcntl, json, os, subprocess, sys, concurrent.futures as cf
import numpy as np
from score import MUSIC, play

SR = 44100
rng = np.random.default_rng(7)
t_ = lambda s: np.arange(int(s * SR)) / SR


def clip(path):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True)
    x = np.frombuffer(r.stdout, np.float32).astype(np.float64)
    loud = np.where(np.abs(x) > .012)[0]
    return x[max(0, loud[0] - 900): loud[-1] + 3500] if len(loud) else x


def riser(secs=1.6):
    t = t_(secs); n = rng.normal(size=len(t))
    n = n - np.convolve(n, np.ones(12) / 12, 'same')
    return n * (t / secs) ** 3 * .16


def add(mix, x, at, g=1.0, pan=.5):
    i = int(at * SR); x = x[: max(0, len(mix) - i)]
    if x.ndim == 1: x = np.outer(x, (np.sqrt(2) * np.cos(pan * np.pi / 2), np.sqrt(2) * np.sin(pan * np.pi / 2)))
    mix[i:i + len(x)] += x * g


def echo(x):
    """A stone room."""
    out = np.concatenate([x, np.zeros(int(1.6 * SR))])
    for k in range(1, 14):
        d = int(SR * (.043 * k + .013 * (k % 3))); out[d:d + len(x)] += x[: len(out) - d] * .34 * .8 ** k
    return out


def film(e, clips, out):
    beats, at, prev = [], 1.6, {}
    pic, gfx, wav = None, None, []
    for b in e['beats']:
        voice, text, v, gap, cid = b[0], b[1], (b[2] if len(b) > 2 else None), (b[3] if len(b) > 3 else None), b[4]
        x = clip(os.path.join(clips, cid + '.mp3'))
        rms = np.sqrt((x[np.abs(x) > .02] ** 2).mean()); x = x * np.clip(.11 / rms, .5, 2)
        if voice == 'oracle': x = echo(x)
        if v:
            if 'i' in v: pic, gfx = v['i'], None
            if 'k' in v: gfx = {k: y for k, y in v.items() if k not in ('i',)}
            elif 'cap' in v: gfx = {'k': 'place', 't': v['cap']}
            elif 'i' not in v: gfx = {**(gfx or {}), **v}
        k = (gfx or {}).get('k')
        if k == 'title': at += 1.1
        d = len(x) / SR
        beats.append({'s': round(at, 2), 'd': round(d, 2), 'v': voice, 't': text, 'i': pic, 'g': gfx})
        wav.append((at, x, voice))
        at += d + .34 + (gap or 0) + (.12 if voice != prev else 0); prev = voice
        if gfx and k == 'say': gfx = None  # a spoken line is on screen only while it is said
        if gfx and k in ('place', 'title'): gfx = None
    total = at + 2.2
    voices = np.zeros((int(total * SR), 2)); score = np.zeros_like(voices)
    for s, x, v in wav:
        add(voices, x, s, 1.0, {'f': .38, 'm': .62}.get(e['cast'].get(v), .5))
    # score: the film's own style (score.py, music.json). A little of it under the opening, the whole band once the law is named, home at the end.
    title = next(b['s'] for b in beats if (b['g'] or {}).get('k') == 'title'); law = beats[-1]['s']
    x = play(MUSIC['films'][e['id']], total, e['n'], title, law); score[:len(x)] += x[:len(score)]
    for a, b in zip(beats, beats[1:]):
        if b['i'] != a['i'] and abs(b['s'] - title) > 1: add(score, riser(.5), b['s'] - .5, .18)
    # duck the score under speech
    e_ = np.abs(voices).max(1); hop = SR // 100; e_ = e_[: len(e_) // hop * hop].reshape(-1, hop).max(1) > .02
    g = np.ones(len(e_)); cur = 1.
    for j, on in enumerate(e_):
        cur += ((.42 if on else 1.) - cur) * (.12 if on else .022); g[j] = cur
    score *= np.interp(np.arange(len(score)) / hop, np.arange(len(g)), g)[:, None]
    on = voices[:, 0] != 0; power = lambda v: np.sqrt((v[on] ** 2).mean())
    score *= power(voices) / power(score) * 10 ** (-(20 + MUSIC['lower'].get(e['id'], 0)) / 20)   # the band sits 20 dB under the voice, whatever its style; music.json can set one film lower
    fade = np.clip((total - np.arange(len(score)) / SR) / 2.0, 0, 1)[:, None]
    mix = voices + score * fade
    f = os.path.join(out, e['id'] + '.mp3')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11,alimiter=limit=.66:level=0', '-ar', str(SR), '-b:a', '64k', f],
                   input=mix.astype(np.float32).tobytes(), check=True)
    print(f"{e['id']}: {int(total // 60)}:{int(total % 60):02d}, {os.path.getsize(f) // 1024} KB, {MUSIC['films'][e['id']]}", flush=True)
    return {**{k: e[k] for k in ('id', 'n', 'title', 'line', 'level', 'chapter', 'poster', 'fx', 'focus', 'sources', 'note') if k in e}, 'dur': round(total, 2), 'beats': beats}


SHOTS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shots.json')))


def shoot(f):
    """How each shot looks and moves (shots.json; components/watch/Stage.tsx): "look move tone", from that beat on."""
    for i, c in SHOTS.get(f['id'], {}).items(): f['beats'][int(i)]['c'] = c
    return f


ASKS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'asks.json')))


def ask(f):
    """The film stops just before the beat that answers the question."""
    a = ASKS.get(f['id'])
    return {**f, 'ask': {'s': round(f['beats'][a['beat']]['s'] - .2, 2), **{k: a[k] for k in ('q', 'opts', 'ans')}}} if a else f


ROWS = ['Clarity and Communication', 'What the Research Says', 'Crossed Wires', 'Power', 'Boardroom Fiction', 'Strategy and Legacy', 'The American Decoder', 'Execution', 'Say It So It Lands',
        'Network Effect', 'The Promotion Game', 'Personal Brand', 'Leading Americans', 'In the Room', 'The Numbers Room', 'Outside the Office']

if __name__ == '__main__':
    if sys.argv[1] == 'asks':
        for i in {**ASKS, **SHOTS}:
            p = os.path.join(sys.argv[2], 'film', i + '.json'); f = ask(shoot(json.load(open(p)))); json.dump(f, open(p, 'w'), ensure_ascii=False)
        sys.exit(print(len(ASKS), 'films ask,', len(SHOTS), 'are staged'))
    src, clips, out = sys.argv[1:4]; os.makedirs(os.path.join(out, 'film'), exist_ok=True)
    films = json.load(open(src))
    with cf.ProcessPoolExecutor(os.cpu_count()) as ex:
        done = list(ex.map(film, films, [clips] * len(films), [out] * len(films)))
    for f in done: json.dump(ask(shoot(f)), open(os.path.join(out, 'film', f['id'] + '.json'), 'w'), ensure_ascii=False)
    with open(os.path.join(out, 'films.json'), 'a+') as p:
        fcntl.flock(p, fcntl.LOCK_EX); p.seek(0); have = {f['id']: f for f in json.loads(p.read() or '[]')}
        have.update({f['id']: {k: f[k] for k in ('id', 'n', 'title', 'line', 'level', 'chapter', 'poster', 'dur')} for f in done})
        p.seek(0); p.truncate(); json.dump(sorted(have.values(), key=lambda f: (ROWS.index(f['chapter']), f['n'])), p, ensure_ascii=False); print(len(have), 'films')
