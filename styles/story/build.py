"""Story style: AI stills / image-to-video clips composed in Python (PIL) -> build/video_only.mp4, synth sound -> build/mix.wav."""
from core.mux import mux
from core.qa import qa


def _need(ep):
    import sys
    miss = [f for f in ("narration.mp3", "words.json", "subtitles.json", "shots.json") if not ep.p(f).exists()]
    if miss:
        sys.exit(f"[story] missing {', '.join(miss)} in {ep.dir} -> run: tts, shots --init, (write shots.json), shots")


def build(ep, a):
    _need(ep)
    from .audio import make_mix
    from .render import Renderer
    from .thumb import thumb
    print("[1/5] audio"); make_mix(ep)
    print("[2/5] render"); Renderer(ep, allow_missing=a.allow_missing).render()
    print("[3/5] mux"); mux(ep)
    print("[4/5] thumb"); thumb(ep, a.allow_missing)
    print("[5/5] qa"); return qa(ep)


def preview(ep, a):
    _need(ep)
    from .render import Renderer
    times = [float(x) for x in (a.at or "1,10,20,30,40").split(",")]
    return Renderer(ep, allow_missing=True).preview(times)


def step(ep, name, a):
    """Single steps: audio | render | thumb"""
    if name == "audio":
        from .audio import make_mix; return make_mix(ep)
    if name == "render":
        from .render import Renderer; return Renderer(ep, allow_missing=a.allow_missing).render()
    if name == "thumb":
        from .thumb import thumb; return thumb(ep, a.allow_missing)
    raise SystemExit(f"story has no step {name}")
