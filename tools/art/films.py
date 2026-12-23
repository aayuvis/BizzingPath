#!/usr/bin/env python3
"""films.py — the photographs of the films written after the laws. The briefs come with the scripts, as {"<n><letter>": "brief"}.

    NB_MODELS=… python3 tools/art/films.py <pics.json> [29a,30b,…]   → tools/art/raw/law-<key>.png and public/watch/img/<key>.webp
b is photographed from a, and c from both, so a person stays the same person ("same" or "that" in a brief asks for it). Only what is missing is made.
"""
import json, os, sys, concurrent.futures as cf
import laws

F = json.load(open(sys.argv[1]))
laws.F = F
laws.REF = {'b': 'a', 'c': 'ab', 'd': 'ab', 'e': 'ab'}


if __name__ == '__main__':
    keys = sys.argv[2].split(',') if len(sys.argv) > 2 else [k for k in F if not os.path.exists(f'{laws.OUT}/{k}.webp')]
    with cf.ThreadPoolExecutor(16) as ex:
        for wave in ('a', 'b', 'cde'):
            for line in ex.map(laws.draw, [k for k in keys if k[-1] in wave]): print(line, flush=True)
