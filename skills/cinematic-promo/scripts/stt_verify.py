"""Transcribe the final mix and compare each script line (similarity >= 0.9). Catches cut tails, muted lines, music masking.
usage: python3 stt_verify.py final.wav lines.json [--model small] [--min 0.9]   (needs faster-whisper; ffmpeg)"""
import json, sys, re, argparse, difflib
p = argparse.ArgumentParser(); p.add_argument('audio'); p.add_argument('lines'); p.add_argument('--model', default='small'); p.add_argument('--min', type=float, default=.9)
o = p.parse_args()
import subprocess, numpy as np
from faster_whisper import WhisperModel
pcm = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', o.audio, '-f', 's16le', '-ac', '1', '-ar', '16000', '-'], capture_output=True, check=True).stdout
audio = np.frombuffer(pcm, np.int16).astype(np.float32) / 32768
segs, _ = WhisperModel(o.model, device='cpu', compute_type='int8').transcribe(audio, language='ko', word_timestamps=False)
norm = lambda s: re.sub(r'[^0-9A-Za-z가-힣]', '', s).lower()
heard = norm(''.join(s.text for s in segs)); L = json.load(open(o.lines, encoding='utf-8')); bad = 0
for i, line in enumerate(L):
    t = norm(line); best = 0.
    for j in range(0, max(1, len(heard) - len(t) + 1)):
        best = max(best, difflib.SequenceMatcher(None, t, heard[j:j + len(t)]).ratio())
        if best > .98: break
    ok = best >= o.min; bad += not ok; print(f"{'OK ' if ok else 'BAD'} {best:.2f} {i:02d} {line}")
print('heard:', heard); sys.exit(1 if bad else 0)
