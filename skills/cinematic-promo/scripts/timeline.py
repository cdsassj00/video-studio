"""Place lines on one voice track and turn character timestamps into word timestamps.
usage: CP_WORK=<dir> python3 timeline.py [--tempo 1.1] [--gaps 0.35,0.4,...] [--start 0.45] [--tail 2.8]
gaps[i] = silence before line i (i>=1). A long gap (e.g. 2.75) = the silent institution roll.
writes <work>/voice.wav and <work>/tl.json {dur, lines:[{i,text,a,b,words:[{w,a,b}]}]}.
Fades: never pass afade with d=0 (ffmpeg then mutes/cuts the line); this script applies no fades at all."""
import json, os, argparse, subprocess, numpy as np, soundfile as sf
from common import work
p = argparse.ArgumentParser(); p.add_argument('--tempo', type=float, default=1.1); p.add_argument('--gaps', default=''); p.add_argument('--start', type=float, default=.45); p.add_argument('--tail', type=float, default=2.8)
o = p.parse_args(); W = work(); A = json.load(open(os.path.join(W, 'align.json'), encoding='utf-8')); T = o.tempo; SR = 48000
gaps = [float(g) for g in o.gaps.split(',')] if o.gaps else [.4] * len(A)
gaps = (gaps + [.4] * len(A))[:len(A)]
segs = []; t = o.start; lines = []
for i, a in enumerate(A):
    s = os.path.join(W, f's{i}.wav')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', os.path.join(W, f'v{i}.wav'), '-af', f'atempo={T}', '-ar', str(SR), '-ac', '1', s], check=True)
    x, _ = sf.read(s)
    if i > 0: t += gaps[i]
    segs.append((t, x)); Wd = []; cur = ''; ws = we = 0
    for c, st, en in zip(a['chars'], a['st'], a['en']):
        if c == ' ':
            if cur: Wd.append({'w': cur, 'a': round(t + ws / T, 3), 'b': round(t + we / T, 3)}); cur = ''
            continue
        if not cur: ws = st
        cur += c; we = en
    if cur: Wd.append({'w': cur, 'a': round(t + ws / T, 3), 'b': round(t + we / T, 3)})
    lines.append({'i': i, 'text': a['text'], 'a': round(t, 3), 'b': round(t + len(x) / SR, 3), 'words': Wd}); t += len(x) / SR
dur = round(t + o.tail, 2); out = np.zeros(int(dur * SR) + 1)
for st, x in segs: out[int(st * SR):int(st * SR) + len(x)] += x
# tail check: audio must not end before the last aligned character of every line must not be cut to silence by an edit
for (st, x), l, a in zip(segs, lines, A):
    spoken = a['en'][-1] / T
    if len(x) / SR < spoken - .02: print(f"warn line {l['i']}: audio {len(x) / SR:.2f}s shorter than speech {spoken:.2f}s (cut tail?)")
sf.write(os.path.join(W, 'voice.wav'), out, SR)
json.dump({'dur': dur, 'lines': lines}, open(os.path.join(W, 'tl.json'), 'w'), ensure_ascii=False, indent=0)
print('dur', dur); [print(l['i'], l['a'], l['b'], l['text'][:24]) for l in lines]
