#!/usr/bin/env python3
"""Final QA for a piece: mux sound, then measure the delivered file (not the intent).

  qa.py mux   <piece> <fmt> [--tag final]   silent mp4 + out/audio/<piece>.wav -> out/<piece>_<fmt>.mp4
  qa.py check <piece> <fmt> [--tag final]   ffprobe, loudness (ebur128 on the decoded AAC), true peak,
                                            hit offsets (decoded audio vs visual frame), video + audio loop seam
  qa.py gif   <piece> [--fmt sq] [--width 1200] [--fps 24]   single-palette GIF, < 15 MB
"""
import json, sys, subprocess, pathlib, re
import numpy as np
SR = 48000

def run(cmd): return subprocess.run(cmd, capture_output=True, text=True)

def paths(piece, fmt, tag):
    piece = pathlib.Path(piece); od = piece / 'out' / f'{fmt}_{tag}'
    return piece, od, od / f'{piece.name}_{fmt}_silent.mp4', piece / 'out' / f'{piece.name}_{fmt}.mp4'

def mux(piece, fmt, tag='final'):
    piece, od, silent, final = paths(piece, fmt, tag)
    wav = piece / 'out' / 'audio' / f'{piece.name}.wav'
    r = run(['ffmpeg', '-v', 'error', '-y', '-i', str(silent), '-i', str(wav), '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
             '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-movflags', '+faststart', '-shortest', str(final)])
    if r.returncode: raise SystemExit(r.stderr)
    print('wrote', final); return final

def decode_audio(mp4, tries=3):
    for _ in range(tries):   # retry an empty decode (e.g. file being re-muxed by another run) instead of crashing
        r = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(mp4), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True)
        x = np.frombuffer(r.stdout, dtype='<f4').reshape(-1, 2)
        if len(x): return x
    raise SystemExit(f'audio decode of {mp4} returned no samples: {r.stderr[-300:]}')

def decode_gray(mp4, w=270):
    pr = json.loads(run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'json', str(mp4)]).stdout)['streams'][0]
    h = round(pr['height'] * w / pr['width'] / 2) * 2
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(mp4), '-vf', f'scale={w}:{h}', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True)
    return np.frombuffer(r.stdout, dtype=np.uint8).reshape(-1, h, w).astype(np.float32)

def check(piece, fmt, tag='final'):
    piece, od, silent, final = paths(piece, fmt, tag)
    meta = json.loads((od / 'meta.json').read_text()); fps = meta['fps']; N = meta['N']
    res = {'file': str(final), 'bytes': final.stat().st_size}
    pr = json.loads(run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_name,profile,pix_fmt,width,height,r_frame_rate,nb_frames,sample_rate,channels,bit_rate,color_primaries:format=duration',
                         '-of', 'json', str(final)]).stdout)
    v = [s for s in pr['streams'] if s.get('width')][0]; a = [s for s in pr['streams'] if s.get('sample_rate')][0]
    res['video'] = f"{v['codec_name']} {v['profile']} {v['pix_fmt']} {v['width']}x{v['height']} {v['r_frame_rate']} fps {v['nb_frames']} frames"
    res['audio'] = f"{a['codec_name']} {a['sample_rate']} Hz {a['channels']} ch {int(a.get('bit_rate', 0)) // 1000} kb/s"
    res['duration'] = float(pr['format']['duration'])
    res['frames_ok'] = int(v['nb_frames']) == N
    e = run(['ffmpeg', '-nostats', '-i', str(final), '-map', '0:a', '-af', 'ebur128=peak=true', '-f', 'null', '-']).stderr
    summ = e[e.rfind('Summary:'):]
    res['lufs_integrated'] = float(re.search(r'I:\s+(-?[\d.]+) LUFS', summ).group(1))
    res['true_peak_dbtp'] = float(re.search(r'Peak:\s+(-?[\d.]+) dBFS', summ).group(1))
    # hit offsets: cross-correlate decoded audio against each isolated hit (search +-8 ms around the plan)
    x = decode_audio(final).mean(1); hz = np.load(piece / 'out' / 'audio' / 'hits.npz')
    starts, frames = hz['starts'], hz['frames']; offs = []
    for i, (s0, f) in enumerate(zip(starts, frames)):
        h = hz[f'h{i}'][:int(0.03 * SR)]; best, bl = -1e9, 0
        for lag in range(-int(0.008 * SR), int(0.008 * SR) + 1):
            st = s0 + lag
            if st < 0 or st + len(h) > len(x): continue
            c = float(np.dot(x[st:st + len(h)], h))
            if c > best: best, bl = c, lag
        onset = (s0 + bl) / SR
        seg = x[s0 + bl: s0 + bl + int(0.002 * SR)]; pk = s0 + bl + int(np.argmax(np.abs(seg))) if len(seg) else s0 + bl
        offs.append({'frame': int(f), 'onset_after_visual_frames': round(onset * fps - f, 3), 'first_peak_frame': round(pk / SR * fps, 3), 'err_ms': round(bl / SR * 1000, 3)})
    res['hits'] = len(offs)
    res['hit_offset_frames_min_max'] = [min(o['onset_after_visual_frames'] for o in offs), max(o['onset_after_visual_frames'] for o in offs)] if offs else None
    res['hit_err_ms_max_abs'] = max(abs(o['err_ms']) for o in offs) if offs else None
    # phone band of the whole mix (decoded)
    X = np.abs(np.fft.rfft(x)) ** 2; fr = np.fft.rfftfreq(len(x), 1 / SR)
    res['phone_band_share_mix'] = round(float(X[(fr >= 200) & (fr <= 6000)].sum() / X.sum()), 3)
    # loop seam: video (f N-1 -> f 0) vs median neighbour difference; audio end->start jump vs median step
    g = decode_gray(final); d = np.abs(np.diff(g, axis=0)).mean(axis=(1, 2)); seam = float(np.abs(g[0] - g[-1]).mean())
    res['video_seam_diff'] = round(seam, 3); res['video_median_step'] = round(float(np.median(d)), 3)
    res['video_seam_ratio'] = round(seam / (float(np.median(d)) + 1e-9), 2)
    res['video_max_step'] = round(float(d.max()), 3)
    xa = decode_audio(final).mean(1)
    res['audio_samples'] = len(xa); res['audio_seam_jump'] = round(float(abs(xa[-1] - xa[0])), 4); res['audio_max_interior_step'] = round(float(np.max(np.abs(np.diff(xa)))), 4)
    res['audio_seam_ok'] = bool(res['audio_seam_jump'] <= res['audio_max_interior_step'])
    res['pass'] = bool(res['frames_ok'] and abs(res['lufs_integrated'] + 14) <= 0.5 and res['true_peak_dbtp'] < -1.0
                       and (not offs or (abs(res['hit_offset_frames_min_max'][0] - 1) <= 0.06 and abs(res['hit_offset_frames_min_max'][1] - 1) <= 0.06))
                       and res['video_seam_ratio'] <= 1.5 and res['audio_seam_ok'])
    out = piece / 'out' / f'qa_{fmt}.json'; out.write_text(json.dumps({**res, 'hit_detail': offs}, indent=1))
    print(json.dumps(res, indent=1)); return res

def gif(piece, fmt='sq', width=1200, fps=24, tag='final', limit_mb=15):
    """single-palette GIF under limit_mb. Tries the requested size with fewer colours first, then steps
    size/fps down (full-frame camera moves, e.g. a 3D orbit, cannot fit 1200 px x 24 fps in 15 MB)."""
    piece = pathlib.Path(piece); src = piece / 'out' / f'{piece.name}_{fmt}.mp4'; out = piece / 'out' / f'{piece.name}_{fmt}.gif'
    ladder = [(width, fps, 256, 'sierra2_4a'), (width, fps, 128, 'bayer:bayer_scale=2'), (width, fps, 64, 'none'),
              (960, 20, 96, 'bayer:bayer_scale=3'), (800, 20, 64, 'none'), (720, 15, 96, 'bayer:bayer_scale=4'),
              (640, 15, 96, 'bayer:bayer_scale=4'), (540, 12, 64, 'bayer:bayer_scale=4')]
    for w, f, colors, dither in ladder:
        vf = (f'fps={f},scale={w}:-2:flags=lanczos,split[a][b];[a]palettegen=max_colors={colors}:stats_mode=full[p];'
              f'[b][p]paletteuse=dither={dither}:diff_mode=rectangle')
        r = run(['ffmpeg', '-v', 'error', '-y', '-i', str(src), '-vf', vf, '-loop', '0', str(out)])
        if r.returncode: raise SystemExit(r.stderr)
        mb = out.stat().st_size / 1e6
        print(f'gif {out} {w}px {f}fps {colors} colors {dither}: {mb:.2f} MB')
        if mb < limit_mb:
            (piece / 'out' / f'gif_{fmt}.json').write_text(json.dumps({'file': str(out), 'width': w, 'fps': f, 'colors': colors, 'dither': dither, 'mb': round(mb, 2)}))
            return out, mb, colors
    return out, mb, colors

if __name__ == '__main__':
    a = sys.argv[1:]; tag = a[a.index('--tag') + 1] if '--tag' in a else 'final'
    if a[0] == 'mux': mux(a[1], a[2], tag)
    elif a[0] == 'check': check(a[1], a[2], tag)
    elif a[0] == 'gif': gif(a[1], a[a.index('--fmt') + 1] if '--fmt' in a else 'sq', int(a[a.index('--width') + 1]) if '--width' in a else 1200)
