"""Narration first: one TTS call per line with character timestamps.
usage: CP_WORK=<dir> python3 tts_align.py lines.json [--voice ID] [--speed 1.08]
writes <work>/v<i>.mp3, <work>/v<i>.wav and <work>/align.json. Needs ELEVENLABS_API_KEY.
Default voice = Bin (jB1Cifc2UQbq1gR3wnb0). Never use a cloned owner voice unless asked."""
import json, os, sys, base64, argparse, subprocess, requests
from common import work
p = argparse.ArgumentParser(); p.add_argument('lines'); p.add_argument('--voice', default='jB1Cifc2UQbq1gR3wnb0'); p.add_argument('--speed', type=float, default=1.08)
a = p.parse_args(); W = work(); L = json.load(open(a.lines, encoding='utf-8')); K = os.environ['ELEVENLABS_API_KEY']; out = []
for i, s in enumerate(L):
    r = requests.post(f'https://api.elevenlabs.io/v1/text-to-speech/{a.voice}/with-timestamps?output_format=mp3_44100_128', headers={'xi-api-key': K},
        json={'text': s, 'model_id': 'eleven_multilingual_v2', 'voice_settings': {'stability': .55, 'similarity_boost': .8, 'style': .25, 'speed': a.speed}}, timeout=120)
    r.raise_for_status(); j = r.json(); mp3 = os.path.join(W, f'v{i}.mp3'); open(mp3, 'wb').write(base64.b64decode(j['audio_base64']))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', mp3, '-ar', '48000', '-ac', '1', os.path.join(W, f'v{i}.wav')], check=True)
    al = j['alignment']; out.append({'text': s, 'chars': al['characters'], 'st': al['character_start_times_seconds'], 'en': al['character_end_times_seconds']})
    print(i, round(al['character_end_times_seconds'][-1], 2), s[:30])
json.dump(out, open(os.path.join(W, 'align.json'), 'w'), ensure_ascii=False)
