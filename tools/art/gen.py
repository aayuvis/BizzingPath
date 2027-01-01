#!/usr/bin/env python3
"""gen.py — Uprooters Club's brand mark and photography, made with a Gemini image model.

Theme: docs/design/THEME.md. Portraits follow the owner's camera spec.
No image may carry text, logos, readable screens, flags or stereotyped dress — the
app sets every word itself.

    python3 tools/art/gen.py                         # everything missing
    python3 tools/art/gen.py --only mark-a,photo-l3
    python3 tools/art/gen.py --force --only photo-today

The key is read from $GKEY_FILE or /root/.gkey (never the repo, never printed).
Raw PNGs land in tools/art/raw/ (gitignored). LOOK at them, then run process.py.
"""
import base64, json, os, sys, time, urllib.request, concurrent.futures as cf

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, 'raw')
os.makedirs(RAW, exist_ok=True)
KEY = open(os.environ.get('GKEY_FILE', '/root/.gkey')).read().strip()
# Image model ids come from the environment (CLAUDE.md: never hard-coded), tried in order.
MODELS = [m for m in os.environ.get('NB_MODELS', '').split(',') if m]
if not MODELS:
    sys.exit('Set NB_MODELS to a comma-separated list of image model ids (see .env.example).')

CAMERA = (
    "Hyper-realistic editorial photograph. Shot on a Leica M11 with a 50mm Summilux at f/1.4, ISO 150: "
    "shallow depth of field, creamy background with soft round bokeh balls, natural skin texture, "
    "true-to-life colour with a cool, slightly desaturated grade (midnight navy, slate, chalk white, a touch of brass). "
)
RULES = (
    " Ordinary modern business clothing; no costumes, no traditional dress, no flags, no stereotyped gestures. "
    "ABSOLUTELY NO TEXT anywhere: no words, letters, numbers, logos, brand names, signage, or readable screens "
    "(any laptop or phone screen is dark or seen from behind; any laptop is a plain unbranded matte grey slab with no logo on the lid). No watermark. No ghostly blurs, light leaks or translucent shapes in the foreground. Not a stock-photo cliché: no thumbs-up, "
    "no handshake-to-camera, no pointing at a chart. Natural, candid, dignified."
)
LIGHT_R = "Light falls from the top right. "
LIGHT_L = "Light falls from the top left. "


def photo(subject, light=LIGHT_R):
    return CAMERA + light + subject + RULES


MARK = (
    "A premium brand emblem for a career-coaching app for global executives. Flat vector logo mark, centred on a plain "
    "solid midnight-navy (#0A1630) square background with generous empty margin. The mark: {idea} "
    "Colours: cobalt blue (#1F4FD1 and a lighter #7EA2FF) and a thin line of brushed brass gold (#C9A45E) only. "
    "Geometric, minimal, precise, timeless, like a private bank or an airline. Crisp edges, no gradients except "
    "very subtle, no texture, no shadow, no 3D. ABSOLUTELY NO LETTERS, no text, no monogram, no words, no numbers. "
    "No crown, no chess piece, no globe, no flag, no mascot, no bee, no sparkle or asterisk."
)

JOBS = {
    # ── brand marks: four ideas, one is chosen after looking ──────────────
    'mark-a': (MARK.format(idea="a single continuous path that rises from bottom left to top right in two clean "
                           "steps, like a route on a map turning into an upward arrow, drawn as one thick cobalt stroke "
                           "with rounded ends, with a small brass dot where the path ends."), '1:1'),
    'mark-b': (MARK.format(idea="three short parallel cobalt bars of increasing height, slanted forward like a path "
                           "climbing a hill, with a thin brass horizon line beneath them."), '1:1'),
    'mark-c': (MARK.format(idea="a meridian: a perfect thin brass circle with a bold cobalt path crossing it from the "
                           "lower left to the upper right in a gentle S-curve, the path extending just beyond the circle."), '1:1'),
    'mark-d': (MARK.format(idea="two cobalt chevrons stacked, pointing up and to the right, forming a path forward, "
                           "the upper chevron lighter blue, a thin brass underline below both."), '1:1'),

    # ── the hero on Today and the welcome ────────────────────────────────
    'photo-accent': (photo("Close portrait of an East Asian woman in her thirties in a dark blazer mid-word, speaking warmly to a colleague "
        "just out of frame, lips clearly shaping a sound, evening city lights as large soft bokeh behind her, light from the top left."), '4:5'),
    'photo-today': (photo("A confident South Asian woman in her thirties, a senior engineer, standing by the floor-to-"
                          "ceiling window of a modern Manhattan office at early morning, coffee in hand, looking out over "
                          "the city with quiet focus. Blue-hour city lights in soft bokeh behind her. Wide composition with "
                          "her on the right third, open space on the left."), '16:9'),
    'photo-welcome': (photo("A small group of colleagues of different backgrounds — an East Asian man, a white American "
                            "woman, a South Asian man and a Black American woman — mid-conversation around a high table in a "
                            "bright Chicago office, laughing naturally, laptops closed. Wide composition, people on the right "
                            "two thirds.", LIGHT_L), '16:9'),

    # ── one per level: who the level is for, in the moment it is about ───
    'photo-l0': (photo("A Japanese man in his late twenties on his first week at a US tech company in Seattle, walking "
                       "through a glass-walled lobby with a new badge clipped to his jacket (badge blank), alert and a "
                       "little uncertain, rain-soft daylight. Wide composition."), '16:9'),
    'photo-l1': (photo("A Korean woman in her thirties speaking up in a small team meeting in an Austin office, "
                       "colleagues listening, she gestures lightly while making a point, warm engagement. Wide composition.",
                       LIGHT_L), '16:9'),
    'photo-l2': (photo("A Chinese product manager in her thirties in a one-on-one with an older "
                       "white American woman executive in a small glass meeting room in San Francisco, both leaning in, a "
                       "notebook open, a serious, encouraging conversation. Wide composition."), '16:9'),
    'photo-l3': (photo("A German man in his forties leading a mixed team of six — Americans and colleagues of Indian, "
                       "Latino and East Asian background — standing in a loose circle in an open-plan Detroit engineering office with "
                       "bare brick walls and no whiteboards, no screens and no paper in view. He listens while a "
                       "younger colleague speaks. Wide composition.", LIGHT_L), '16:9'),
    # the cover of 24 Laws of Leadership: three ideas, one is chosen after looking
    'photo-laws-a': (photo("Low camera at table height, looking down the length of a long dark walnut boardroom table. At the far "
                           "end, in sharp focus and in the centre of the frame, an Indian woman in her forties in a sharp black suit "
                           "stands with both hands planted on the table, leaning slightly forward, calm and certain, eyes straight into "
                           "the lens. Three colleagues on each side are seated, out of focus, all turned toward her. Behind her, floor-to-ceiling "
                           "glass and a storm-dark city at dusk with one band of warm light breaking under the clouds. Dramatic, cinematic contrast, "
                           "deep blacks. Her whole head and both hands are well inside the middle half of the frame."), '4:3'),
    'photo-laws-b': (photo("Seen from behind, from the back of the stage: an Indian man in his forties in a dark suit stands alone at the "
                           "centre of the frame, feet planted, facing a huge dark auditorium of hundreds of seated professionals who are all looking up "
                           "at him. One hard white spotlight from above outlines his shoulders and hair with a bright rim; dust hangs in the beam. "
                           "No screen and no lectern. Dramatic, cinematic contrast, deep blacks. Head and shoulders well inside the middle of the frame."), '4:3'),
    'photo-laws-c': (photo("Waist-up portrait of an Indian man in his late forties with a little grey at the temples, in a charcoal suit and open collar, "
                           "at the front of a team of five that stands behind him in a dark glass lobby, out of focus. He looks straight into the lens, "
                           "still and certain, a hint of warmth in the eyes, hands relaxed at his sides. Strong side light carves one half of his face; "
                           "night city lights behind as large round bokeh. Dramatic, cinematic contrast, deep blacks. His face is in the centre of the frame."), '4:3'),
    'photo-l4': (photo("An Indian executive woman in her fifties at the head of a long walnut boardroom table in a "
                       "high-floor New York office at dusk, directors seated along the table, she speaks calmly with "
                       "authority, city lights in bokeh through the windows. Wide composition."), '16:9'),
    'photo-ad': (photo("An American manager, a white man in his forties, on a phone call with earbuds in a quiet home office in "
                       "Denver, no laptop and no screens on the desk, only a mug and a closed leather notebook, warm "
                       "morning light, he listens attentively with a hand at his chin. Wide composition.", LIGHT_L), '16:9'),

    # ── the tabs ─────────────────────────────────────────────────────────
    'photo-tomorrow': (photo("A Korean man in his thirties preparing late in the evening for a big meeting "
                             "tomorrow, at a desk in a dim hotel room in Atlanta, one warm desk lamp, writing in a "
                             "notebook seen edge-on so no page is visible, no laptop on the desk, focused and calm. Wide composition."), '16:9'),
    'photo-practice': (photo("A Chinese man in his forties rehearsing a presentation aloud alone in an empty small "
                             "conference room in Boston, standing, mid-sentence, natural hand gesture, soft window light, the room behind him clean "
                             "and empty with a matte wall. "
                             "Wide composition.", LIGHT_L), '16:9'),
}

# ── the colleagues in the Daily's Comeback round: face to face, waiting for your answer ──
_WHO = {
    'face-f1': "an American woman in her fifties, a white vice president with short silver hair, one eyebrow slightly raised, sceptical but fair",
    'face-f2': "an American woman in her thirties, a Latina recruiter with dark wavy hair, friendly, head tilted, expecting a reply",
    'face-f3': "a Black American woman in her forties, a director with natural short hair, arms folded, calm and testing",
    'face-f4': "an American woman in her sixties, a white senior executive with glasses, half-smile, curious",
    'face-m1': "a white American man in his forties, an engineering manager with light stubble, brow slightly furrowed, impatient but decent",
    'face-m2': "a Black American man in his thirties, an analyst in a plain shirt, chin up, a little defensive",
    'face-m3': "an American man in his fifties, a white senior engineer with a grey beard, blunt, unimpressed, not unkind",
    'face-m4': "a Latino American man in his forties, a senior peer in a navy jacket, confident half-smile, leaning in",
}
for _i, (_k, _w) in enumerate(_WHO.items()):
    JOBS[_k] = (photo(f"Chest-up portrait of {_w}. The person sits across a meeting table and looks straight into the camera, as if they "
                      "have just said something and are waiting for an answer. Mouth closed. Dark, softly lit modern office behind, almost black at the "
                      "edges, the face clearly lit. Head in the upper half of the frame, the lower third falls into shadow. ",
                      LIGHT_L if _i % 2 else LIGHT_R), '4:5')


# ── one scene per lesson (tools/art/scenes.py) ────────────────────────────
from scenes import CAMERA as FILM, SCENES  # noqa: E402

JOBS.update({f'scene-{k}': (FILM + v + RULES, '4:5') for k, v in SCENES.items()})

from watch import NO as FULL, STILLS  # noqa: E402

JOBS.update({f'watch-{k}': ((v if v.startswith('Hyper') else FILM + v) + FULL, '4:5') for k, v in STILLS.items()})


def call(model, prompt, ratio):
    body = {"contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": {"aspectRatio": ratio}}}
    req = urllib.request.Request(
        f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
        data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "x-goog-api-key": KEY})
    with urllib.request.urlopen(req, timeout=240) as r:
        d = json.load(r)
    for c in d.get('candidates', []):
        for p in c.get('content', {}).get('parts', []):
            if 'inlineData' in p:
                return base64.b64decode(p['inlineData']['data'])
    raise RuntimeError('no image in response: ' + json.dumps(d)[:300])


def run(name):
    prompt, ratio = JOBS[name]
    out = os.path.join(RAW, name + '.png')
    msg = ''
    for attempt in range(6):
        model = MODELS[attempt % len(MODELS)]
        try:
            img = call(model, prompt, ratio)
            open(out, 'wb').write(img)
            return f'{name}: ok ({model}, {len(img)//1024} KB)'
        except Exception as e:
            msg = str(e)[:160]
            time.sleep(4 + attempt * 6)
    return f'{name}: FAILED — {msg}'


if __name__ == '__main__':
    only = next((a.split('=', 1)[1] if '=' in a else sys.argv[sys.argv.index(a) + 1]
                 for a in sys.argv if a.startswith('--only')), None)
    names = only.split(',') if only else list(JOBS)
    if '--force' not in sys.argv:
        names = [n for n in names if not os.path.exists(os.path.join(RAW, n + '.png'))]
    with cf.ThreadPoolExecutor(int(os.environ.get('NB_WORKERS', '6'))) as ex:
        for line in ex.map(run, names):
            print(line, flush=True)
