#!/usr/bin/env python3
"""Measure the delivered file (not the intent). Exit 1 on any failure.

  python qa_check.py <final.mp4> [--fps 30] [--size 1080x1920] [--max 60]

Checks: size, fps, frame count == duration x fps, duration < max, H.264 Main yuv420p, AAC 48 kHz,
integrated loudness -14 +-1 LUFS, true peak <= -1.5 dBTP, audio length == video length, faststart.
Inside the video-studio repo, core.qa.check_video does the same plus a contact sheet.
"""
import sys, json, subprocess, argparse, re
ap = argparse.ArgumentParser(); ap.add_argument('f'); ap.add_argument('--fps', type=float, default=30); ap.add_argument('--size', default='1080x1920'); ap.add_argument('--max', type=float, default=60)
a = ap.parse_args()
pr = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-count_frames', '-show_streams', '-show_format', '-of', 'json', a.f], capture_output=True, text=True).stdout)
v = next(s for s in pr['streams'] if s['codec_type'] == 'video'); au = next((s for s in pr['streams'] if s['codec_type'] == 'audio'), None)
dur = float(pr['format']['duration']); nf = int(v['nb_read_frames']); num, den = map(int, v['r_frame_rate'].split('/'))
e = subprocess.run(['ffmpeg', '-hide_banner', '-i', a.f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
I = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', e)[-1]); TP = float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', e)[-1])
head = open(a.f, 'rb').read(200000)
checks = {
 f'size {a.size}': f"{v['width']}x{v['height']}" == a.size,
 f'{a.fps:g} fps': abs(num / den - a.fps) < .01,
 'frames == duration x fps': abs(nf - round(float(v.get('duration', dur)) * a.fps)) <= 1,
 f'duration < {a.max:g}s': dur < a.max,
 'h264 main yuv420p': v['codec_name'] == 'h264' and v.get('profile') == 'Main' and v['pix_fmt'] == 'yuv420p',
 'aac 48 kHz': bool(au) and au['codec_name'] == 'aac' and au['sample_rate'] == '48000',
 'audio length == video length (0.15 s)': bool(au) and abs(float(au['duration']) - float(v['duration'])) <= .15,
 f'loudness -14 +-1 LUFS ({I})': abs(I + 14) <= 1,
 f'true peak <= -1.5 dBTP ({TP})': TP <= -1.5,
 'faststart (moov before mdat)': head.find(b'moov') != -1 and (head.find(b'mdat') == -1 or head.find(b'moov') < head.find(b'mdat')),
}
for k, ok in checks.items(): print(('[OK] ' if ok else '[!!] ') + k)
sys.exit(0 if all(checks.values()) else 1)
