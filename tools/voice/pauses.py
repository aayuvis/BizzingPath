#!/usr/bin/env python3
"""pauses.py — shortens a pause that stalls a clip (over 1.1 s) to 0.65 s, inside the silence only; the speech is untouched.

    npx tsx tools/voice/clips.ts > clips.json && python3 tools/voice/pauses.py clips.json
A line with "..." keeps its pauses: they are blanks for the listener.
"""
import concurrent.futures as cf, json, os, re, subprocess, sys
import numpy as np

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public/audio')
SR, LIMIT, KEEP = 24000, 1.1, .65


def pcm(f):
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True, check=True).stdout, np.int16)


def one(c):
    f = os.path.join(OUT, c['id'] + '.mp3')
    if re.search(r'\.\.\.|…', c['text']) or not os.path.exists(f):
        return
    e = subprocess.run(['ffmpeg', '-hide_banner', '-i', f, '-af', f'silencedetect=n=-42dB:d={LIMIT}', '-f', 'null', '-'], capture_output=True, text=True).stderr
    at = list(zip([float(x) for x in re.findall(r'silence_start: (-?[\d.]+)', e)], [float(x) for x in re.findall(r'silence_end: ([\d.]+)', e)]))
    if not at:
        return
    x = pcm(f)
    for a, b in reversed(at):
        i, j = int((a + KEEP / 2) * SR), int((b - KEEP / 2) * SR)
        x = np.concatenate([x[:i], x[j:]])
    tmp = f + '.part.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '48k', tmp], input=x.tobytes(), check=True)
    os.replace(tmp, f)
    return f"{c['id']} {[round(b - a, 2) for a, b in at]} {c['text'][:50]!r}"


if __name__ == '__main__':
    with cf.ThreadPoolExecutor(os.cpu_count() * 2) as ex:
        print('\n'.join(x for x in ex.map(one, json.load(open(sys.argv[1]))) if x))
