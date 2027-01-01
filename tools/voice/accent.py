#!/usr/bin/env python3
"""accent.py — the accent coach's clips. A coach that says the wrong beat is worse than none, so every clip is judged blind.

    npx tsx tools/voice/accent.ts > lines.json
    TTS_MODEL=… ASR_MODEL=… NAMES_MODEL=… python3 tools/voice/accent.py lines.json    # only what is missing
A word: said at the end of a sentence and cut out; judges pick which beat was strongest. A pair (vest/west): judges pick
which of the two was said. A sentence: transcribed back. The best of several takes is kept; one that fails is left out.
"""
import base64, concurrent.futures as cf, difflib, json, os, random, re, subprocess, sys
import record as r
try:
    import cmudict
    CMU = cmudict.dict()
except ImportError:
    CMU = {}

# The day about the T that goes missing: written the way it is said, or the voice puts the T back.
SPOKEN = {'twenty': 'twenny', 'internet': 'innernet', 'center': 'senner', 'plenty': 'plenny', 'wanted': 'wonnid', 'winter': 'winner', 'printer': 'prinner', 'county': 'cowny'}

SMALL = set('a an the of to and for your our in on it at is me by my'.split())

VOICE = os.environ.get('COACH_VOICE', 'Vindemiatrix')
votes = cf.ThreadPoolExecutor(64)


def ask(wav, q, opts):
    o = random.sample(opts, len(opts))
    d = r.post(os.environ['NAMES_MODEL'], {'contents': [{'parts': [{'inlineData': {'mimeType': 'audio/wav', 'data': base64.b64encode(wav).decode()}},
        {'text': q + '\n' + '\n'.join(f'{i + 1}. {x}' for i, x in enumerate(o)) + '\nReply with the number only.'}]}]})
    g = re.search(r'\d', d['candidates'][0]['content']['parts'][-1].get('text', ''))
    return o[(int(g[0]) - 1) % len(o)] if g else ''


def hear(wav):
    d = r.post(r.ASR, {'contents': [{'parts': [{'inlineData': {'mimeType': 'audio/wav', 'data': base64.b64encode(wav).decode()}}, {'text': 'Transcribe this audio verbatim. Output only the words spoken.'}]}]})
    return d['candidates'][0]['content']['parts'][0].get('text', '')


def alike(a, b):
    """The same word to the ear: two and to, right and write."""
    a, b = ''.join(r.words(a)), ''.join(r.words(b))
    return a == b or bool({tuple(x) for x in CMU.get(a, [])} & {tuple(x) for x in CMU.get(b, [])})


def grade(c, wav):
    """0 to 1."""
    if c['kind'] == 'sentence':
        return difflib.SequenceMatcher(None, r.words(c['text']), r.words(hear(wav)), autojunk=False).ratio()
    if c['kind'] == 'pair':
        return sum(votes.map(lambda _: ask(wav, 'Judging only by sound, which word is said in this clip?', [c['text'], c['other']]) == c['text'], range(6))) / 6
    if c['kind'] == 'phrase':  # which word carries it; the little words are never in the running
        ws = re.split(r'[\s-]+', c['text'])
        if difflib.SequenceMatcher(None, r.words(c['text']), r.words(hear(wav)), autojunk=False).ratio() < .88:
            return 0
        opts = [' '.join(w.upper() if i == k else w.lower() for i, w in enumerate(ws)) for k in range(len(ws)) if k == c['star'] or ws[k].lower() not in SMALL]
        if len(opts) < 2:
            return 1
        return sum(votes.map(lambda _: ask(wav, f'The phrase "{c["text"]}" is said in this clip. Judging only by sound, which word (in capitals) is the strongest?', opts) == ' '.join(w.upper() if i == c['star'] else w.lower() for i, w in enumerate(ws)), range(6))) / 6
    beats = [b.lower() for b in c['say']]
    if len(beats) == 1:
        return 1 if alike(hear(wav), c['text']) else 0
    opts = ['-'.join(b.upper() if i == k else b for i, b in enumerate(beats)) for k in range(len(beats))]
    return sum(votes.map(lambda _: ask(wav, f'The word "{c["text"]}" is said in this clip. Judging only by sound, which syllable (in capitals) is the strongest?', opts) == opts[c['stress']], range(6))) / 6


def lean(c):
    """What the voice is given. LEAN=1, for a second try: the word that carries a phrase is written in capitals."""
    if c['kind'] != 'phrase' or not os.environ.get('LEAN'):
        return SPOKEN.get(c['text'], c['text'])
    i = iter(range(99))
    return re.sub(r'[^\s-]+', lambda m: m[0].upper() if next(i) == c['star'] else m[0], c['text'])


def one(c):
    out = os.path.join(r.OUT, c['id'] + '.mp3')
    best = (-1, b'')
    for turn in range(7):
        try:
            wav = r.riff(r.samples(r.speak(c['text'], VOICE))) if c['kind'] == 'sentence' else r.last_word(r.speak(f"The {'phrase' if c['kind'] == 'phrase' else 'word'} is... {lean(c)}.", VOICE))
            secs = len(wav) / 48000
            if c['kind'] != 'sentence' and not .25 < secs < (3.6 if c['kind'] == 'phrase' else 2.2):
                continue
            best = max(best, (grade(c, wav), wav), key=lambda t: t[0])
        except Exception as e:
            err = str(e)[:80]
        if best[0] >= .99:
            break
    if best[0] < .83:
        return f"LEFT OUT {c['kind']} {c['text']!r} {best[0]:.2f}"
    tmp = os.path.join(r.TMP, c['id'] + '.mp3')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '-', '-af', 'adelay=60,apad=pad_dur=0.12,loudnorm=I=-17:TP=-1.5', '-ar', '24000', '-b:a', '64k', tmp], input=best[1], check=True)
    os.replace(tmp, out)
    return ''


if __name__ == '__main__':
    os.makedirs(r.TMP, exist_ok=True)
    todo = [c for c in json.load(open(sys.argv[1])) if not os.path.exists(os.path.join(r.OUT, c['id'] + '.mp3'))]
    print(len(todo), 'to record', flush=True)
    with cf.ThreadPoolExecutor(int(os.environ.get('TTS_WORKERS', 40))) as ex:
        bad = [x for x in ex.map(one, todo) if x]
    print('\n'.join(bad) or 'none left out')
