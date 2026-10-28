"""Turn a cut list into plan.json for the film page. Cut starts = first word onset - 0.04 s.
usage: CP_WORK=<dir> python3 plan_cuts.py cuts.json [--names "A,B,C"] [--roll-after LINE]
cuts.json: [[line, [word idx], style, src, srcOffset], ...]  styles: big mid huge pair strike strike2 bul num roll logo tag
A 'roll' cut shows --names one by one with no narration: starts 0.3 s after line --roll-after ends and finishes 0.05 s before the next line's first word."""
import json, os, argparse
from common import work
p = argparse.ArgumentParser(); p.add_argument('cuts'); p.add_argument('--names', default=''); p.add_argument('--roll-after', type=int, default=-1); p.add_argument('--lead', type=float, default=.04)
o = p.parse_args(); W = work(); TL = json.load(open(os.path.join(W, 'tl.json'), encoding='utf-8')); L = TL['lines']; DUR = TL['dur']
out = []
for k, c in enumerate(json.load(open(o.cuts, encoding='utf-8'))):
    li, ws, st, src, off = c[:5]; Wd = [L[li]['words'][i] for i in ws]
    out.append(dict(k=k, line=li, a=round(Wd[0]['a'] - o.lead, 3), words=[dict(w=w['w'].rstrip(',.'), a=w['a']) for w in Wd], style=st, src=src, off=off))
names = [n.strip() for n in o.names.split(',') if n.strip()]
for r in [c for c in out if c['style'] == 'roll']:
    ra = o.roll_after if o.roll_after >= 0 else r['line'] - 1
    t0 = L[ra]['b'] + .3; step = (L[ra + 1]['words'][0]['a'] - .05 - t0) / max(1, len(names))
    r['names'] = [dict(w=n, a=round(t0 + i * step, 3)) for i, n in enumerate(names)]; r['a'] = round(t0 - o.lead, 3); r['words'] = []
    if step < .25 or step > .45: print(f'warn: roll step {step:.2f}s (aim 0.30-0.35); change the gap before line {ra + 1}')
out.sort(key=lambda c: c['a']); out[0]['a'] = 0
for i, c in enumerate(out): c['b'] = out[i + 1]['a'] if i + 1 < len(out) else DUR
lens = [c['b'] - c['a'] for c in out]
print(f'{len(out)} cuts, mean {sum(lens) / len(lens):.2f}s, max {max(lens):.2f}s')
json.dump(dict(dur=DUR, chunks=out), open(os.path.join(W, 'plan.json'), 'w'), ensure_ascii=False, indent=0)
