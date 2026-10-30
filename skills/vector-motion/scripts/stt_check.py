"""Step 7 - speech-to-text sync check on the FINAL mp4 (local faster-whisper). Two checks per line:
 1. text: transcript contains the line (similarity >= --min, default 0.85)
 2. sync: first heard word of each line starts within --tol s (default 0.45; whisper word times jitter ~0.3 s) of its tl.json start, after removing
    whisper's constant bias (median offset over all lines, must itself be <= 0.7 s) (cuts were placed on tl.json)
usage: python3 stt_check.py <final.mp4> <episode_dir> [--model small]   exit 1 on any BAD"""
import argparse, difflib, json, os, re, subprocess, sys, numpy as np
from faster_whisper import WhisperModel
ap = argparse.ArgumentParser(); ap.add_argument('video'); ap.add_argument('ep'); ap.add_argument('--model', default='small'); ap.add_argument('--min', type=float, default=.85); ap.add_argument('--tol', type=float, default=.45)
o = ap.parse_args(); TL = json.load(open(os.path.join(o.ep, 'tl.json'), encoding='utf-8'))
pcm = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', o.video, '-f', 's16le', '-ac', '1', '-ar', '16000', '-'], capture_output=True, check=True).stdout
au = np.frombuffer(pcm, np.int16).astype(np.float32) / 32768
segs, _ = WhisperModel(o.model, device='cpu', compute_type='int8').transcribe(au, language='ko', word_timestamps=True)
norm = lambda s: re.sub(r'[^0-9A-Za-z가-힣]', '', s).lower()
words = [(w.start, norm(w.word)) for s in segs for w in s.words if norm(w.word)]
heard = ''.join(w for _, w in words); pos = []; k = 0
for _, w in words: pos.append(k); k += len(w)
def t_at(ci):  # time of the word containing heard[ci]
    for (st, w), p in zip(words, pos):
        if p <= ci < p + len(w): return st
    return None
bad = 0; rep = []
for i, ln in enumerate(TL['lines']):
    t = norm(ln['text']); best, bj = 0., 0
    for j in range(0, max(1, len(heard) - len(t) + 1)):
        r = difflib.SequenceMatcher(None, t, heard[j:j + len(t)]).ratio()
        if r > best: best, bj = r, j
    ts = t_at(bj); off = None if ts is None else ts - ln['start']
    rep.append({'i': i, 'sim': round(best, 2), 'offset_s': None if off is None else round(off, 2), 'text': ln['text']})
# whisper word starts carry a constant bias (often 0.2-0.5 s early): judge each line against the median offset
offs = sorted(r['offset_s'] for r in rep if r['offset_s'] is not None); med = offs[len(offs) // 2] if offs else 0
for r in rep:
    off = r['offset_s']; ok = bool(r['sim'] >= o.min and off is not None and abs(off - med) <= o.tol and abs(med) <= .7); r['ok'] = ok; bad += not ok
    print(f"{'OK ' if ok else 'BAD'} sim {r['sim']:.2f} off {'?' if off is None else f'{off - med:+.2f}'}s  {r['i']:02d} {r['text']}")
print(f'whisper bias (median) {med:+.2f}s; tolerance +-{o.tol}s around it')
json.dump({'heard': heard, 'lines': rep}, open(os.path.join(o.ep, 'stt_report.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
sys.exit(1 if bad else 0)
