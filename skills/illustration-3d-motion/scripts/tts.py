#!/usr/bin/env python3
"""Narration as ONE continuous take (never stitched sentences) + word timings.

  python tts.py <piece-dir> [--voice VOICE_ID] [--model eleven_multilingual_v2] [--cut A-B ...]

Reads <piece-dir>/script.txt (one line per sentence), calls ElevenLabs /with-timestamps once, writes
narration.mp3 (raw), narration.wav (48 kHz, after cuts) and words.json [{word,start,end}].
--cut 25.95-27.15 removes a dead pause and shifts later word times (use it for gaps > 0.8 s).
Inside the video-studio repo you can use `python -m studio tts <episode>` instead (same one-take rule).
Voice: pass your channel voice; the default comes from env TTS_VOICE_ID.
"""
import os, sys, json, base64, argparse, subprocess, requests
ap = argparse.ArgumentParser(); ap.add_argument('dir'); ap.add_argument('--voice', default=os.environ.get('TTS_VOICE_ID'))
ap.add_argument('--model', default='eleven_multilingual_v2'); ap.add_argument('--cut', action='append', default=[])
ap.add_argument('--stability', type=float, default=0.45); ap.add_argument('--speed', type=float, default=1.05)
a = ap.parse_args(); D = os.path.abspath(a.dir)
if not a.voice: sys.exit('pass --voice <ElevenLabs voice id> or set TTS_VOICE_ID')
text = ' '.join(l.strip() for l in open(os.path.join(D, 'script.txt'), encoding='utf-8') if l.strip())
mp3 = os.path.join(D, 'narration.mp3')
if not os.path.exists(mp3):
    r = requests.post(f'https://api.elevenlabs.io/v1/text-to-speech/{a.voice}/with-timestamps?output_format=mp3_44100_128',
                      headers={'xi-api-key': os.environ['ELEVENLABS_API_KEY']}, timeout=300,
                      json={'text': text, 'model_id': a.model, 'voice_settings': {'stability': a.stability, 'similarity_boost': .8, 'speed': a.speed}})
    r.raise_for_status(); j = r.json()
    open(mp3, 'wb').write(base64.b64decode(j['audio_base64'])); json.dump(j['alignment'], open(os.path.join(D, 'alignment.json'), 'w'))
al = json.load(open(os.path.join(D, 'alignment.json')))
words, cur, st = [], '', None
for ch, s, e in zip(al['characters'], al['character_start_times_seconds'], al['character_end_times_seconds']):
    if ch.isspace():
        if cur: words.append({'word': cur, 'start': st, 'end': last}); cur = ''
        continue
    if not cur: st = s
    cur += ch; last = e
if cur: words.append({'word': cur, 'start': st, 'end': last})
cuts = sorted(tuple(map(float, c.split('-'))) for c in a.cut)
sel = '+'.join(f'between(t,{x},{y})' for x, y in cuts)
af = (f"aselect='not({sel})',asetpts=N/SR/TB," if cuts else '') + 'aresample=48000'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', mp3, '-af', af, os.path.join(D, 'narration.wav')], check=True)
for w in words:
    for k in ('start', 'end'):
        w[k] = round(w[k] - sum(y - x for x, y in cuts if w[k] >= y), 3)
json.dump(words, open(os.path.join(D, 'words.json'), 'w', encoding='utf-8'), ensure_ascii=False)
gaps = [(round(words[i]['end'], 2), round(words[i + 1]['start'] - words[i]['end'], 2)) for i in range(len(words) - 1) if words[i + 1]['start'] - words[i]['end'] > .8]
print(f"{len(words)} words, {words[-1]['end']:.2f} s; pauses > 0.8 s (consider --cut): {gaps}")
