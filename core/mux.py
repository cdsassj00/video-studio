"""Two-pass loudnorm (-14 LUFS, TP -1.5 by default) + mux a silent video with a mix -> final MP4 (+faststart).

Shared by every style: story (build/mix.wav + build/video_only.mp4), motion and chart (same file names)."""
import json, re, subprocess
from .config import run


def true_peak(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True, encoding="utf-8", errors="replace")
    m = re.findall(r"Peak:\s+(-?[\d.]+|-inf) dBFS", r.stderr)
    return float(m[-1]) if m and m[-1] != "-inf" else -99.0


def loudnorm_mux(video, wav, out, L, tmp=None, _tp=None, _try=0):
    """AAC encoding can push the true peak a few tenths of a dB above the loudnorm target: the result is measured and,
    if it overshoots TP, re-normalized once with the target lowered by the overshoot."""
    tp = L['TP'] if _tp is None else _tp
    tgt = f"I={L['I']}:TP={tp}:LRA={L['LRA']}"
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(wav), "-af", f"loudnorm={tgt}:print_format=json",
                        "-f", "null", "-"], capture_output=True, text=True, encoding="utf-8", errors="replace")
    m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", r.stderr, re.S)
    j = json.loads(m.group(0))
    af = (f"loudnorm={tgt}:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:"
          f"measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true,aresample=48000")
    norm = tmp or (str(wav).rsplit(".", 1)[0] + "_norm.wav")
    run(["ffmpeg", "-v", "error", "-y", "-i", wav, "-af", af, "-ar", "48000", norm])
    # The video decides the length: pad the audio with silence and cut at the video's end. (Plain -shortest let the
    # AAC stream end a few frames early and silently dropped the last video frames.)
    vdur = float(run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=duration", "-of", "csv=p=0", video],
                     capture_output=True, text=True).stdout.strip().split(",")[0])
    run(["ffmpeg", "-v", "error", "-y", "-i", video, "-i", norm, "-map", "0:v", "-map", "1:a", "-af", "apad",
         "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", f"{vdur:.3f}", "-movflags", "+faststart", out])
    got = true_peak(out)
    if got > L['TP'] + 0.05 and _try < 2:
        print(f"   true peak {got:.2f} dBFS > {L['TP']} after AAC -> re-normalize with TP {tp - (got - L['TP']) - 0.1:.2f}")
        return loudnorm_mux(video, wav, out, L, tmp, tp - (got - L['TP']) - 0.1, _try + 1)
    print("->", out)


def mux(ep):
    """mix.wav (+ BGM when music is on, see core/music.py) -> loudnorm -> final MP4."""
    ep.out.mkdir(exist_ok=True)
    wav = ep.build / "mix.wav"
    from . import music
    if music.enabled(ep):
        music.ensure(ep)
        music.mix(ep, wav, ep.build / "mix_music.wav"); wav = ep.build / "mix_music.wav"
    else:
        print("[music] off (config music / episode.json music / --no-music; never for chart or without narration)")
    loudnorm_mux(ep.build / "video_only.mp4", wav, ep.video_path, ep.cfg["loudness"], ep.build / "mix_norm.wav")
