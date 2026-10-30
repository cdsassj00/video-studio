"""Step 6 - frames + mix -> mp4 (H.264 high, crf 14, tune animation keeps hairlines crisp; yuv420p for players).
usage: python3 encode.py <episode_dir> <out.mp4> [--fps 30] [--mobile]   (--mobile also writes <out>_m720.mp4)"""
import argparse, os, subprocess
ap = argparse.ArgumentParser(); ap.add_argument('ep'); ap.add_argument('out'); ap.add_argument('--fps', default='30')
ap.add_argument('--mobile', action='store_true', help='phone-playable copy: 720p (short side), crf 28, yuv420p, faststart, ~8 MB / 2.5 min')
a = ap.parse_args()
os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', a.fps, '-i', os.path.join(a.ep, 'frames', 'f%05d.png'), '-i', os.path.join(a.ep, 'mix.wav'),
    '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '14', '-tune', 'animation', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', a.out], check=True)
print('->', a.out)
if a.mobile:  # the owner's phone could not play the full-res file; this 720p one (8.5 MB for 2:29) worked
    mo = os.path.splitext(a.out)[0] + '_m720.mp4'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', a.out, '-vf', "scale='if(gt(iw,ih),-2,720)':'if(gt(iw,ih),720,-2)':flags=lanczos",
        '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.0', '-preset', 'slow', '-crf', '28', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', mo], check=True)
    print('-> mobile', mo, round(os.path.getsize(mo) / 1e6, 1), 'MB')
