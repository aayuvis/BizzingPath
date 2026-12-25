#!/usr/bin/env python3
"""style.py: the photographs of the styling guide. Clothes are taken four at a time and cut apart; the two fit photographs are people.

    NB_MODELS=… python3 tools/art/style.py [key,key]   → tools/art/raw/style-<key>.png → public/dress/wear/<men|women>-<piece>.webp, public/dress/fit-<men|women>.webp
"""
import base64, concurrent.futures as cf, io, json, os, sys, time, urllib.request
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); RAW = os.path.join(HERE, 'raw'); OUT = os.path.join(HERE, '..', '..', 'public/dress')
GRID = ("Hyper-realistic overhead catalogue photograph: exactly four separate items laid flat on ONE seamless plain pale warm-grey surface (#E8E6E1), soft light from the top left, small soft shadows, rich true cloth texture. "
        "Arranged as an invisible two-by-two grid: one item alone and centred in each quarter, all at a similar size, wide empty space around each, nothing touching or crossing the middle lines. No lines, no borders, no hangers, no people, no mannequins, no extra objects. Every garment is spread open flat at its full length and width, never folded, sleeves beside the body, trouser legs straight down side by side. ")
NO = " ABSOLUTELY NO TEXT: no letters, numbers, logos, labels or size tags."
SETS = {
 'men-layer': (['sweater', 'overshirt', 'navy-blazer', 'suit-jacket'], "Top left: a fine-gauge mid-grey crew-neck sweater. Top right: an olive-green cotton overshirt with two chest pockets, buttoned. Bottom left: a man's navy wool blazer, single-breasted, two buttons. Bottom right: a man's dark charcoal suit jacket, single-breasted, two buttons."),
 'men-top': (['white-shirt', 'blue-shirt', 'polo', 'tee'], "Top left: a man's crisp white long-sleeved dress shirt. Top right: a man's light blue long-sleeved button-down shirt. Bottom left: a dark navy fine-knit short-sleeved polo shirt. Bottom right: a plain white crew-neck T-shirt."),
 'men-bottom': (['jeans', 'chinos', 'gray-trousers', 'suit-trousers'], "Every item is a full-length pair of men's trousers laid straight and vertical, seen from the front. Top left: dark indigo jeans without holes. Top right: light stone-beige chinos. Bottom left: mid-grey wool trousers with a crease. Bottom right: dark charcoal suit trousers with a crease."),
 'men-shoes': (['sneakers', 'loafers', 'derbies', 'oxfords'], "Every item is one pair of men's shoes, the two shoes side by side. Top left: plain clean white leather sneakers. Top right: medium-brown leather penny loafers. Bottom left: dark brown leather derby lace-ups. Bottom right: polished black leather cap-toe oxfords."),
 'women-layer': (['cardigan', 'camel-blazer', 'black-blazer', 'suit-jacket'], "Top left: a woman's fine-knit light-grey cardigan, buttoned. Top right: a woman's camel-coloured wool blazer. Bottom left: a woman's black blazer, single-breasted. Bottom right: a woman's dark navy suit jacket, single-breasted, one button."),
 'women-top': (['ivory-blouse', 'blue-shirt', 'striped-knit', 'dress'], "Top left: a woman's ivory silk long-sleeved blouse. Top right: a woman's light blue cotton button-up shirt. Bottom left: a fine-knit long-sleeved top with thin navy and white stripes. Bottom right: a plain dark-green knee-length dress with long sleeves and a simple round neck."),
 'women-bottom': (['jeans', 'midi-skirt', 'black-trousers', 'suit-trousers'], "Every item is laid straight and vertical, seen from the front, both trouser legs parallel. Top left: a full-length pair of women's dark indigo straight jeans without holes. Top right: a mid-grey wool midi skirt. Bottom left: a full-length pair of women's black tailored trousers. Bottom right: a full-length pair of women's dark navy suit trousers with a crease."),
 'women-shoes': (['sneakers', 'loafers', 'flats', 'block-heels'], "Every item is one pair of women's shoes, the two shoes side by side. Top left: plain clean white leather sneakers. Top right: tan leather loafers. Bottom left: black leather pointed flat shoes. Bottom right: black leather pumps lying on their side so that the low five-centimetre square block heel is clearly seen from the side."),
 'women-more1': (['cobalt-blazer', 'tweed-jacket', 'suede-jacket', 'print-blouse'], "Top left: a woman's strong cobalt-blue wool blazer, single-breasted. Top right: a woman's cropped collarless tweed jacket, woven in ivory, pink and black, with small gold buttons. Bottom left: a woman's burgundy suede jacket, short, with a simple collar and a zip. Bottom right: a woman's long-sleeved silk blouse with a bold painterly print in rust, pink and navy."),
 'women-more2': (['turtleneck', 'silk-stand', 'wrap-dress', 'necklace'], "Top left: a woman's fine-knit black turtleneck. Top right: a woman's jade-green silk top with a small stand collar, long sleeves and a row of small covered buttons down the middle of the front. Bottom left: a woman's burgundy knee-length wrap dress with long sleeves and a tie at the waist. Bottom right: a bold gold chain necklace with large flat links, laid in an open circle."),
 'women-more3': (['wide-trousers', 'pleated-skirt', 'check-trousers', 'scarf'], "Trousers and skirt are laid straight and vertical, seen from the front. Top left: a full-length pair of women's cream wide-leg trousers, high waist. Top right: a copper-rust satin pleated midi skirt. Bottom left: a full-length pair of women's slim brown and black checked trousers. Bottom right: a square silk scarf with a print in coral, navy and cream, folded into a neat triangle."),
 'women-more4': (['red-pumps', 'ankle-boots', 'leopard-flats', 'bag'], "Shoes are one pair each, the two shoes side by side. Top left: deep burgundy-red patent leather pointed pumps with a slim mid heel, lying on their side so that the heel is seen. Top right: black leather ankle boots with a low block heel. Bottom left: leopard-print pointed flat shoes. Bottom right: a structured burgundy leather handbag with two short handles, standing upright, seen from the front."),
 'men-more1': (['check-coat', 'quarter-zip', 'band-shirt', 'stripe-shirt'], "Top left: a man's warm brown checked wool sport coat, single-breasted, two buttons. Top right: a man's deep forest-green fine-knit quarter-zip sweater. Bottom left: a man's white linen shirt with a small band collar and long sleeves. Bottom right: a man's long-sleeved shirt with fine burgundy and white stripes."),
 'men-more2': (['navy-trousers', 'olive-chinos', 'suede-boots', 'bag'], "Trousers are full-length, laid straight and vertical, seen from the front. Top left: a man's navy wool trousers with a crease. Top right: a man's olive-green chinos. Bottom left: one pair of men's sand-brown suede ankle boots, side by side. Bottom right: a man's brown leather briefcase with a handle on top, standing upright, seen from the front."),
}
FIT = ("Hyper-realistic full-length studio photograph, soft light from the top left, plain seamless mid-grey background. One person alone, standing straight and facing us, arms relaxed at the sides, feet slightly apart, calm natural expression, the whole body from the hair to the shoes in frame with a little space above and below. The clothes fit perfectly. Vertical 4:5, no collage. ")
JOBS = {k: (GRID + d + NO, '1:1') for k, (_, d) in SETS.items()}
JOBS['fit-men'] = (FIT + "An Indian man of about thirty-five with short dark hair and a neat short beard: well-cut navy suit with the top button closed, white open-collar shirt with a finger of cuff showing at the wrist, brown belt, dark brown leather shoes, trousers touching the shoe with one small fold." + NO, '4:5')
JOBS['fit-women'] = (FIT + "An East Asian woman of about thirty-five with shoulder-length dark hair: well-cut camel blazer with one button closed, ivory blouse, black straight full-length tailored trousers, black pointed flat shoes, sleeves ending at the wrist bone." + NO, '4:5')


def draw(key):
    text, shape = JOBS[key]; why = ''
    for n, model in enumerate(os.environ['NB_MODELS'].split(',') * 3):
        body = {'contents': [{'parts': [{'text': text}]}], 'generationConfig': {'responseModalities': ['IMAGE'], 'imageConfig': {'aspectRatio': shape}}}
        r = urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent', data=json.dumps(body).encode(),
                                   headers={'Content-Type': 'application/json', 'x-goog-api-key': open(os.environ.get('GKEY_FILE', '/root/.gkey')).read().strip()})
        try:
            got = json.load(urllib.request.urlopen(r, timeout=100))['candidates'][0]['content']['parts']
            open(f'{RAW}/style-{key}.png', 'wb').write(base64.b64decode(next(p['inlineData']['data'] for p in got if 'inlineData' in p)))
            cut(key); return f'{key}: ok'
        except Exception as e:
            why = str(e)[:120]; time.sleep(2 * n)
    return f'{key}: FAILED {why}'


def cut(key):
    i = Image.open(f'{RAW}/style-{key}.png').convert('RGB')
    if key.startswith('fit-'):
        i.thumbnail((864, 1080)); i.save(f'{OUT}/{key}.webp', quality=82, method=6); return
    w, h = i.width // 2, i.height // 2
    for n, piece in enumerate(SETS[key][0]):
        x, y = (n % 2) * w, (n // 2) * h
        i.crop((x, y, x + w, y + h)).resize((420, 420), Image.LANCZOS).save(f"{OUT}/wear/{key.split('-')[0]}-{piece}.webp", quality=80, method=6)


if __name__ == '__main__':
    os.makedirs(f'{OUT}/wear', exist_ok=True)
    keys = sys.argv[1].split(',') if len(sys.argv) > 1 else [k for k in JOBS if not os.path.exists(f'{RAW}/style-{k}.png')]
    with cf.ThreadPoolExecutor(10) as ex:
        for line in ex.map(draw, keys): print(line, flush=True)
