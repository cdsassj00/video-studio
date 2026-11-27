#!/usr/bin/env python3
"""Generate a small SFX kit with ElevenLabs sound-generation (cached; skips files that exist).

  python sfx_gen.py <sfx-dir>

Edit KIT to taste. Kinds are referenced by META.cues[].kind in index.html and placed by mix.py.
"""
import os, sys, requests
KIT = {
 'drop':    ('single ink drop falling into water, deep soft plop with gentle ripple, close, clean', 1.2),
 'shatter': ('glass and gold crystal shattering into hundreds of tiny shards, bright sparkle tail, cinematic', 2.5),
 'boom':    ('deep cinematic sub boom impact with short reverb tail', 2.0),
 'shimmer': ('magical rising shimmer, soft bell chimes swelling upward, airy', 1.5),
 'brush':   ('calligraphy brush stroke on paper, quick soft swoosh', 0.8),
 'whoosh':  ('soft airy cinematic whoosh passing by, smooth, no hit', 1.0),
 'ping':    ('soft crystal glass ping, single bright tone, short tail', 0.8),
 'stamp':   ('wooden seal stamp pressed firmly on paper, short thud', 0.6),
 'riser':   ('short cinematic riser swelling into a hit, tension build', 1.6),
 'beam':    ('soft electric light beam hum swelling, ethereal energy', 1.4),
}
D = sys.argv[1]; os.makedirs(D, exist_ok=True); K = os.environ['ELEVENLABS_API_KEY']
for k, (p, d) in KIT.items():
    f = os.path.join(D, k + '.mp3')
    if os.path.exists(f): continue
    r = requests.post('https://api.elevenlabs.io/v1/sound-generation', headers={'xi-api-key': K},
                      json={'text': p, 'duration_seconds': d, 'prompt_influence': .6}, timeout=120)
    print(k, r.status_code)
    if r.ok: open(f, 'wb').write(r.content)
