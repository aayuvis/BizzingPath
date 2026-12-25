#!/usr/bin/env python3
"""record.py — the app's narration, in American English (en-US), with a Gemini voice model.

    npx tsx tools/voice/clips.ts > /tmp/clips.json
    TTS_MODEL=… ASR_MODEL=… python3 tools/voice/record.py /tmp/clips.json   # only what is missing

The text sent is the lesson's own words and nothing else: this model reads any style
instruction aloud. Every clip is transcribed back and compared with its text; one that
does not match is recorded again, and left out after three tries (the device's own
en-US voice reads it then). Key: $GKEY_FILE or /root/.gkey — never in the repo, never printed.
"""
import base64, concurrent.futures as cf, difflib, json, os, re, subprocess, sys, time, urllib.error, urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, os.environ.get('VOICE_OUT', 'public/audio'))
TMP = os.path.join(ROOT, 'node_modules/.cache/voice')  # same disk, so the move is instant
KEY = open(os.environ.get('GKEY_FILE', '/root/.gkey')).read().strip()
TTS, ASR = os.environ.get('TTS_MODEL'), os.environ.get('ASR_MODEL')
if not (TTS and ASR):
    sys.exit('Set TTS_MODEL and ASR_MODEL (see .env.example).')
VOICES = {'narrator': 'Sulafat', 'face-f1': 'Gacrux', 'face-f2': 'Aoede', 'face-f3': 'Kore', 'face-f4': 'Vindemiatrix',
          'face-m1': 'Iapetus', 'face-m2': 'Puck', 'face-m3': 'Algenib', 'face-m4': 'Orus',
          'host': os.environ.get('HOST_VOICE', 'Charon')}  # the audio films
NUM = set('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety '
          'hundred thousand million percent dollars dollar first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth twentieth thirtieth ninetieth fifteenth hundredth a and oh point'.split())

NAMES = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'names.json')))  # foreign names, in their own script


def post(model, body):
    for k in range(7):
        try:
            r = urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent',
                                       data=json.dumps(body).encode(), headers={'Content-Type': 'application/json', 'x-goog-api-key': KEY})
            return json.load(urllib.request.urlopen(r, timeout=120))
        except urllib.error.HTTPError as e:
            if e.code not in (429, 500, 502, 503, 504) or k == 6:
                raise RuntimeError(f'{e.code} {e.read()[:200]}')
        except OSError:
            if k == 6:
                raise
        time.sleep(3 * 2 ** k)


# Names the transcriber spells its own way, though they sound the same.
SAME = {'may': 'mei', 'mira': 'meera', 'sua': 'sooah', 'sooa': 'sooah'}


# Fast speech, written the way the transcriber writes it.
MELT = {'whaddaya': 'what do you', 'gonna': 'going to', 'wanna': 'want to', 'gimme': 'give me', 'lemme': 'let me', 'dunno': 'dont know', 'didja': 'did you',
        'whatcha': 'what you', 'whatre': 'what', 'couldja': 'could you', 'outta': 'out of', 'gotta': 'got to', 'kinda': 'kind of', 'sorta': 'sort of'}


def words(s):
    """Letters only, no spaces: numbers are left out (18 / eighteen) and "end-to-end" equals "end to end"."""
    ws = re.sub(r"[^a-z0-9 ]", ' ', re.sub(r"[’']", '', s.lower())).split()
    ws = ' '.join(MELT.get(w, w) for w in ws).split()
    ws = [SAME.get(w, w) for w in ws]
    return ''.join(w for w in ws if not re.search(r'\d', w) and w not in NUM)


def pitch(wav):
    """Median pitch in Hz: a character has to sound like the person on screen."""
    import numpy as np
    x = np.frombuffer(wav[len(wav) % 2:], np.int16).astype(float)[22:]
    x = x[: len(x) // 2 * 2].reshape(-1, 2).mean(1) / 32768  # 24 kHz → 12 kHz
    out = []
    for i in range(0, len(x) - 768, 768):
        w = x[i:i + 768] - x[i:i + 768].mean()
        a = np.correlate(w, w, 'full')[767:]
        k = 40 + a[40:172].argmax()
        if a[0] > 1.5 and a[k] > .55 * a[0]:
            out.append(12000 / k)
    return float(np.median(out)) if out else 0


def native(wav, word, votes=8):
    """Is a foreign name said as its own people say it? Blind: the choices are shuffled and the right one is not marked.
    Transcription cannot tell (it hears the name it expects). Checked against a take the owner had marked wrong."""
    import random
    n = NAMES[word]
    data = base64.b64encode(wav).decode()

    def vote(_):
        o = random.sample([n['right'], *n['wrong']], len(n['wrong']) + 1)
        ask = (f'A foreign name (about like "{word}") is spoken in this clip. The speaker may have mispronounced it. Judging only by sound - which syllable is stressed '
               'and longest, and the consonants - which spelling matches what was SAID?\n' + '\n'.join(f'{i + 1}. {x}' for i, x in enumerate(o)) + '\nReply with the number only.')
        d = post(os.environ['NAMES_MODEL'], {'contents': [{'parts': [{'inlineData': {'mimeType': 'audio/wav', 'data': data}}, {'text': ask}]}]})
        got = re.search(r'\d', d['candidates'][0]['content']['parts'][-1].get('text', ''))
        return bool(got) and o[(int(got[0]) - 1) % len(o)] == n['right']
    with cf.ThreadPoolExecutor(votes) as ex:
        return sum(ex.map(vote, range(votes)))


def speak(text, voice, lang='en-US'):
    d = post(TTS, {'contents': [{'parts': [{'text': text}]}], 'generationConfig': {'responseModalities': ['AUDIO'], 'speechConfig': {
        'languageCode': lang, 'voiceConfig': {'prebuiltVoiceConfig': {'voiceName': VOICES.get(voice, voice)}}}}})
    return base64.b64decode(d['candidates'][0]['content']['parts'][0]['inlineData']['data'])


def samples(wav):
    import numpy as np
    if wav[:4] == b'RIFF':  # only the data chunk: the file carries a tag after it, which played as a burst of noise
        i = wav.index(b'data')
        wav = wav[i + 8:i + 8 + int.from_bytes(wav[i + 4:i + 8], 'little')]
    return np.frombuffer(wav[: len(wav) // 2 * 2], np.int16).astype(float) / 32768


def riff(x):
    import numpy as np, struct
    pcm = (np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes()
    return b'RIFF' + struct.pack('<I', 36 + len(pcm)) + b'WAVEfmt ' + struct.pack('<IHHIIHH', 16, 1, 1, 24000, 48000, 2, 16) + b'data' + struct.pack('<I', len(pcm)) + pcm


def last_word(wav):
    """The name is said after a pause ("his name is … Shivaji"): a word alone is clipped, a word that ends a sentence is not."""
    import numpy as np
    x = samples(wav)
    e = np.abs(x[: len(x) // 240 * 240]).reshape(-1, 240).max(1) > .012
    on = np.where(e)[0]
    gaps = [(b - a, b) for a, b in zip(on, on[1:]) if b - a > 14]
    if not gaps:
        raise RuntimeError('no pause before the name')
    return riff(x[max(0, max(gaps)[1] - 3) * 240:])


def best_name(name, voice, takes=8):
    """Several takes at once, the best one kept."""
    def one(_):
        try:
            w = last_word(speak(NAMES[name]['text'], voice, NAMES[name]['lang']))
            return native(w, name), w
        except RuntimeError:
            return 0, b''
    with cf.ThreadPoolExecutor(takes) as ex:
        return max(ex.map(one, range(takes)), key=lambda t: t[0])


def sew(c, names):
    """An American-English voice cannot say these names, but the same voice can in their own language: the sentence is
    recorded in pieces and the name set into it, level-matched, with a breath either side."""
    import numpy as np
    out = []
    for piece in re.split('(' + '|'.join(names) + ')', c['text']):
        if not re.search(r'[A-Za-z]', piece):
            continue
        if piece in names:
            score, wav = best_name(piece, c['voice'])
            if score < 7:
                raise RuntimeError(f'{piece}: best take {score} of 8')
        else:
            wav = speak(re.sub(r'^\W+', '', piece).strip(), c['voice'])
        x = samples(wav)
        on = np.where(np.abs(x) > .012)[0]
        x = x[max(0, on[0] - 480):on[-1] + 1400]
        out += [x * (.1 / np.sqrt((x[np.abs(x) > .02] ** 2).mean())), np.zeros(int(24000 * (.05 if piece not in names else .2)))]
    return riff(np.concatenate(out))


def said(c):
    """A film character's mood goes in as director's notes; the transcript check below throws out any take that reads them aloud."""
    return f"### DIRECTOR'S NOTES\nStyle: {c['mood']}\n### TRANSCRIPT\n{c['text']}" if c.get('mood') and not c.get('bare') else c['text']


def record(c):
    out = os.path.join(OUT, c['id'] + '.mp3')
    why = ''
    full = c
    names = [n for n in NAMES if n in c['text']] if c.get('names') else []
    for turn in range(10 if c.get('mood') else 3):
        c = {**full, 'bare': turn >= 5}  # some lines always read the notes out: say them plainly in the same voice
        try:
            if names:  # four whole sentences, and the one whose names sound most native where they stand
                with cf.ThreadPoolExecutor(4) as ex:
                    tries = [f for f in [ex.submit(sew, c, names) for _ in range(4)] if not f.exception()]
                if not tries:
                    raise RuntimeError('no take said the name right')
                score, wav = max(((min(native(f.result(), n) for n in names), f.result()) for f in tries), key=lambda t: t[0])
                print(f"{names} in the line: {score} of 8", flush=True)
                if score < 6:
                    raise RuntimeError(f"{names}: only {score} of 8")
            else:
                wav = speak(said(c), c['voice'])
            a = post(ASR, {'contents': [{'parts': [{'inlineData': {'mimeType': 'audio/wav', 'data': base64.b64encode(wav).decode()}},
                                                   {'text': 'Transcribe this audio verbatim. Output only the words spoken.'}]}]})
            heard = a['candidates'][0]['content']['parts'][0]['text']
        except Exception as e:
            why = str(e)[:160]
            continue
        x, y = words(c['text']), words(heard)
        like = difflib.SequenceMatcher(None, x, y, autojunk=False).ratio() if x else 1
        long = c.get('mood') and len(wav) / 48000 > len(c['text'].split()) * .5 + 2
        if long or (c.get('mood') and (like < 0.94 or re.search(r"director|accent|transcript|\bstyle\b", heard, re.I))):
            why = f'{like:.2f} {len(wav) / 48000:.1f}s heard: {heard[:120]!r}'
            continue
        if c.get('sex') and 'shout' not in c['mood']:
            hz = pitch(wav)
            if hz and ((c['sex'] == 'm' and hz > 172) or (c['sex'] == 'f' and hz < 158)):
                why = f'{hz:.0f} Hz for {c["sex"]}'
                continue
        if like < (0.8 if names else 0.88):
            why = f'{like:.2f} heard: {heard[:120]!r}'
            continue
        tmp = os.path.join(TMP, c['id'] + '.mp3')  # never half a file in the site folder
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', 'pipe:0', '-af', 'silenceremove=start_periods=1:start_threshold=-50dB,loudnorm=I=-17:TP=-1.5',
                        '-ar', '24000', '-ac', '1', '-b:a', os.environ.get('VOICE_RATE', '32k'), tmp], input=wav, check=True)
        os.replace(tmp, out)
        return None
    return f"{c['id']} {c['text'][:70]!r}: {why}"


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(TMP, exist_ok=True)
    clips = json.load(open(sys.argv[1]))
    todo = [c for c in clips if not os.path.exists(os.path.join(OUT, c['id'] + '.mp3'))]
    print(len(clips), 'clips,', len(todo), 'to record', flush=True)
    bad = []
    with cf.ThreadPoolExecutor(int(os.environ.get('TTS_WORKERS', '16'))) as ex:
        for i, r in enumerate(ex.map(record, todo), 1):
            if r:
                bad.append(r)
                print('LEFT OUT', r, flush=True)
            if i % 100 == 0:
                print(i, 'done', flush=True)
    print('finished;', len(bad), 'left out')
