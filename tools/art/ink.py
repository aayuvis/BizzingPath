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
 # Law 1: Athens, 480 BC
 '1a': ("Dusk over ancient Athens, 480 BC, from a rocky hillside: in the foreground from behind a lone bearded Greek sentry in a wind-blown dark-red wool cloak with a spear; beyond the white city, the whole plain to the horizon is alive with thousands of campfires and the dust of an immense army, blood-orange sky.", []),
 '1b': ("Night council in a stone hall of ancient Athens: seven Greek commanders in cloaks and simple tunics argue around an oak table by oil lamps, two shouting with fists on the table, long shadows climbing the walls; apart from them, one broad-faced short-bearded man in a deep blue cloak stands silent at the window looking to the moonlit sea.", ['1a']),
 '1f': ("Close: the broad-faced, short-bearded man in the deep blue cloak from the council, forty-four, at the stone window, turned three-quarters to us with quiet certainty, moonlight on his face; behind him through the window a harbour full of wooden triremes with lanterns.", ['1b']),
 # Law 2: Kalinga
 '2a': ("Eastern India, 261 BC, blood-red dusk after a battle: an Indian emperor of about forty with thick black shoulder-length hair and a full moustache, simple gold earrings, saffron and white cloth, broad shoulders, stands alone with bowed head on a vast empty smoking plain of abandoned shields, broken spears and a riderless war elephant far off; crows, grief, no bodies and no blood.", []),
 '2b': ("Morning gold: a huge pale rock face in a green Indian landscape, two stone carvers of the third century BC with iron chisels on a bamboo scaffold, dust sparkling in the light; below them the same emperor in white watches, small beside the rock. The rock surface is seen at a steep angle, no readable marks.", ['2a']),
 # Law 3
 '3a': ("California, 1997: a dim product-review room, a long table crowded end to end with a dozen beige boxy computers and laptops, tired engineers along the walls; in the foreground a lean man in a black turtleneck and jeans seen only from behind stands at a blank whiteboard with a marker, one hard shaft of window light.", []),
 # Law 4: 1940
 '4e': ("The beach at Dunkirk, June 1940, cold dawn: long dark lines of exhausted British soldiers in greatcoats and helmets wade out through grey surf toward little civilian boats, black smoke pillars across the sky, one break of pale gold on the horizon.", []),
 '4a': ("London, June 1940: the old House of Commons chamber packed with men in dark suits under a haze of smoke; a heavy-set prime minister in a black coat and bow tie leans on the dispatch box with one fist, seen from a low angle at three-quarters behind, jaw set, a single shaft of light on him.", ['4e']),
 # Law 6: Rome
 '6a': ("Rome, 44 BC: Julius Caesar, fifty-five, lean lined face, thinning hair under a gold laurel wreath, purple toga, lounges on a gilded chair on a marble dais and does not rise as a line of white-togaed senators stands before him, their faces cold; shafts of hard light, purple and gold.", []),
 '6b': ("The same marble hall moments later, seen from the floor: a gold laurel wreath lying alone on wet-looking marble beside a fallen purple cloak, tall shadows of many men thrown up the wall, some holding daggers in silhouette; no body, no blood.", ['6a']),
 '6c': ("A slight, pale, sandy-haired Roman youth of eighteen in a plain travelling cloak stands on a windy Adriatic cliff at dusk with a letter crushed in his hand, sea and storm behind him, eyes cold and thinking, not crying.", ['6a']),
 '6d': ("Rome years later: the same sandy-haired man, now forty, in a plain white toga with no crown, sits on an ordinary bench among many senators in the bright Senate house as one of them speaks; everybody else in the room is subtly turned toward him, light falling only on him.", ['6c']),
 # Law 7: Lahore
 '7a': ("Lahore, the 1830s: a small party of British envoys in dark blue coats rides through a towering Mughal gateway into the fort, dwarfed by gold-caparisoned elephants, rows of tall Sikh guards in yellow silk and steel, banners, dust and blazing late sun.", []),
 '7b': ("Inside the Lahore court: a glittering mirrored and gold hall lined with silent ministers in jewel colours; at its centre, dignified and perfectly still, a small elderly Sikh king with a long white beard, white turban and plain white clothes sits cross-legged on a golden chair, his left eye closed, faint smallpox scars, his other eye bright and commanding, looking straight at us.", ['7a']),
 # Law 8: Korea
 '8a': ("Korea, autumn 1597, grey dawn: a Joseon admiral of fifty-two, weathered, grey-streaked beard, in historically correct Korean Joseon armour: a knee-length deep-blue cloth brigandine coat studded with round brass rivets, a red sash, and a smooth rounded conical iron helmet with a tall red horsehair plume and riveted cloth neck flaps (no horns, no antlers, not Japanese samurai armour), stands on a headland from behind at three-quarters, looking down at only thirteen wooden panokseon warships at anchor in a cold misty strait between steep pine hills.", []),
 '8b': ("Night rain: the same admiral, bareheaded, in torn plain white prisoner clothes, wrists bound, kneels upright in the mud of a palace courtyard between two guards with lanterns, bruised but unbroken, eyes level; robed court officials watch from a dry roofed terrace behind.", ['8a']),
 '8c': ("The battle: in a narrow roaring strait between cliffs the same admiral's single flagship, dragon-red banners and cannon fire, holds alone against a jam of dozens of enemy ships being spun and smashed together by a violent whirlpool tide, spray, orange fire on black water, epic scale.", ['8a']),
 # Law 9: Akbar
 '9a': ("Mughal India, 1556: a thirteen-year-old boy emperor in a jewelled turban and heavy gold robe sits too small on a great throne under a red canopy; a towering grey-bearded Mughal general in historically correct Mughal war dress (chain-mail and small-plate shirt over a long green silk coat, a domed steel helmet with a mail aventail and two small plumes, a curved sword; no European plate armour) stands beside him with his hand on the throne, giving orders to kneeling officers who look at the general and not at the boy.", []),
 '9b': ("Golden grassland at sunrise: the same boy, now about sixteen, simple hunting clothes and small turban, laughs on horseback in the middle of a group of ordinary soldiers riding close around him, a cheetah on a leash running ahead, dust and warm light.", ['9a']),
 '9c': ("Blue dawn, a Delhi fort balcony: the same boy at seventeen, thin moustache, plain white muslin and one emerald, hands a folded sealed letter to a kneeling mounted messenger, calm and certain; in the courtyard below, thousands of torches and horsemen who have come over to him.", ['9b']),
 # Dress Sharp: London, 1931
 '10a': ("London, November 1931, a grey wet afternoon: a small thin elderly Indian man with a shaved head, round spectacles, a white homespun shawl over a white dhoti and plain sandals walks calmly up a vast palace staircase, seen from behind at three-quarters, between two rows of tall footmen in scarlet and gold; everybody else in black tailcoats turns to look.", []),
 # Manage Your Signal: Paris, 1944
 '11a': ("Paris, 26 August 1944, bright afternoon: seen from behind and below, an extremely tall French general in a plain khaki uniform and kepi walks slowly down the middle of a huge avenue packed with a million cheering people, the great arch far behind, tricolour ribbons without writing.", []),
 '11b': ("The square before a great Gothic cathedral the same day: gunfire from the rooftops, the crowd throwing itself flat on the stones, people crouching behind cars, pigeons bursting up; only the same extremely tall general in khaki stays upright and keeps walking at the same pace toward the dark open doors.", ['11a']),
 # Be the Calmest Person in the Room: the Weddell Sea, 1915
 '12a': ("Antarctica, 1915, violet dusk: a three-masted wooden ship crushed and heeling over in towering broken pack ice, masts snapping, tiny figures and sled dogs on the ice in front of it.", []),
 '12b': ("On the ice beside the wrecked ship at blue dawn: a broad-shouldered Anglo-Irish expedition leader of forty-one, clean-shaven square jaw, wool balaclava pushed back and a thick knitted sweater, hands round a steaming tin mug, speaking quietly to a half circle of frozen frightened men who all watch his face; small tents, one lantern.", ['12a']),
 # Speak Last: the Great Place, the 1930s
 '13a': ("Rolling green hills of the Eastern Cape, South Africa, the 1930s, golden late light: a large circle of Thembu men in blankets and some in worn suits sits on the grass before white round thatched houses, one man standing to speak with his arm out; in the foreground from behind a barefoot boy of about twelve in an oversized shirt watches from beside a wall.", []),
 '13b': ("The same circle at sunset, faces lit gold: a dignified regent in his fifties in a dark three-piece suit sits perfectly still in the middle, hands folded on a stick, listening, while others argue around him.", ['13a']),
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
    with cf.ThreadPoolExecutor(10) as ex:
        for line in ex.map(draw, sys.argv[1].split(',')):
            print(line, flush=True)
