#!/usr/bin/env python3
"""laws.py — pictures of the films from Play Three Moves Ahead to Rise from Ashes: a, b painted (history), c, d, e photographed (today).

    NB_MODELS=… python3 tools/art/laws.py [14a,14c,…]   → tools/art/raw/law-<key>.png and public/watch/img/<key>.webp
b is painted from a, and d and e are photographed from c, so a person stays the same person. A picture that comes back with a white border is asked for again.
"""
import base64, concurrent.futures as cf, io, json, os, sys, time, urllib.request
import numpy as np
from PIL import Image
from ink import FULL, STYLE
from scenes import CAMERA
from watch import NO

HERE = os.path.dirname(os.path.abspath(__file__)); RAW = os.path.join(HERE, 'raw'); OUT = os.path.join(HERE, '..', '..', 'public/watch/img')
F = {
 # Play Three Moves Ahead: Sekigahara, 1600
 '14a': "Japan, summer 1600, night: a stout calm Japanese warlord of fifty-seven in a plain dark kimono, topknot, small grey moustache, kneels at a low desk by one oil lamp in a castle room, brush in hand, dozens of folded letters stacked around him, a line of waiting messengers kneeling in the dark behind.",
 '14b': "Dawn fog in a green mountain valley, October 1600: the same warlord, now in dark lacquered samurai armour, sits perfectly still on a folding camp stool on a hill; below in the mist two enormous armies with tall coloured plain banners, and on a far hill one whole army turning to face the other way.",
 '14c': "A Korean man of about thirty-five in a charcoal sweater alone at night in a small American office, standing over a table with a few blank cards laid out like a chessboard, moving one card, thinking three steps ahead.",
 '14d': "Over coffee at a small cafe table the same man listens closely to a grey-haired American woman executive who is telling him something frank, notebook closed.",
 '14e': "Bright boardroom: the same man stands relaxed at the table while three American executives nod, already convinced, one closing her folder.",
 # Make Tough Choices Fast: Intel, 1985
 '15a': "California, 1985: two tired executives in shirt sleeves and ties, seen from behind, in a plain beige office cubicle, looking out of a large window at a distant amusement park with a big Ferris wheel in golden evening light; trays of small computer chips on the desk.",
 '15b': "The same two men seen from the front at a distance walking back in through a glass office door in hard morning light, jackets over their shoulders, long shadows, determined, employees turning to look.",
 '15c': "An Indian woman of about thirty-eight in a green blouse sits late at a kitchen table with a laptop closed in front of her and a cold cup of tea, chin on her hand, unable to decide, one lamp.",
 '15d': "The same woman in a grey blazer faces her tense product team of five Americans of mixed backgrounds in a meeting room and says something hard, kindly and directly, hands open.",
 '15e': "Morning light: the same woman walks out of an office building with an easy stride and a slight smile, coat over her arm, weight off her shoulders.",
 # Make a Mark: Thanjavur, 1010
 '16a': "South India, the year 1010, sunrise: one single wide landscape view of a colossal new granite pyramid-shaped Chola temple tower rising over palm trees, tiny workers with ropes, a long earth ramp and elephants hauling the last stones at its foot, everything in one natural perspective. People appear only tiny, at the foot of the temple; no large faces, no figures in the sky.",
 '16b': "Close, in the raking evening sun: two muscular Tamil men, stone carvers in white waist cloths, with iron chisels and mallets cut long rows of tiny marks into a huge granite temple wall, dust sparkling, the marks seen at a steep angle and unreadable; behind them a woman dancer in silk, a drummer and an old accountant holding palm leaves wait in line, smiling.",
 '16c': "A Japanese woman of about forty-five in a dark blue jacket in an American plant office, standing beside a young Black American engineer at his desk, teaching him something with her hands, both absorbed.",
 '16d': "The same young engineer presents confidently at the front of a room of executives while the same Japanese woman sits at the back, off to the side, quietly smiling.",
 '16e': "Years later: the same woman, greyer, walks through the busy modern plant as a visitor, and workers of many backgrounds turn and greet her warmly.",
 # Move at Speed: Burbank, 1943
 '17a': "Burbank, California, 1943: a big patched circus tent pitched against a factory wall, engineers in shirt sleeves and hats carrying drawings and tools in and out, a chemical plant smoking behind, hot dusty light.",
 '17b': "Inside the tent at night under hanging lamps: a stocky young chief engineer with rolled sleeves leans over a drawing board on trestles arguing cheerfully with mechanics, and behind them the sleek unpainted wooden mock-up of a small 1940s jet fighter.",
 '17c': "A German man of about thirty-five with short fair hair, grey shirt, alone at a desk with an enormous neat stack of blank papers, polishing one more page with a ruler and pencil, everyone else has gone home.",
 '17d': "The same German man shows a rough cardboard prototype to two American customers in a workshop, all three laughing and pointing at what is wrong with it.",
 '17e': "The same German man in a bright workshop holds the finished metal product, a small machine part, sleeves rolled up, team of mixed backgrounds behind him.",
 # Go Deep: Paris, 1902
 '18a': "Paris, around 1900, winter: a thin determined Polish woman scientist of thirty-three with fair hair pinned up, a stained dark work dress, stands over a big steaming iron cauldron in a leaking wooden shed with a glass roof, sacks of brown ore piled to the ceiling.",
 '18b': "The same shed at night: the same woman and her bearded husband stand in the dark looking at rows of little glass dishes on plank tables that glow pale blue-green, the glow lighting their tired happy faces.",
 '18c': "A Chinese man of about thirty in a navy shirt in a glass meeting room, caught by a question, looking down at a thick closed report, two American executives waiting for his answer.",
 '18d': "The same Chinese man in a hard hat and safety glasses crouches beside a machine on an American factory floor listening to an older woman machine operator who shows him a worn part in her palm.",
 '18e': "The same Chinese man in a navy shirt now puts the small worn metal part on the meeting table and speaks calmly, the two American executives lean in to look at it.",
 # Use AI Shamelessly: 2005
 '19a': "Inside a dark television studio high in a New York skyscraper, 1997: a brooding dark-haired chess champion in a grey suit holds his head in his hands at a small table with a chessboard, facing a calm computer engineer in a tie and glasses who sits beside a flat monitor seen from behind; two tall black computer cabinets with faint red lights stand in the shadows. Indoors, clean floor, no smoke, no rain.",
 '19b': "New Hampshire, 2005, night: two ordinary young American friends in hoodies in a cluttered den with three cheap mismatched desktop computers and one wooden chessboard between them, faces lit by the screens (screens seen from behind), pizza box, thrilled concentration.",
 '19c': "An Indian man of about forty in a white shirt at a home desk at dawn, calm, coffee in hand, laptop seen from behind lighting his face, a finished page printing beside him.",
 '19d': "The same Indian man at a desk crosses out half of a printed page with a red pen, frowning, thinking hard, not trusting it.",
 '19e': "The same Indian man in a bright meeting, laptop closed, looking straight at a client and talking, fully present.",
 # Spend Like a Miser: Germany, 1971
 '20a': "West Germany, 1971, wet evening street outside a plain discount grocery warehouse: a thin middle-aged man in a badly fitting grey suit and old hat holds up his wallet under a street lamp to two confused gangsters in leather coats beside a dark sedan; tense and faintly absurd.",
 '20b': "Inside a bare 1970s German discount shop: goods stacked in their open cardboard cartons on wooden pallets under one naked bulb, the same man in the grey suit switching off the light as he leaves, daylight at the door.",
 '20c': "A German woman of about forty-five with short brown hair in a dark sweater, alone in a budget review with an American finance manager, sliding one blank sheet back across the table, polite and firm.",
 '20d': "A glossy empty luxury office lounge with designer chairs, a marble bar and nobody in it, cold light, one cleaner far away.",
 '20e': "The same German woman stands with two young engineers beside a brand-new expensive laboratory machine, all of them delighted.",
 # Be Hooked: Massachusetts, 1775
 '21a': "Massachusetts, night of April 1775, full moon: a stocky silversmith in a dark cloak and tricorne hat gallops a brown horse along a village road, a door flying open with lamplight as a man in a nightshirt runs out.",
 '21b': "Massachusetts, the same April night of 1775, seen from behind and above: a younger slim rider in a pale brown coat and tricorne hat on a grey horse walks slowly down the middle of a long village street of dark wooden houses, every window black, every door shut, nobody awake; he turns his head from house to house, not knowing where to knock.",
 '21c': "An American company party in the evening: an East Asian woman from Korea, about thirty-two, with straight black shoulder-length hair, in a burgundy blouse, stands alone at the edge of the room with a glass of water, looking at her phone, groups of colleagues laughing behind her.",
 '21d': "A small coffee bar: the same Korean woman and an older Black American man in a cardigan laugh together over two coffees, relaxed.",
 '21e': "The same Korean woman in an office kitchen introduces two colleagues to each other, one hand on each side, warm light.",
 # Maintain 9 Gems: Fatehpur Sikri, 1580s
 '22a': "India, the 1580s, night, one single scene in one continuous perspective: on the open marble terrace of a red sandstone palace a Mughal emperor of about forty with a thin moustache and a small gold turban sits on cushions, listening with closed eyes, as an older bearded scholar beside him reads aloud from a large book by candlelight, tall stacks of books around them, the starry sky and palace domes behind.",
 '22b': "The same red sandstone hall by day: the same emperor leans forward delighted in the middle of nine very different men, a soldier, a musician with a stringed instrument, a thin accountant with ledgers, a laughing witty man in white, poets and scholars, all talking at once.",
 '22c': "An Indian woman of about thirty-six in a mustard jacket at a restaurant table with four friends who all look and dress like her, everybody agreeing and smiling.",
 '22d': "The same Indian woman listens with a wince and a half smile as a blunt grey-haired white American woman tells her a hard truth across a diner table.",
 '22e': "The same Indian woman hosts a dinner at home for a table of very different people, a Black man in his sixties, a young East Asian engineer, a white woman executive, a Latina founder, warm light, real conversation.",
 # See and Be Seen: Washington, 1863
 '23a': "Washington, winter 1863: the crowded main staircase and hallway of the White House full of ordinary people waiting in line, a widow in black with a letter, an old farmer with a white beard and his hat in his hands, a young soldier on crutches with one leg, a Black family in their Sunday clothes, a mother with a child; a tired clerk tries to hold them back. The President is not in the picture; nobody has a chin beard without a moustache.",
 '23b': "In the office at the end of it: a very tall gaunt bearded American president in a black suit bends down from his chair to listen closely to a tired widow, papers forgotten on the desk behind him.",
 '23c': "A Chinese woman of about thirty-five works alone behind a half-closed office door at night, excellent and invisible, the lit open office beyond the glass full of people talking without her.",
 '23d': "The same Chinese woman in a hard hat and orange vest over a blouse on an American warehouse floor, listening to a forklift driver and laughing with him.",
 '23e': "The same Chinese woman stands at the front of a small town hall, sleeves rolled up, answering a question from the crowd of mixed colleagues, at ease.",
 # Build the Bench: Florence, 1470s
 '24a': "Florence, the 1470s: a big busy artist's workshop full of light and dust, boys grinding colours, carving, gilding, a stout curly-haired master of about forty walks among the workbenches correcting a boy's drawing.",
 '24b': "The same workshop: a young man of about twenty with long light-brown hair, clearly male, slight beard, in a short paint-stained tunic and hose, steps back with a brush from a large painted wooden panel with several figures by a river, on which one small kneeling angel at the corner is painted more beautifully than everything else; the same stout master stands before it, stunned, his own brush lowered.",
 '24c': "A Japanese man of about forty-five in a white shirt at a desk late at night drowning in work, his team of four gone home, empty chairs around him.",
 '24d': "The same Japanese man sits back with folded hands while a young Latina analyst runs the client meeting from the front of the room.",
 '24e': "The same Japanese man and the same young Latina, now both in blazers, shake hands in a doorway with a new empty office behind her, proud.",
 # Be Consistent: the South Pole, 1911
 '25a': "Antarctica, 1911, brilliant white: five Norwegian explorers in reindeer-fur anoraks with dog sleds move in a steady line across an endless flat ice plain, small and even spaced, a line of little black flags on poles running to the horizon.",
 '25b': "The same camp in perfect blue weather: a tall hawk-nosed Norwegian explorer of thirty-nine with weathered face sits outside a small dark tent mending a boot, sleds packed, dogs asleep, calm, in no hurry.",
 '25c': "A Pakistani man of about thirty in a blue shirt slumped asleep at his desk at dawn among empty coffee cups after an all-night effort, screens dark.",
 '25d': "The same man in a blue shirt writes one short handwritten note at the same tidy desk in Friday afternoon light, relaxed.",
 '25e': "An American woman executive in a light jacket hands the same man a thick project folder without even opening it, complete trust, both smiling slightly.",
 # Maintain Stamina: Australia, 1983
 '26a': "Australia, 1983, start of a race on a suburban road: a thin cheerful sixty-one-year-old farmer in old loose trousers and work boots stands among young muscular runners in bright 1980s running shorts, who stare at him in amusement.",
 '26b': "Deep night on an empty Australian country highway under an enormous sky of stars: the same thin old farmer seen from the side, in motion, jogging with a low shuffling step, elbows bent, leaning slightly forward, a small steady smile, alone; one support car's headlights far behind him.",
 '26c': "A Korean man of about forty in a rumpled shirt sits on the edge of a bed at three in the morning in the blue light of his phone, exhausted, his wife asleep behind him.",
 '26d': "The same Korean man walks in an American park at sunrise in a simple jacket, no phone, breathing, long light through trees.",
 '26e': "The same Korean man, rested and sharp in a navy blazer, late in an afternoon meeting with a Black American woman executive, a white American man and a Latina colleague who are all fading and slumped, he is upright and still listening closely.",
 # Know Your Numbers: London, 1858
 '27a': "Scutari, 1855, night: a long crowded military hospital ward, rows of sick soldiers, and a slim serious Englishwoman of thirty-five in a plain dark dress and white cap with a lamp in one hand and a small notebook in the other, counting.",
 '27b': "London, 1858: the same woman stands in a dark wood-panelled office before four stiff Victorian officials and unrolls a large paper on the desk with a rose-shaped diagram of blue, red and black wedges without writing; the men stare, silenced.",
 '27c': "An Indian man of about thirty-five in a grey blazer presents by a blank dark screen as an American chief executive leans forward with a question, and he has suddenly gone blank, hand frozen.",
 '27d': "The same Indian man on the shop floor of a home store writes three small figures on an index card, talking with a cashier.",
 '27e': "The same Indian man answers across the table without any notes, one hand raised with three fingers, the American chief executive nodding.",
 # Rise from Ashes: Yue, 490 BC
 '28a': "Ancient China, about 490 BC: a defeated king of about thirty-five in coarse grey servant's clothes sweeps the stable yard of a rival palace, head bowed, eyes awake, richly dressed courtiers watching from the steps.",
 '28b': "Years later, a bare room at dawn: the same king, older, bearded, in a plain robe, rises from a bed of rough brushwood and reaches up to a small dark gall bladder hanging on a cord from the beam; through the open door green rice fields and people working.",
 '28c': "A German woman of about forty in a beige coat walks out of an American office tower carrying one cardboard box, rain, evening traffic, face steady but hit hard.",
 '28d': "The same German woman at a small kitchen table by a window makes a phone call, a simple handwritten list in front of her, morning light, calm.",
 '28e': "The same German woman in a dark green blazer walks into a new bright office and a team turns to welcome her; there is something stronger in her face.",
}
REF = {'b': 'a', 'd': 'c', 'e': 'c'}


def bordered(i):
    a = np.asarray(i.convert('L').resize((200, 250)), float)
    return any(e.mean() > 236 and e.std() < 9 for e in (a[1], a[-2], a[:, 1], a[:, -2])) and not (a[1].mean() > 236 and a[8].mean() > 225 and a[:, 1].mean() < 236 and a[:, -2].mean() < 236)


def draw(key):
    kind = key[-1]; painted = kind in 'ab' and int(key[:-1]) < 29  # history is painted; films from 29 on are today
    ref = None if key in ('21b', '16b') or (int(key[:-1]) > 28 and ' same ' not in F[key][:90]) else REF.get(kind); text = (STYLE + F[key] + FULL) if painted else (CAMERA + F[key] + NO + ' The photograph fills the whole frame to all four edges; no border. One single continuous photograph from one camera, never two pictures stacked, no seam. No logo or brand on anything. Realistic body proportions, natural unposed moment. Any laptop is plain with no logo.')
    parts = [{'text': text}]
    if ref:
        lead = 'The attached picture shows the same person or people.' if len(ref) == 1 else 'The attached pictures show the people of this story.'; lead += ' Keep each returning person the same person, same face and hair, and the same style; make a NEW scene. '
        parts = [{'inlineData': {'mimeType': 'image/png', 'data': base64.b64encode(open(f'{RAW}/law-{key[:-1]}{r}.png', 'rb').read()).decode()}} for r in ref] + [{'text': lead + text}]
    why = ''
    for n, model in enumerate(os.environ['NB_MODELS'].split(',') * 3):
        body = {'contents': [{'parts': parts}], 'generationConfig': {'responseModalities': ['IMAGE'], 'imageConfig': {'aspectRatio': '4:5'}}}
        r = urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent', data=json.dumps(body).encode(),
                                   headers={'Content-Type': 'application/json', 'x-goog-api-key': open(os.environ.get('GKEY_FILE', '/root/.gkey')).read().strip()})
        try:
            got = json.load(urllib.request.urlopen(r, timeout=120))['candidates'][0]['content']['parts']
            i = Image.open(io.BytesIO(base64.b64decode(next(p['inlineData']['data'] for p in got if 'inlineData' in p)))).convert('RGB')
            if bordered(i): raise ValueError('white border')
            i.save(f'{RAW}/law-{key}.png'); i.resize((1080, round(i.height * 1080 / i.width)), Image.LANCZOS).save(f'{OUT}/{key}.webp', quality=78, method=6)
            return f'{key}: ok'
        except Exception as e:
            why = str(e)[:120]; time.sleep(3 * n)
    return f'{key}: FAILED {why}'


if __name__ == '__main__':
    keys = sys.argv[1].split(',') if len(sys.argv) > 1 else [k for k in F if not os.path.exists(f'{RAW}/law-{k}.png')]
    with cf.ThreadPoolExecutor(12) as ex:
        for wave in ('ac', 'bde'):
            for line in ex.map(draw, [k for k in keys if k[-1] in wave]): print(line, flush=True)
