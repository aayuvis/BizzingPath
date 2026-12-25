#!/usr/bin/env python3
"""lookbook.py: the women's lookbook of the styling guide. Twelve women, twelve striking business looks, each photographed whole.

    NB_MODELS=… python3 tools/art/lookbook.py [id,id]   → tools/art/raw/look/<id>.png (only what is missing). Look at every one.
"""
import base64, concurrent.futures as cf, json, os, sys, time, urllib.error, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__)); RAW = os.path.join(HERE, 'raw', 'look')
STYLE = ("Full-length editorial fashion photograph for a business style guide. {who} {pose} {wears} {place} Polished, striking and fully appropriate at work: "
         "beautifully tailored, true cloth texture, styled hair, natural make-up, poised and self-assured. Hyper-realistic, 50mm lens at f/1.4, soft bokeh, light from the top left. "
         "Head to toe in frame with space above and below. No text, no logos. One single photograph, not a collage.")
LOOKS = json.load(open(os.path.join(HERE, 'next', 'lookbook.json')))


def draw(l):
    out = f"{RAW}/{l['id']}.png"
    if os.path.exists(out): return f"{l['id']}: have it"
    body = json.dumps({'contents': [{'parts': [{'text': STYLE.format(**l)}]}], 'generationConfig': {'responseModalities': ['IMAGE'], 'imageConfig': {'aspectRatio': '9:16'}}}).encode()
    why = ''
    for n, model in enumerate(os.environ['NB_MODELS'].split(',') * 2):
        r = urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent', body,
                                   {'Content-Type': 'application/json', 'x-goog-api-key': open(os.environ.get('GKEY_FILE', '/root/.gkey')).read().strip()})
        try:
            got = json.load(urllib.request.urlopen(r, timeout=100))['candidates'][0]['content']['parts']
            open(out, 'wb').write(base64.b64decode(next(p['inlineData']['data'] for p in got if 'inlineData' in p))); return f"{l['id']}: ok"
        except urllib.error.HTTPError as e:
            if e.code == 402: return f"{l['id']}: no credits left"
            why = str(e)
        except Exception as e: why = str(e)[:120]
        time.sleep(2 * n)
    return f"{l['id']}: {why}"


if __name__ == '__main__':
    os.makedirs(RAW, exist_ok=True); want = sys.argv[1].split(',') if len(sys.argv) > 1 else [l['id'] for l in LOOKS]
    with cf.ThreadPoolExecutor(4) as ex:
        for line in ex.map(draw, [l for l in LOOKS if l['id'] in want]): print(line, flush=True)
