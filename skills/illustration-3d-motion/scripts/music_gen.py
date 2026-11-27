#!/usr/bin/env python3
"""Instrumental BGM with ElevenLabs /v1/music, at least as long as the video.

  python music_gen.py <out.mp3> <seconds> "<prompt>"

Prompt pattern: genre + instruments + BPM + "energy from the first second, no vocals, no lead melody competing
with a voice-over, clean mix with space for speech, last 4 seconds gently resolve". Inside the video-studio repo
`python -m studio music <episode> --prompt ...` does the same (set episode.json music.extra for the end card).
"""
import os, sys, requests
out, sec, prompt = sys.argv[1], float(sys.argv[2]), sys.argv[3]
r = requests.post('https://api.elevenlabs.io/v1/music?output_format=mp3_48000_192', headers={'xi-api-key': os.environ['ELEVENLABS_API_KEY']},
                  json={'prompt': prompt, 'music_length_ms': int((sec + 1.5) * 1000), 'force_instrumental': True, 'model_id': 'music_v1'}, timeout=600)
r.raise_for_status(); open(out, 'wb').write(r.content); print('wrote', out)
