"""Step 1 - narration FIRST. One ElevenLabs call per line (with character timestamps), then lay lines on a film timeline.
usage: python3 tts_lines.py <episode_dir> [--voice ID] [--speed 1.05] [--lead 0.5] [--tail 3.2]
reads  <ep>/lines.json : [{"text": "...spoken...", "cap": "optional on-screen caption", "gap": 0.35, "nocap": false}]
writes <ep>/voice.wav (48 kHz mono) and <ep>/tl.json {dur, lines:[{text,cap,start,end,words:[{w,s,e}]}]}
Voice: Bin jB1Cifc2UQbq1gR3wnb0 (default). Never ssjvoice / a cloned owner voice. Institution names: put them in "cap" only, never in "text".
Cached per line (<ep>/tts/<hash>.json) so re-runs after a script edit only pay for changed lines. Needs ELEVENLABS_API_KEY."""
import argparse, base64, hashlib, json, os, subprocess, sys
import numpy as np, soundfile as sf, requests
BANNED = {'ssjvoice'}
ap = argparse.ArgumentParser(); ap.add_argument('ep'); ap.add_argument('--voice', default='jB1Cifc2UQbq1gR3wnb0')
ap.add_argument('--speed', type=float, default=1.05); ap.add_argument('--lead', type=float, default=0.5); ap.add_argument('--tail', type=float, default=3.2)
a = ap.parse_args()
if a.voice.lower() in BANNED: sys.exit('ssjvoice is not allowed: use Bin (jB1Cifc2UQbq1gR3wnb0)')
ep = a.ep; L = json.load(open(os.path.join(ep, 'lines.json'), encoding='utf-8')); cache = os.path.join(ep, 'tts'); os.makedirs(cache, exist_ok=True)
SR = 48000; track = np.zeros(int(SR * a.lead), np.float32); t = a.lead; out = []
for i, ln in enumerate(L):
    key = hashlib.sha1(f"{a.voice}|{a.speed}|{ln['text']}".encode()).hexdigest()[:16]; cj = os.path.join(cache, key + '.json')
    if not os.path.exists(cj):
        r = requests.post(f'https://api.elevenlabs.io/v1/text-to-speech/{a.voice}/with-timestamps?output_format=mp3_44100_128',
            headers={'xi-api-key': os.environ['ELEVENLABS_API_KEY']}, timeout=120,
            json={'text': ln['text'], 'model_id': 'eleven_multilingual_v2', 'voice_settings': {'stability': .5, 'similarity_boost': .8, 'style': .2, 'speed': a.speed}})
        r.raise_for_status(); json.dump(r.json(), open(cj, 'w'))
    j = json.load(open(cj)); mp3 = os.path.join(cache, key + '.mp3'); wav = os.path.join(cache, key + '.wav')
    if not os.path.exists(wav):
        open(mp3, 'wb').write(base64.b64decode(j['audio_base64']))
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', mp3, '-ar', str(SR), '-ac', '1', wav], check=True)
    y, _ = sf.read(wav, dtype='float32'); al = j['alignment']; ch, st, en = al['characters'], al['character_start_times_seconds'], al['character_end_times_seconds']
    # trim trailing silence so 'end' is the real end of speech
    nz = np.nonzero(np.abs(y) > 0.01)[0]; y = y[:nz[-1] + int(.06 * SR)] if len(nz) else y
    words, cur, s0 = [], '', None
    for c, s, e in zip(ch + [' '], st + [st[-1]], en + [en[-1]]):
        if c.isspace():
            if cur: words.append({'w': cur, 's': round(t + s0, 3), 'e': round(t + pe, 3)}); cur = ''
        else:
            if not cur: s0 = s
            cur += c; pe = e
    d = len(y) / SR; out.append({'text': ln['text'], 'cap': ln.get('cap', ln['text']), 'nocap': ln.get('nocap', False), 'start': round(t + (st[0] if st else 0), 3), 'end': round(t + d, 3), 'words': words})
    gap = ln.get('gap', 0.35); track = np.concatenate([track, y, np.zeros(int(gap * SR), np.float32)]); t += d + gap
    print(f'{i:02d} {out[-1]["start"]:6.2f}-{out[-1]["end"]:6.2f}  {ln["text"]}')
dur = round(out[-1]['end'] + a.tail, 2); track = np.pad(track, (0, max(0, int(dur * SR) - len(track))))
sf.write(os.path.join(ep, 'voice.wav'), track, SR); json.dump({'dur': dur, 'voice': a.voice, 'lines': out}, open(os.path.join(ep, 'tl.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('dur', dur, '->', os.path.join(ep, 'tl.json'))
