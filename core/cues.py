"""Sound cue table beside the visual events (core/rules/sfx-sync.md).

  python -m studio cues episodes/<slug>          after build/preview+sound: build/cues.json + build/web/timeline.json
  python -m studio cues pieces/<name> [--fmt sq] after `piece sound` (+ `piece qa` for measured onsets in the MP4)

One row per hit: the visual event (frame at the video fps), the sound, how it is aligned (start | onset | peak), the
measured leading quiet part of the sound (onset ms) and the frame where it becomes audible. Planned rule: audible
frame = event frame + hitOffsetFrames (1 for new work). For pieces the decoded-MP4 measurement from `piece qa` is
shown when present (the delivered file, not the intent)."""
import json, sys
from pathlib import Path


def _row(cols, w):
    return "  ".join(str(c).ljust(x) for c, x in zip(cols, w))


def episode(d):
    p = d / "build" / "cues.json"
    if not p.exists():
        sys.exit(f"{p} missing: run `python -m studio build {d}` (or `step {d} mux`) first")
    C = json.loads(p.read_text(encoding="utf-8")); fps = C["fps"]
    tl = d / "build" / "web" / "timeline.json"
    scenes = json.loads(tl.read_text(encoding="utf-8")).get("scenes", []) if tl.exists() else []
    def scene_at(t):
        s = [x for x in scenes if x["start"] <= t < x["end"]]
        return f"s{s[0]['id']}+f{round((t - s[0]['start']) * fps)}" if s else "-"
    w = [10, 10, 12, 8, 7, 9, 11, 9]
    print(_row(["at", "event f", "scene-local", "sound", "align", "onset ms", "audible f", "late f"], w))
    for c in C["cues"]:
        late = round(c.get("audible_frame", c["event_frame"]) - c["event_frame"], 2)
        print(_row([c["at"], c["event_frame"], scene_at(c["event_s"]), c["type"], c["align"], c.get("onset_ms", "-"),
                    c.get("audible_frame", "-"), late], w))
    print(f"fps {fps:g}, hitOffsetFrames {C['hitOffsetFrames']} (planned late f). Frames are global unless marked s<id>+f<n>.")


def piece(d, fmt="sq"):
    rep = d / "out" / "audio" / "sound_report.json"
    if not rep.exists():
        sys.exit(f"{rep} missing: run `python -m studio piece sound {d} --fmt {fmt}` first")
    R = json.loads(rep.read_text())
    meta = json.loads((d / "out" / f"probe_{fmt}.json").read_text())["meta"]
    qa = d / "out" / f"qa_{fmt}.json"
    meas = {h["frame"]: h for h in json.loads(qa.read_text()).get("hit_detail", [])} if qa.exists() else {}
    w = [8, 22, 8, 9, 11, 14]
    print(_row(["event f", "sound", "align", "onset ms", "audible f", "MP4 measured f"], w))
    cues = sorted(meta["cues"], key=lambda c: c["f"])
    for c, r in zip(cues, R["hits"]):
        name = c["kind"] + (f" ({c['file']})" if c.get("file") else "")
        m = meas.get(c["f"])
        print(_row([c["f"], name[:22], r.get("align", "-") if r.get("transient") else "bed-like", r.get("onset_ms", "-"),
                    r.get("audible_frame", "-"), f"{c['f'] + m['onset_after_visual_frames']:.3f}" if m else "-"], w))
    print(f"fps {meta['fps']}; planned: audible = event + 1 frame (core/rules/sfx-sync.md). LUFS {R['lufs']}, TP {R['true_peak_dbtp']} dBTP.")


def main(a):
    d = Path(a.target)
    return episode(d) if (d / "episode.json").exists() else piece(d, a.fmt)
