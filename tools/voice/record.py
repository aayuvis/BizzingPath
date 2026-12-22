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
NUM = set('zero one two three four five six seven eight nine ten eleven twelve fifteen twenty thirty forty fifty sixty seventy eighty ninety '
          'hundred thousand million percent dollars dollar first second third a and oh point'.split())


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


def words(s):
    """Letters only, no spaces: numbers are left out (18 / eighteen) and "end-to-end" equals "end to end"."""
    ws = re.sub(r"[^a-z0-9 ]", ' ', re.sub(r"[’']", '', s.lower())).split()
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


def said(c):
    """A film character's mood goes in as director's notes; the transcript check below throws out any take that reads them aloud."""
    return f"### DIRECTOR'S NOTES\nStyle: {c['mood']}\n### TRANSCRIPT\n{c['text']}" if c.get('mood') and not c.get('bare') else c['text']


def record(c):
    out = os.path.join(OUT, c['id'] + '.mp3')
    why = ''
    full = c
    for turn in range(10 if c.get('mood') else 3):
        c = {**full, 'bare': turn >= 5}  # some lines always read the notes out: say them plainly in the same voice
        try:
            d = post(TTS, {'contents': [{'parts': [{'text': said(c)}]}], 'generationConfig': {'responseModalities': ['AUDIO'], 'speechConfig': {
                'languageCode': 'en-US', 'voiceConfig': {'prebuiltVoiceConfig': {'voiceName': VOICES.get(c['voice'], c['voice'])}}}}})
            wav = base64.b64decode(d['candidates'][0]['content']['parts'][0]['inlineData']['data'])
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
        if like < 0.88:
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
