#!/usr/bin/env python3
"""library.py — the business words and phrases (business-words.txt, business-phrases.txt), with their beats and sounds.

    pip install cmudict && python3 tools/voice/library.py            # writes data/accent/library.json
    python3 tools/voice/library.py --all --lines > words.json       # everything, for tools/voice/library.ts to give clip ids
    python3 tools/voice/library.py --show                            # one line each, to read through
The sounds come from the CMU dictionary; the beats are spelled from the sounds, the way the first 200 words spell them.
Only what has its clips, its timing and a beat the judges agreed on goes in (see --all).
"""
import json, os, re, sys
import cmudict

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
at = lambda p: os.path.join(ROOT, p)
CMU = cmudict.dict()
# Where the dictionary lists the other word first (the verb for the noun), or a way few Americans say it now.
OWN = {k.strip(): v.strip() for k, v in (x.split('=') for x in '''
increase = IH1 N K R IY2 S
present = P R IH0 Z EH1 N T
conflict = K AA1 N F L IH2 K T
permit = P ER1 M IH2 T
refund = R IY1 F AH2 N D
upgrade = AH1 P G R EY2 D
project = P R AA1 JH EH2 K T
progress = P R AA1 G R EH2 S
transport = T R AE1 N S P AO2 R T
aggregate = AE1 G R AH0 G AH0 T
recall = R IH0 K AO1 L
delegate = D EH1 L AH0 G EY2 T
articulate = AA0 R T IH1 K Y AH0 L EY2 T
elaborate = IH0 L AE1 B ER0 EY2 T
advocate = AE1 D V AH0 K EY2 T
coordinate = K OW0 AO1 R D AH0 N EY2 T
recap = R IY1 K AE2 P
minutes = M IH1 N AH0 T S
lead = L IY1 D
close = K L OW1 Z
reins = R EY1 N Z
commensurate = K AH0 M EH1 N S ER0 AH0 T
quote = K W OW1 T
tailwind = T EY1 L . W IH2 N D
headwind = HH EH1 D . W IH2 N D
bandwidth = B AE1 N D . W IH2 D TH
network = N EH1 T . W ER2 K
checklist = CH EH1 K . L IH2 S T
lackluster = L AE1 K . L AH2 S . T ER0
backlog = B AE1 K . L AO2 G
proofread = P R UW1 F . R IY2 D
handout = HH AE1 N D . AW2 T
workload = W ER1 K . L OW2 D
turnaround = T ER1 N . ER0 . AW2 N D
turnover = T ER1 N . OW2 . V ER0
breakout = B R EY1 K . AW2 T
pipeline = P AY1 P . L AY2 N
baseline = B EY1 S . L AY2 N
offline = AO1 F . L AY2 N
firewall = F AY1 R . W AO2 L
impact = IH1 M P AE2 K T
implement = IH1 M P L AH0 M EH2 N T
scalability = S K EY2 L AH0 B IH1 L AH0 T IY0
programming = P R OW1 . G R AE2 M . IH0 NG
upload = AH1 P . L OW2 D
debrief = D IY0 . B R IY1 F
bespoke = B IH0 S P OW1 K
superfluous = S UW0 . P ER1 . F L UW0 . AH0 S
capitulate = K AH0 P IH1 CH AH0 L EY2 T
onerous = AA1 N ER0 AH0 S
obsolete = AA2 B S AH0 L IY1 T
intermediary = IH2 N T ER0 M IY1 D IY0 EH2 R IY0
subject = S AH1 B . JH EH0 K T
retention = R IH0 T EH1 N SH AH0 N
revision = R IH0 V IH1 ZH AH0 N
prepare = P R IH0 P EH1 R
repository = R IH0 P AA1 Z AH0 T AO2 R IY0
precaution = P R IH0 K AO1 SH AH0 N
precarious = P R IH0 K EH1 R IY0 AH0 S
cost = K AO1 S T
costs = K AO1 S T S
soft = S AO1 F T
underperform = AH2 N . D ER0 . P ER0 . F AO1 R M
paucity = P AO1 S AH0 T IY0
asap = EY2 . EH2 S . EY2 . P IY1
read = R IY1 D
practice = P R AE1 K T IH0 S
notice = N OW1 T IH0 S
juggling = JH AH1 G . L IH0 NG
record = R EH1 K ER0 D
anecdotal = AE2 N IH0 K D OW1 T AH0 L
whiteboard = W AY1 T . B AO2 R D
metadata = M EH1 T AH0 D EY2 T AH0
usability = Y UW2 Z AH0 B IH1 L AH0 T IY0
wireframe = W AY1 ER0 F R EY2 M
onboarding = AA1 N B AO2 R D IH0 NG
protégé = P R OW1 T AH0 ZH EY2
handoff = HH AE1 N D . AO2 F
counterintuitive = K AW2 N T ER0 IH0 N T UW1 AH0 T IH0 V
outsource = AW1 T . S AO2 R S
upsell = AH1 P . S EH2 L
reseller = R IY1 . S EH2 L . ER0
inquiry = IH1 N K W ER0 IY0
acumen = AE1 K Y AH0 M AH0 N
impasse = IH1 M P AE2 S
juxtapose = JH AH1 K . S T AH0 . P OW2 Z
attendee = AH0 T EH2 N D IY1
rework = R IY1 . W ER2 K
a = AH0
the = DH AH0
of = AH0 V
to = T AH0
and = AH0 N D
for = F ER0
your = Y ER0
our = AW1 ER0
'''.strip().splitlines())}
V = re.compile('^[AEIOU]')
ONSET = {'P R', 'T R', 'K R', 'B R', 'D R', 'G R', 'F R', 'TH R', 'P L', 'K L', 'B L', 'G L', 'F L', 'S L', 'S T', 'S P', 'S K', 'S M', 'S N', 'S T R', 'S P R', 'S K R', 'S P L', 'K W', 'G W', 'T W', 'D W', 'S W', 'S K W', 'K Y', 'P Y', 'B Y', 'F Y', 'V Y', 'M Y', 'HH Y', 'SH R'}
LAX = {'AE', 'EH', 'IH', 'AH', 'UH'}


def sounds(w):
    """The sounds of a word, each vowel with its stress."""
    s = OWN[w].split() if w in OWN else CMU[w][0]
    for i in range(len(s) - 1, 0, -1):  # kuh-REKT, not ker-EKT
        if s[i - 1] == 'ER0' and s[i][-1] == '1':
            s = s[:i - 1] + ['AH0', 'R'] + s[i:]
    out = list(s)
    for i in range(1, len(s) - 1):
        # a T between vowels, before a weak one, is a quick D in America; before "un" it is not
        if s[i] == 'T' and (V.match(s[i - 1]) or s[i - 1] == 'R') and re.match(r'^[AEIOU].0$', s[i + 1]) and s[i + 1:i + 3] not in (['AH0', 'N'], ['IH0', 'N']):
            out[i] = 'DX'
    return out


def split(ph, word):
    if '.' in ph:
        return [b.split() for b in ' '.join(ph).split(' . ')]
    v = [i for i, p in enumerate(ph) if V.match(p)]
    cuts = [0]
    for a, b in zip(v, v[1:]):
        k = b
        while k - 1 > a and (k == b or ' '.join(ph[k - 1:b]) in ONSET) and ph[k - 1] != 'NG':
            k -= 1
        bare = ph[a][:-1]
        if k == a + 1 and k < b and ph[b][-1] != '1' and ((bare in LAX and ph[a][-1] in '12') or (ph[k] == 'R' and bare in {'EH', 'IH', 'AO', 'AA', 'UH'})) and (b - k == 1 or ph[k] in 'S R'):
            k += 1
        cuts.append(k)
    return [ph[a:b] for a, b in zip(cuts, cuts[1:] + [len(ph)])]


CON = {'HH': 'h', 'JH': 'j', 'DX': 'd', 'DH': 'th', 'NG': 'ng'}


def spell(b):
    """One beat, the way the first words are spelled: dih, VEL, up, munt."""
    i = next(k for k, p in enumerate(b) if V.match(p))
    v, before, after = b[i].rstrip('012'), b[:i], b[i + 1:]
    con = lambda ps: ''.join(CON.get(p, p.lower()) for p in ps)
    weak = b[i][-1] == '0'
    r = after[:1] == ['R']
    if r:
        mid = {'AA': 'ar', 'AO': 'or', 'EH': 'air', 'AE': 'air', 'IH': 'eer', 'IY': 'eer', 'UH': 'oor', 'AY': 'yr', 'AW': 'owr'}.get(v, '')
        if mid:
            return con(before) + mid + con(after[1:])
    shut = {'AH': 'u', 'AA': 'ah', 'AE': 'a', 'AO': 'aw', 'AW': 'ow', 'AY': 'y', 'EH': 'e', 'ER': 'ur', 'EY': 'ay', 'IH': 'i', 'IY': 'ee', 'OW': 'oh', 'OY': 'oy', 'UH': 'oo', 'UW': 'oo'}
    wide = {**shut, 'AH': 'uh', 'EH': 'eh', 'ER': 'er', 'IH': 'ih'}
    if v == 'AH' and weak and after and after[0] in {'T', 'D', 'JH'} or (v == 'AH' and weak and (after[:2] == ['S', 'T'] or after == ['Z'])):
        return con(before) + 'i' + con(after)  # MAR-kit, the way it's read
    s = con(before) + (shut if after and not (v == 'ER' and weak) else wide)[v] + con(after)
    if v == 'AY' and not before:
        s = 'eye' + con(after)
    elif v == 'AY' and len(after) == 1 and after[0] not in {'S', 'K', 'V'}:
        s += 'e'
    return s.replace('ngg', 'ng')


def build(text, star):
    """(beats, strong, phones) — star: the word of the phrase that carries it."""
    ws = [w for w in re.split(r"[\s-]+", text.lower().replace('’', "'")) if w]
    ws = [re.sub(r"[^\w']", '', w) for w in ws]
    beats, strong = [], None
    for n, w in enumerate(ws):
        ph = sounds(w)
        if w == 'the' and n + 1 < len(ws) and V.match(sounds(ws[n + 1])[0]):
            ph = ['DH', 'IY0']
        if n == star and not any(p[-1] == '1' for p in ph):  # a small word that carries the phrase: loop IN
            k = next(i for i, p in enumerate(ph) if V.match(p)); ph[k] = ph[k][:-1] + '1'
        for b in split(ph, w):
            if strong is None and n == star and any(p[-1] == '1' for p in b):
                strong = len(beats)
            beats.append([p for p in b])
        assert not (n == star and strong is None), f'{text}: no strong beat in {w}'
    say = [spell(b) for b in beats]
    say = [x.upper() if i == strong else x for i, x in enumerate(say)]
    ph = [['AX' if p == 'AH0' else re.sub(r'\d', '', p) for p in b] for b in beats]
    return say, strong, ph


def read():
    old = {w['word'] for f in ('accent', 'words') for w in json.load(open(at(f'data/accent/{f}.json')))['words']}
    seen, out, group = set(old), [], ''
    for f in ('business-words', 'business-phrases'):
        for line in open(at(f'tools/voice/{f}.txt')):
            line = line.strip()
            if not line or line[0] == '#':
                continue
            if line[0] == '[':
                group = line[1:-1]; continue
            word, say, *means = line.replace("'", '’').split('|')
            if word in seen:
                print('twice:', word, file=sys.stderr); continue
            seen.add(word)
            ws = [w for w in re.split(r'[\s-]+', word) if w]
            star = 0
            if len(ws) > 1:
                key = lambda s: re.sub(r'[^\w’]', '', s.lower())
                hit = [key(x) for x in re.split(r'[\s-]+', say) if '*' in x]
                if not (hit and hit[0] in [key(w) for w in ws]):
                    print('no star:', word, hit, file=sys.stderr); continue
                star = max(i for i, w in enumerate(ws) if key(w) == hit[0])
            try:
                b, s, ph = build(word, star)
            except KeyError as e:
                        print('not in the dictionary:', word, e, file=sys.stderr); continue
            out.append({'word': word, **({'star': star} if len(ws) > 1 else {}), 'say': b, 'stress': s, 'phones': ph, 'group': group, 'sentence': say.replace('*', ''), **({'means': means[0]} if means else {})})
    return out


if __name__ == '__main__':
    words = read()
    if '--show' in sys.argv:
        print('\n'.join(f"{w['word']}: {'-'.join(w['say'])}" for w in words)); sys.exit()
    if '--all' not in sys.argv:
        good = json.load(open(at('data/accent/library-timing.json')))
        words = [w for w in words if w['word'] in good]
    if '--lines' in sys.argv:  # for accent.py: the clip ids are the app's own (lib/speech/clips.ts)
        print(json.dumps(words, ensure_ascii=False)); sys.exit()
    json.dump([{k: v for k, v in w.items() if k != 'star'} for w in words], open(at('data/accent/library.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    print(len(words), 'words and phrases')
