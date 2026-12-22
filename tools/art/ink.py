#!/usr/bin/env python3
"""ink.py — history is animated, today is photographed. The painted historical frames of the audio films: one hand, and the same faces from frame to frame.

    NB_MODELS=… python3 tools/art/ink.py key1,key2     → tools/art/raw/ink-<key>.png
A frame may name others it must match (ref): those are sent along as the model sheet.
"""
import base64, concurrent.futures as cf, json, os, sys, urllib.request

RAW = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'raw')
STYLE = ("A breathtaking key frame from an epic, high-budget animated film for adults: bold painterly digital brushwork, sculpted light and shadow, "
         "rich saturated colour against deep darks, visible confident brush strokes, dramatic low or wide camera, huge sense of scale, weather and atmosphere in layers, "
         "expressive specific adult-drama faces with realistic proportions, fabric and hair moving in the wind. Museum-quality concept art. "
         "Clearly painted, never a photograph, never 3D, never anime, no outlines, no flat vector shapes, no caricature, nothing childish, dignified and historically careful. ")
FULL = (" Vertical 4:5, the picture runs off all four edges: no border, no margin, no panels. ABSOLUTELY NO TEXT: no letters, numbers or logos. "
        "Faces and action sit in the upper two thirds; the ground at the bottom stays detailed but darker.")
BOY = "the same teenage boy of sixteen, smooth youthful clean-shaven face with no moustache and no beard, slim teenage build, lean, sharp dark eyes, small deep-red turban, cream cotton angarkha tied at the side, red sash, sheathed curved sword, "
FRAMES = {
 '5a': ("Sahyadri mountains of western India, the 1640s, monsoon dawn. Low angle from behind and beside a slim teenage boy of sixteen with a smooth youthful clean-shaven face (no moustache, no beard), small deep-red turban, cream cotton angarkha tied at the side, red sash blowing in the wind, sheathed curved sword, standing on a wet rock edge, his determined face in three-quarter profile, looking up at an immense black-stone hill fort on a cliff above him, a blaze of gold and crimson light breaking through storm cloud behind the fort, waterfalls and mist below.", []),
 '5g': ("Night, a cave mouth in the same mountains: " + BOY + "crouches facing us across a fire, one fist closed over his heart, speaking quietly; six barefoot farm boys of the same age and size, fifteen to seventeen, sit and crouch around the fire at his level, faces blazing orange, eyes wide with belief, monsoon rain like silver behind them.", ['5a']),
 '5b': ("Night storm, seen from above and ahead: " + BOY + "first and alone in front, torch raised, runs up a steep rain-streaming stone stairway cut in the cliff toward us, the young farmers close behind him with torches, sparks and rain, lightning on the fort gate, enormous drop below.", ['5a']),
 '5j': ("Years later, sunrise: a grown Maratha leader in his thirties seen only from behind, on a dark horse at a cliff edge, cream and deep-red clothes, plain saffron pennant streaming in the wind, his riders gathered behind him; ridge after ridge of mountains to the horizon, a hill fort lit gold on every peak.", ['5a']),
}


def draw(key):
    text, refs = FRAMES[key]
    parts = [{'inlineData': {'mimeType': 'image/png', 'data': base64.b64encode(open(f'{RAW}/ink-{r}.png', 'rb').read()).decode()}} for r in refs]
    lead = "The attached frames are from the same film. Match their drawing style exactly and keep any returning person the same person; draw a NEW scene. " if refs else ''
    parts.append({'text': lead + STYLE + text + FULL})
    why = ''
    for model in os.environ['NB_MODELS'].split(',') * 2:
        body = {'contents': [{'parts': parts}], 'generationConfig': {'responseModalities': ['IMAGE'], 'imageConfig': {'aspectRatio': '4:5'}}}
        r = urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent', data=json.dumps(body).encode(),
                                   headers={'Content-Type': 'application/json', 'x-goog-api-key': open(os.environ.get('GKEY_FILE', '/root/.gkey')).read().strip()})
        try:
            got = json.load(urllib.request.urlopen(r, timeout=120))['candidates'][0]['content']['parts']
            open(f'{RAW}/ink-{key}.png', 'wb').write(base64.b64decode(next(p['inlineData']['data'] for p in got if 'inlineData' in p)))
            return f'{key}: ok'
        except Exception as e:
            why = str(e)[:120]
    return f'{key}: FAILED {why}'


if __name__ == '__main__':
    with cf.ThreadPoolExecutor(6) as ex:
        for line in ex.map(draw, sys.argv[1].split(',')):
            print(line, flush=True)
