"""Step 6 - frames + mix -> mp4 (H.264 high, crf 14, tune animation keeps hairlines crisp; yuv420p for players).
usage: python3 encode.py <episode_dir> <out.mp4> [--fps 30]"""
import argparse, os, subprocess
ap = argparse.ArgumentParser(); ap.add_argument('ep'); ap.add_argument('out'); ap.add_argument('--fps', default='30'); a = ap.parse_args()
os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', a.fps, '-i', os.path.join(a.ep, 'frames', 'f%05d.png'), '-i', os.path.join(a.ep, 'mix.wav'),
    '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '14', '-tune', 'animation', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', a.out], check=True)
print('->', a.out)
