"""Footage style: free stock video (Pexels -> Pixabay, photos as second fallback) per shot, AI stills/clips as a
fallback for scenes stock cannot cover (hybrid). Rendering, layout, sound and QA are shared with the story style."""
import sys
from core.mux import mux
from core.qa import qa


def _need(ep):
    miss = [f for f in ("narration.mp3", "words.json", "subtitles.json", "shots.json") if not ep.p(f).exists()]
    if miss:
        sys.exit(f"[footage] missing {', '.join(miss)} in {ep.dir} -> run: tts, shots --init, (write queries), shots")


def footage_plan(shots):
    """Light music bed for real footage (no room tone / heartbeat): soft pad + sparse piano, reveal hit, ending."""
    ids = [s["id"] for s in shots]; n = len(ids)
    rev = next((s["id"] for s in shots if s.get("reveal")), ids[max(1, int(n * 0.68)) - 1])
    q = next((s["id"] for s in shots if s["line"].strip().endswith("?") and s["id"] > 1), None)
    ev = [{"kind": "shimmer", "at": 1, "offset": 0.6},
          {"kind": "cold_pad", "from": 1, "to": max(1, rev - 1), "gain": 0.8},
          {"kind": "piano", "from": 1, "to": max(1, rev - 1), "gain": 0.55, "notes": [57, 64, 60, 64]},
          {"kind": "reveal", "at": rev, "gain": 0.8},
          {"kind": "sad_pad", "from": rev, "to": max(rev, n - 1), "gain": 0.8},
          {"kind": "piano", "from": rev, "to": max(rev, n - 2), "gain": 0.5, "notes": [60, 67, 64, 67]},
          {"kind": "ending", "from": max(1, n - 1), "to": n, "gain": 0.85},
          {"kind": "chime", "at": n, "offset": 0.05}]
    if q:
        ev.append({"kind": "pluck_question", "at": q})
    return {"seed": 3, "events": ev}


def fetch(ep, a):
    from .stock import fetch as _f
    only = [x for x in (getattr(a, "shots", None) or "").split(",") if x.strip()]
    return _f(ep, refresh=getattr(a, "refresh", False), only=only or None, dry=getattr(a, "dry", False))


def build(ep, a):
    _need(ep)
    from styles.story.audio import make_mix
    from styles.story.thumb import thumb
    from .render import FootageRenderer
    print("[1/6] stock footage (cached)"); fetch(ep, a)
    print("[2/6] audio"); make_mix(ep, default_plan=footage_plan)
    print("[3/6] render"); FootageRenderer(ep, allow_missing=a.allow_missing).render()
    print("[4/6] mux"); mux(ep)
    print("[5/6] thumb"); thumb(ep, a.allow_missing)
    print("[6/6] qa"); return qa(ep)


def preview(ep, a):
    _need(ep)
    from .render import FootageRenderer
    times = [float(x) for x in (a.at or "1,10,20,30,40").split(",")]
    return FootageRenderer(ep, allow_missing=True).preview(times)


def step(ep, name, a):
    """Single steps: fetch | audio | render | thumb"""
    if name == "fetch":
        return fetch(ep, a)
    if name == "audio":
        from styles.story.audio import make_mix; return make_mix(ep, default_plan=footage_plan)
    if name == "render":
        from .render import FootageRenderer; return FootageRenderer(ep, allow_missing=a.allow_missing).render()
    if name == "thumb":
        from styles.story.thumb import thumb; return thumb(ep, a.allow_missing)
    raise SystemExit(f"footage has no step {name} (fetch | audio | render | thumb)")
