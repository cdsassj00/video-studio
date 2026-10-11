"""append the final QA receipts (qa_<fmt>.json, sound_report.json, gif_<fmt>.json) to pieces/<name>/LOG.md"""
import json, pathlib, sys
piece = pathlib.Path(sys.argv[1]); notes = sys.argv[2:]; out = piece / 'out'
L = ['', '## Final QA (blur 4 subframes, shutter 0.5, full res)', '']
for fmt in ('sq', 'vt'):
    q = out / f'qa_{fmt}.json'
    if not q.exists(): continue
    r = json.loads(q.read_text())
    L += [f'### {fmt}: {"PASS" if r["pass"] else "FAIL"}', '```',
          f'file        {r["file"]}  ({r["bytes"] / 1e6:.2f} MB)', f'video       {r["video"]}', f'audio       {r["audio"]}',
          f'loudness    {r["lufs_integrated"]} LUFS integrated, {r["true_peak_dbtp"]} dBTP true peak (decoded AAC)',
          f'hits        {r["hits"]} hits, onset after visual event {r["hit_offset_frames_min_max"]} frames, max err {r["hit_err_ms_max_abs"]} ms',
          f'phone band  {r["phone_band_share_mix"]} of mix energy in 200 Hz-6 kHz',
          f'video seam  last->first frame diff {r["video_seam_diff"]} vs median step {r["video_median_step"]} (ratio {r["video_seam_ratio"]})',
          f'audio seam  jump {r["audio_seam_jump"]} <= max interior step {r["audio_max_interior_step"]}: {r["audio_seam_ok"]}', '```', '']
s = json.loads((out / 'audio' / 'sound_report.json').read_text()); tr = [h for h in s['hits'] if h.get('transient')]
L += ['### Sound (synth report)', '```', f'LUFS {s["lufs"]}  TP {s["true_peak_dbtp"]} dBTP  hits {len(tr)}',
      f'K-weighted hit-over-bed {min(h["delta_kdb"] for h in tr)}..{max(h["delta_kdb"] for h in tr)} dB',
      f'per-hit phone-band share min {min(h["phone_band_share"] for h in tr)}', '```', '']
g = out / 'gif_sq.json'
if g.exists():
    g = json.loads(g.read_text()); L += [f'GIF: {g["file"]}  {g["width"]} px, {g["fps"]} fps, {g["colors"]} colours ({g["dither"]}), {g["mb"]} MB, single palette.', '']
if notes: L += ['### Known weak spots', ''] + [f'- {n}' for n in notes] + ['']
with open(piece / 'LOG.md', 'a') as f: f.write('\n'.join(L))
print('\n'.join(L))
