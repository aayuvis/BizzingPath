#!/usr/bin/env python3
"""dress.py — the photographs of Dress Sharp: eight occasions, each a room, two people who got it right, and the first of them dressed too much and too little.

    NB_MODELS=… python3 tools/art/dress.py [key,key]   → tools/art/raw/dress-<key>.png, then public/dress/<key>.webp
<occasion>-room, -a (right), -b (right, the other person), -over and -under (person a again: the -a picture is sent along, only the clothes change).
"""
import base64, concurrent.futures as cf, io, json, os, sys, time, urllib.request
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); RAW = os.path.join(HERE, 'raw'); OUT = os.path.join(HERE, '..', '..', 'public/dress')
CAM = ("Hyper-realistic editorial photograph. Leica M11, 50mm Summilux at f/2, soft light from the top right, natural skin texture, rich true colour, gentle round bokeh, "
       "an ordinary real American workplace behind, not a studio. ")
FULL = "Full length from head to shoes with a little floor below the shoes and a little space above the head, one person alone, standing relaxed and facing us, natural expression. "
NO = " Vertical 4:5, one single photograph, no border, no collage. ABSOLUTELY NO TEXT: no letters, numbers, logos, badges with writing, flags or readable screens. Dignified, candid, never a caricature. Nothing revealing."
SHOTS = {
 'first': ("A bright open-plan American office on a Monday morning, six colleagues of mixed backgrounds in chinos, button-down shirts and simple knits chatting by the desks.",
   "An Indian man of about thirty with short dark hair and light stubble, in a new office lobby: navy chinos, light blue button-down shirt neatly tucked, brown leather belt and brown loafers, no tie, no jacket.",
   "An Indian woman of about thirty with shoulder-length hair, in an office lobby: tailored olive trousers, cream knit top, simple tan leather loafers, small earrings.",
   "a stiff black three-piece suit with a shiny burgundy tie, pocket square and polished black shoes", "a faded grey zip hoodie over an old t-shirt, worn loose jeans and scuffed running shoes"),
 'interview': ("A calm interview room in an American office: two interviewers, a Black American woman and a white American man, both in blazers with open collars, seated at a table and looking up in welcome.",
   "A Chinese woman of about twenty-eight with a neat low ponytail, in a corporate corridor: well-cut charcoal blazer, ivory blouse, matching charcoal tailored trousers, low black heels, a slim leather folder in one hand.",
   "A Sikh man of about thirty-five with a neat full beard and a navy turban, in a corporate corridor: well-cut mid-grey suit, crisp white shirt with open collar, polished dark brown shoes.",
   "a shiny emerald satin evening dress to the knee with long sleeves, large glittering necklace, very high silver heels and a sequinned clutch", "an oversized slouchy cardigan with bobbles, plain black leggings and old canvas sneakers"),
 'client': ("Reception of an American client's office: two women and two men, one Black, one white, one Latina, one East Asian, two in blazers without ties and two in button-down shirts, welcoming us with a smile, one offering a hand.",
   "A German man of about forty with short fair hair and glasses, in a client's lobby: navy blazer, white open-collar shirt, grey tailored trousers, dark brown leather shoes, a laptop bag in one hand.",
   "A German woman of about forty with short light-brown hair, in a client's lobby: camel blazer, white shirt, dark slim tailored trousers, dark leather loafers.",
   "a formal black pinstripe suit with waistcoat, bright silk tie, pocket square and cufflinks", "a crumpled untucked polo shirt, faded baggy cargo trousers and dusty hiking shoes"),
 'board': ("A long walnut boardroom table in an American headquarters, seven directors of mixed backgrounds, all in dark suits and tailored jackets, looking toward us.",
   "An Indian woman of about forty-five with shoulder-length black hair, outside a boardroom: sharply tailored dark navy trouser suit, ivory silk blouse, dark low heels, small pearl earrings, a slim watch.",
   "A Japanese man of about fifty with greying hair, outside a boardroom: perfectly fitted dark charcoal suit, white shirt, plain dark navy tie, polished black shoes.",
   "a bright fuchsia sequinned floor-length gala gown with long sleeves and a high neck, heavy gold necklace and big earrings", "a chunky casual knit sweater, light-blue jeans and white running shoes"),
 'dinner': ("A warm American restaurant in the evening, a team of seven of mixed backgrounds round one long table in smart casual clothes, laughing, plates being passed.",
   "A Korean man of about thirty-three, outside a warm-lit restaurant at dusk: dark jeans without holes, fine navy knit polo, soft grey unstructured blazer, clean white leather sneakers.",
   "A Pakistani woman of about thirty wearing an elegant plain dusty-rose hijab, outside a warm-lit restaurant at dusk: long loose cream blouse, wide dark-green tailored trousers, flat tan shoes, small shoulder bag.",
   "a stiff dark business suit, white shirt, tightly knotted striped tie and black polished shoes, holding a briefcase", "a baseball cap, a sports t-shirt, gym shorts to the knee and flip-flops"),
 'conference': ("A busy American conference foyer, people of mixed backgrounds in blazers, trousers and clean sneakers talking in small groups with coffee, blank lanyards.",
   "A Japanese woman of about thirty-five with a neat bob, in a large conference foyer: dark-green blazer, white fine-knit top, black tapered trousers, clean white leather sneakers, a small neat backpack over one shoulder.",
   "An Indian man of about forty with greying temples, in a large conference foyer: textured grey blazer, dark crew-neck knit, dark chinos, clean brown leather sneakers.",
   "a rigid cream skirt suit to the knee with a silk scarf, very high stiletto heels, large handbag, visibly tired feet, one shoe being eased off", "a bright waterproof hiking jacket, zip-off hiking trousers, muddy boots and a huge trekking backpack"),
 'video': ("Over the shoulder of someone at a home desk: a plain dark-edged laptop showing a grid of nine small softly blurred faces of mixed backgrounds in collared shirts and knits, daylight from a window.",
   "Seen exactly as a webcam sees him, head and shoulders, eyes level with the lens: a Chinese man of about thirty-five in a plain mid-blue collared shirt, soft window light on his face, tidy bookshelf softly blurred behind.",
   "Seen exactly as a webcam sees her, head and shoulders, eyes level with the lens: a Korean woman of about forty with long dark hair in a plain teal blouse, soft window light on her face, plain wall and one plant softly blurred behind.",
   "a formal black suit, white shirt, tight shiny tie and pocket square, in the same home room", "a wrinkled old t-shirt with a stretched neck, hair uncombed, and move the light: a bright window directly behind him so his face is in shadow, an unmade bed in view"),
 'friday': ("An American office on a relaxed Friday, five colleagues of mixed backgrounds in good jeans, clean sneakers, knits and casual shirts by the coffee machine.",
   "A South Korean East Asian woman of about thirty with a short black bob, in an office kitchen: dark straight jeans, soft burgundy knit, clean white sneakers, simple watch.",
   "A German man of about thirty with a short beard, in an office kitchen: dark jeans, open green overshirt on a plain white t-shirt, clean suede desert boots.",
   "a formal black trouser suit buttoned up, white blouse with a stiff collar, black court shoes, briefcase in hand", "a wrinkled oversized t-shirt with a stain, baggy grey sweatpants and rubber flip-flops"),
}
JOBS = {}
for k, (room, a, b, over, under) in SHOTS.items():
    full = '' if k == 'video' else FULL
    JOBS[f'{k}-room'] = (CAM + room + NO, None)
    JOBS[f'{k}-a'] = (CAM + full + a + NO, None)
    JOBS[f'{k}-b'] = (CAM + full + b + NO, None)
    for w, c in (('over', over), ('under', under)):
        JOBS[f'{k}-{w}'] = (f"The attached photograph shows a person. Make a new photograph of exactly the same person, same face, hair, age and build, same place, same framing, but dressed entirely differently: {c}. " + ('' if k == 'video' else FULL) + 'Same photographic style. ' + NO, f'{k}-a')


def draw(key):
    text, ref = JOBS[key]; parts = [{'text': text}]
    if ref: parts.insert(0, {'inlineData': {'mimeType': 'image/png', 'data': base64.b64encode(open(f'{RAW}/dress-{ref}.png', 'rb').read()).decode()}})
    why = ''
    for n, model in enumerate(os.environ['NB_MODELS'].split(',') * 3):
        body = {'contents': [{'parts': parts}], 'generationConfig': {'responseModalities': ['IMAGE'], 'imageConfig': {'aspectRatio': '4:5'}}}
        r = urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent', data=json.dumps(body).encode(),
                                   headers={'Content-Type': 'application/json', 'x-goog-api-key': open(os.environ.get('GKEY_FILE', '/root/.gkey')).read().strip()})
        try:
            got = json.load(urllib.request.urlopen(r, timeout=120))['candidates'][0]['content']['parts']
            img = base64.b64decode(next(p['inlineData']['data'] for p in got if 'inlineData' in p))
            open(f'{RAW}/dress-{key}.png', 'wb').write(img)
            i = Image.open(io.BytesIO(img)).convert('RGB'); i.thumbnail((864, 1080)); i.save(f'{OUT}/{key}.webp', quality=80, method=6)
            return f'{key}: ok'
        except Exception as e:
            why = str(e)[:120]; time.sleep(3 * n)
    return f'{key}: FAILED {why}'


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    keys = sys.argv[1].split(',') if len(sys.argv) > 1 else [k for k in JOBS if not os.path.exists(f'{RAW}/dress-{k}.png')]
    with cf.ThreadPoolExecutor(10) as ex:
        for wave in ([k for k in keys if not JOBS[k][1]], [k for k in keys if JOBS[k][1]]):
            for line in ex.map(draw, wave): print(line, flush=True)
