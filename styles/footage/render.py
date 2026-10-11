"""Footage renderer = the story renderer (same title / band / subtitles / footer / fades in both formats) with
stock clips played in real time: each clip is trimmed from `clip_offset` for exactly the shot length (no speed-up),
scaled and center-cropped to the stage (shorts: 16:9 band; landscape: full 1920x1080). Stock photos and AI
fallback stills get the story Ken Burns move; AI fallback clips (image-to-video) keep story timing."""
import json
from core.config import probe_duration
from styles.story.render import Renderer, ClipReader
from . import stock


class FootageRenderer(Renderer):
    def __init__(self, ep, allow_missing=False):
        mp = ep.p("gen", "stock_manifest.json")
        self.manifest = json.loads(mp.read_text(encoding="utf-8")) if mp.exists() else {"shots": {}}
        if "footer" not in ep.econf and ep.cfg.get("ai_notice") == ep.cfg.get("notices", {}).get("footage"):
            ep.cfg = dict(ep.cfg); ep.cfg["ai_notice"] = stock.footer_notice(ep, self.manifest)
        super().__init__(ep, allow_missing=allow_missing)
        self.offsets = {}
        for s in self.shots:
            if s.get("src") in ("pexels", "pixabay") and s["id"] in self.clips:
                path = self.clips[s["id"]][0]
                dur = s["end"] - s["start"]; cd = probe_duration(path); off = float(s.get("clip_offset") or 0)
                off = max(0.0, min(off, cd - dur - 0.05)) if cd > dur + 0.05 else 0.0
                self.offsets[s["id"]] = off
                self.clips[s["id"]] = (path, min(dur, cd - off - 0.04))   # real time; slight slow-mo only if short

    def load_clip(self, s):
        sid = s["id"]
        if sid not in self.offsets:
            return super().load_clip(s)
        if sid in self.clipframes:
            return self.clipframes[sid]
        for r in self.clipframes.values():
            r.close()
        path, span = self.clips[sid]; dur = s["end"] - s["start"]; sp = span / dur; CW, CH = self.CW, self.CH
        vf = (f"trim=start={self.offsets[sid]:.3f}:duration={span:.3f},setpts=(PTS-STARTPTS)/{sp:.5f},fps={self.fps},"
              f"scale={CW}:{CH}:force_original_aspect_ratio=increase:flags=lanczos,crop={CW}:{CH},unsharp=5:5:0.4:5:5:0.0")
        self.clipframes = {sid: ClipReader(path, vf, CW, CH)}
        return self.clipframes[sid]
