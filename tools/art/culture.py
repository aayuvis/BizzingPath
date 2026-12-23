#!/usr/bin/env python3
"""culture.py: the photographs of "Get the reference".   NB_MODELS=… python3 tools/art/culture.py [key,key]   → raw/culture-<key>.png → public/art/culture-<key>.webp"""
import base64, concurrent.futures as cf, json, os, sys, time, urllib.request
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
LOOK = ("Hyper-realistic documentary photograph, 50mm lens wide open at f/1.4, shallow focus, soft round lights in the background, light from the top left, real skin and cloth, a moment caught and not posed. Horizontal, one single picture. "
        "ABSOLUTELY NO TEXT anywhere: no letters, numbers, logos, team names, brand marks or scoreboards; uniforms and caps are plain. ")
JOBS = {
 'sayings': "A bright American office meeting: a Black woman of about forty in a rust-colored blazer talks with her hands, mid-sentence, while an Indian man in his thirties beside her smiles with one eyebrow raised, not sure what she meant.",
 'talk': "Two colleagues by an office coffee machine in the morning, laughing: an East Asian woman of about thirty in a green sweater and a white man of about fifty in a blue shirt, mugs in hand.",
 'football': "American football under stadium lights at night: a player in a plain dark helmet and plain dark uniform catches the brown ball at full stretch, breath in the cold air, a blurred crowd behind.",
 'basketball': "Indoor basketball: a player in a plain orange jersey rises for a dunk, seen from below near the rim, blurred crowd and lights behind.",
 'baseball': "Baseball on a golden summer evening: a batter in a plain cream uniform and a plain hard batting helmet swings, dust in the low sun, the catcher crouched behind.",
 'hockey': "Ice hockey: two players in full gear, plain helmets with clear visors, padded gloves, plain red and plain white uniforms, chase the puck, a spray of ice from the skates, blurred lights behind the glass.",
 'college': "A tailgate party in a parking lot on a sunny fall morning: a mixed group of friends in plain matching yellow sweatshirts around a smoking grill and folding chairs beside an open truck, a big stadium blurred far behind.",
 'golf': "Early morning on a green golf course: three colleagues, an Indian woman and two men, laugh beside a white golf cart while one lines up a short putt, long soft shadows.",
 'soccer': "A kids' soccer game on a cold sunny Saturday morning: small children in plain orange and plain blue shirts chase a ball, parents of different backgrounds in folding chairs cheer, orange slices on a cooler.",
 'tennis': "Four office colleagues of different backgrounds, men and women of about thirty-five, laugh in the middle of a pickleball rally on a small outdoor court in evening light, paddles up, a plastic ball in the air.",
 'nascar': "Stock car racing: two plain unmarked race cars, one red and one white, inches apart on a banked oval track, heat haze and smoke, a full grandstand blurred behind.",
 'movies': "The dark inside of an old American movie theater seen from the side: a mixed row of adults in red velvet seats, faces lit silver by the screen out of frame, one wide-eyed with a hand in a popcorn bucket.",
 'tv': "A cosy American living room at night: two friends, a Black man and an Indian woman in their thirties, argue happily on a couch about the show, remote control in hand, blue television light on their faces.",
 'stars': "A karaoke night: a woman of about thirty-five in a silver jacket sings with her eyes shut and one fist up, colleagues behind her cheering, pink and gold lights.",
 'days': "A Thanksgiving table seen from one end: a big mixed family passing dishes over a roast turkey, candles, somebody telling a story and everybody laughing.",
 'school': "A yellow American school bus stopped on a leafy street in fall, its door open: children with backpacks running to it, a father in a business suit waving with a coffee cup.",
 'food': "Neon light at an American diner counter at night: a waitress in a plain apron pours coffee for a man in an office shirt, a burger, fries and a slice of pie in front of him.",
 'life': "A Saturday garage sale on a suburban driveway in bright sun: a South Asian couple bargain cheerfully with an older white neighbor over a lamp, tables of old things, a bicycle, a small dog.",
 'avoid': "An office lunch table: a cheerful South Asian man in his thirties has just asked something; the white woman and the Black man opposite have frozen, forks in the air, polite tight smiles, eyes sliding to each other. Gently comic.",
 'pop': "Friends of different backgrounds on a big sofa at home in the evening, lit by the glow of a television out of frame, popcorn in the air, everybody laughing at the same moment.",
}


def draw(key):
    why = ''
    for n, model in enumerate(os.environ['NB_MODELS'].split(',') * 3):
        body = {'contents': [{'parts': [{'text': LOOK + JOBS[key]}]}], 'generationConfig': {'responseModalities': ['IMAGE'], 'imageConfig': {'aspectRatio': '3:2'}}}
        r = urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent', data=json.dumps(body).encode(),
                                   headers={'Content-Type': 'application/json', 'x-goog-api-key': open(os.environ.get('GKEY_FILE', '/root/.gkey')).read().strip()})
        try:
            got = json.load(urllib.request.urlopen(r, timeout=100))['candidates'][0]['content']['parts']
            raw = f'{HERE}/raw/culture-{key}.png'
            open(raw, 'wb').write(base64.b64decode(next(p['inlineData']['data'] for p in got if 'inlineData' in p)))
            im = Image.open(raw).convert('RGB'); im.thumbnail((1200, 1200)); im.save(f'{HERE}/../../public/art/culture-{key}.webp', quality=78, method=6)
            return f'{key}: ok'
        except Exception as e:
            why = str(e)[:120]; time.sleep(2 * n)
    return f'{key}: FAILED {why}'


if __name__ == '__main__':
    with cf.ThreadPoolExecutor(5) as ex:
        print('\n'.join(ex.map(draw, sys.argv[1].split(',') if len(sys.argv) > 1 else JOBS)))
