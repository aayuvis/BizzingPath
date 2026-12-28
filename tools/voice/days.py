#!/usr/bin/env python3
"""days.py — the everyday words of the 30-day course (tools/voice/words.txt), with their sounds: writes data/accent/words.json.

    pip install cmudict && python3 tools/voice/days.py
The sounds come from the CMU dictionary; its weak vowel becomes AX, a T between vowels becomes DX. Each beat gets the sounds that belong to it.
"""
import json, os, re, sys
import cmudict

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
at = lambda p: os.path.join(ROOT, p)
CMU = cmudict.dict()
bank = json.load(open(at('data/accent/accent.json')))
days = json.load(open(at('data/accent/days.json')))
old = {w['word'] for w in bank['words']}
# What an American says, where the dictionary is slower or lists another way first.
OWN = {'twenty': 'T W AH1 N IY0', 'internet': 'IH1 N ER0 N EH2 T', 'center': 'S EH1 N ER0', 'plenty': 'P L EH1 N IY0', 'wanted': 'W AA1 N AH0 D', 'winter': 'W IH1 N ER0', 'printer': 'P R IH1 N ER0', 'county': 'K AW1 N IY0',
       'started': 'S T AA1 R DX AH0 D', 'better': 'B EH1 DX ER0', 'city': 'S IH1 DX IY0', 'later': 'L EY1 DX ER0', 'little': 'L IH1 DX AH0 L', 'letter': 'L EH1 DX ER0', 'waiting': 'W EY1 DX IH0 NG',
       'hour': 'AW1 ER0', 'your': 'Y AO1 R', 'four': 'F AO1 R', 'more': 'M AO1 R', 'door': 'D AO1 R', 'sport': 'S P AO1 R T', 'north': 'N AO1 R TH', 'because': 'B IH0 K AH1 Z', 'want': 'W AA1 N T', 'what': 'W AH1 T', 'have': 'HH AE1 V',
       'enough': 'IH0 N AH1 F', 'before': 'B IH0 F AO1 R', 'different': 'D IH1 F R AH0 N T', 'family': 'F AE1 M L IY0', 'begin': 'B IH0 G IH1 N', 'report': 'R IH0 P AO1 R T', 'support': 'S AH0 P AO1 R T', 'design': 'D IH0 Z AY1 N', 'event': 'IH0 V EH1 N T',
       'office': 'AO1 F AH0 S', 'needed': 'N IY1 D AH0 D', 'today': 'T AH0 D EY1', 'tomorrow': 'T AH0 M AA1 R OW0', 'together': 'T AH0 G EH1 DH ER0', 'electricity': 'IH0 L EH2 K T R IH1 S AH0 T IY0', 'again': 'AH0 G EH1 N', 'load': 'L OW1 D', 'lead': 'L IY1 D',
       'read': 'R IY1 D', 'wrist': 'R IH1 S T', 'can’t': 'K AE1 N T', 'lose': 'L UW1 Z', 'those': 'DH OW1 Z', 'position': 'P AH0 Z IH1 SH AH0 N', 'evening': 'IY1 V N IH0 NG', 'sure': 'SH UH1 R', 'chair': 'CH EH1 R', 'situation': 'S IH2 CH UW0 EY1 SH AH0 N', 'after': 'AE1 F T ER0', 'answer': 'AE1 N S ER0', 'half': 'HH AE1 F', 'visit': 'V IH1 Z AH0 T', 'minute': 'M IH1 N AH0 T'}


def sounds(w):
    s = OWN[w].split() if w in OWN else CMU[w.lower().replace('’', "'")][0]
    return ['AX' if p == 'AH0' else re.sub(r'\d', '', p) for p in s]


VOWEL = re.compile('^[AEIOU]')
ONSET = {'P R', 'T R', 'K R', 'B R', 'D R', 'G R', 'F R', 'TH R', 'P L', 'K L', 'B L', 'G L', 'F L', 'S L', 'S T', 'S P', 'S K', 'S M', 'S N', 'S T R', 'S P R', 'S K R'}


def split(ph, n, word):
    """Consonants between two vowels go to the second, as far as English lets a word start that way."""
    v = [i for i, p in enumerate(ph) if VOWEL.match(p)]
    assert len(v) == n, f'{word}: {ph} is not {n} beats'
    cuts = [0]
    for a, b in zip(v, v[1:]):
        k = b
        while k - 1 > a and (k == b or ' '.join(ph[k - 1:b]) in ONSET) and ph[k - 1] != 'NG':
            k -= 1
        cuts.append(k)
    return [ph[a:b] for a, b in zip(cuts, cuts[1:] + [len(ph)])]


plan, words, day = {}, {}, None
for line in open(at('tools/voice/words.txt')):
    line = line.strip()
    if not line or line[0] == '#':
        continue
    if line[0] == '[':
        day = next(d for d in days if d['id'] == line[1:-1]); plan[day['id']] = []; continue
    if line[0] == '+':
        assert line[1:] in old, line; plan[day['id']].append(line[1:]); continue
    w, beats, say = line.split('|')
    plan[day['id']].append(w)
    if w in words:
        continue
    assert w not in old, f'{w} is already in accent.json'
    b = beats.split('-')
    strong = [i for i, x in enumerate(b) if x.isupper()]
    assert len(strong) == 1, line
    words[w] = {'word': w, 'say': b, 'stress': strong[0], 'group': day['set'], 'sentence': say, 'phones': split(sounds(w), len(b), w), 'watch': day['watch']}
assert list(plan) == [d['id'] for d in days] and all(len(x) == 8 for x in plan.values()), {k: len(v) for k, v in plan.items()}
have = set(bank['pairPhones']) | old | set(words)
pairs = {w: sounds(w) for d in days for p in d['pairs'] for w in p if w not in have}
json.dump({'plan': plan, 'words': list(words.values()), 'pairPhones': pairs}, open(at('data/accent/words.json'), 'w'), ensure_ascii=False, indent=0)
print(len(words), 'new words,', len(pairs), 'new words for the ear')
