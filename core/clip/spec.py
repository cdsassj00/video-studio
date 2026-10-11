"""clip.json: load, defaults, source-time -> output-time mapping, and the lint (rules in skills/clip-shorts/SKILL.md).

All subtitle / reaction times in clip.json are SOURCE seconds (as read from the transcript); the builder maps them
onto the output timeline through `segments`, so editing a cut never means re-timing subtitles by hand."""
import json, re
from pathlib import Path

LAYOUT = {"stage_y": 330, "stage": [1080, 1350], "anchor_y": 0.35, "push": 0.03, "cas": 0.45, "bg": "0x0B0B10",
          "fps": 30, "fonts_dir": "/usr/share/fonts"}
AUDIO = {"highpass": 70, "comp": "threshold=-24dB:ratio=3:attack=5:release=120:makeup=6dB", "pre_limit": 0.5,
         "lufs": -14, "tp": -1.5, "lra": 11, "post_limit": 0.79}
TITLE = {"size": [76, 96]}
CLOSING = {"tag": "채널 코멘트", "duration": 4.7, "voice_at": 0.3, "audio": "build/closing.wav", "level_lufs": -20.0}
HOOK = (25.0, 45.0)          # body length window (s), closing card not counted
FIRST_LINE = 2.0             # the first subtitle must start within this many seconds
ZOOM_JUMP = 1.05             # crop after a cut must be >= 5 % tighter (visible jump marks the edit)
QUESTION = "댓글로 알려주세요"


class Clip:
    def __init__(self, d):
        self.dir = Path(d).resolve()
        self.path = self.dir / "clip.json"
        if not self.path.exists():
            raise SystemExit(f"{self.path} not found (python -m studio clip new {d})")
        self.j = json.loads(self.path.read_text(encoding="utf-8"))
        self.layout = {**LAYOUT, **self.j.get("layout", {})}
        self.audio = {**AUDIO, **self.j.get("audio", {})}
        self.title = {**TITLE, **self.j.get("title", {})}
        c = self.j.get("closing")
        self.closing = None if (not c or c.get("skip")) else {**CLOSING, **c}
        self.segments = self.j["segments"]
        self.slug = self.j.get("slug") or self.dir.name
        self.build = self.dir / "build"
        self.out = self.dir / "out"
        # output offsets: same arithmetic order as the hand-built v2 scripts (s - in + offset)
        self.offsets, off = [], 0.0
        for s in self.segments:
            self.offsets.append(off)
            off += s["out"] - s["in"]                             # 0.0 + x == x, so a single cut keeps v2's LA + LB
        self.body = off                                           # TM: edited length before the closing card
        self.total = self.body + self.closing["duration"] if self.closing else self.body
        self.voice_at = self.body + self.closing["voice_at"] if self.closing else None

    # --- paths -------------------------------------------------------------------------------------------------------
    def src(self):
        p = Path(self.j["source"]["file"]).expanduser()
        return p if p.is_absolute() else self.dir / p

    def closing_audio(self):
        p = Path(self.closing["audio"]).expanduser()
        return p if p.is_absolute() else self.dir / p

    @property
    def video(self):
        return self.out / f"{self.slug}.mp4"

    # --- time mapping ------------------------------------------------------------------------------------------------
    def seg_of(self, t, slack=0.0):
        for i, s in enumerate(self.segments):
            if s["in"] - slack <= t <= s["out"] + slack:
                return i
        return None

    def map(self, t, seg=None):
        """source seconds -> output seconds (seg = segment index; default = the one containing t)."""
        i = self.seg_of(t) if seg is None else seg
        if i is None:
            raise SystemExit(f"time {t} is outside every segment {[(s['in'], s['out']) for s in self.segments]}")
        s = self.segments[i]
        return t - s["in"] + self.offsets[i]

    def span(self, t0, t1):
        i = self.seg_of(t0)
        if i is None:
            raise SystemExit(f"cue start {t0} is outside every segment")
        if not (self.segments[i]["in"] <= t1 <= self.segments[i]["out"]):
            raise SystemExit(f"cue {t0}-{t1} crosses a cut (segment {i} ends {self.segments[i]['out']})")
        return self.map(t0, i), self.map(t1, i)

    def zoom(self, i):
        return self.layout["stage"][0] / self.segments[i]["crop"][0]


def lint(c, strict=False):
    """Rules from the skill. Returns (errors, warnings)."""
    E, W = [], []
    lo, hi = HOOK
    if not lo <= c.body <= hi:
        W.append(f"body {c.body:.2f}s outside the hook window {lo:g}-{hi:g}s")
    if c.total >= 60:
        E.append(f"total {c.total:.2f}s >= 60s (Shorts limit)")
    subs = c.j.get("subtitles", [])
    if not subs:
        E.append("no subtitles")
    else:
        first = min(c.span(*s["t"])[0] for s in subs)
        if first > FIRST_LINE:
            E.append(f"first line starts at {first:.2f}s (> {FIRST_LINE:g}s): open on the strongest line")
        prev = None
        for s in sorted(subs, key=lambda x: x["t"][0]):
            a, b = c.span(*s["t"])
            if b <= a:
                E.append(f"subtitle {s['ko']!r}: end <= start")
            if prev is not None and a < prev - 1e-6:
                E.append(f"subtitle {s['ko']!r} overlaps the previous one")
            prev = b
            if len(s["ko"]) > 30:
                W.append(f"subtitle {s['ko']!r} is {len(s['ko'])} chars (phrase-level: split it)")
            if not s.get("en"):
                W.append(f"subtitle {s['ko']!r} has no English line")
        if not any(s.get("key") for s in subs):
            W.append("no key line (yellow) marked")
    for i in range(1, len(c.segments)):
        if c.zoom(i) < c.zoom(i - 1) * ZOOM_JUMP:
            E.append(f"cut {i}: crop {c.segments[i]['crop'][:2]} is not >= 5% tighter than {c.segments[i-1]['crop'][:2]} "
                     "(every cut must show as a zoom jump)")
        if not c.segments[i].get("why"):
            W.append(f"cut {i}: say what was removed (segments[{i}].why) for the description")
    for i, s in enumerate(c.segments):
        cw, ch = s["crop"][:2]
        sw, sh = c.layout["stage"]
        if abs(cw / ch - sw / sh) > 0.01:
            E.append(f"segment {i}: crop {cw}x{ch} is not {sw}:{sh} (4:5)")
    t = c.title.get("lines", [])
    if len(t) != 2:
        E.append("title must be exactly 2 lines (line 2 = yellow)")
    for k in ("context", "attribution"):
        if not c.j.get(k):
            E.append(f"missing {k} line")
    cl = c.j.get("closing")
    if not cl:
        E.append("closing takeaway missing (required): add closing{lines,text} or closing{skip: reason}")
    elif cl.get("skip"):
        W.append(f"closing skipped: {cl['skip']}")
    else:
        if len(cl.get("lines", [])) != 2 or not cl.get("text"):
            E.append("closing needs 2 card lines + the spoken text")
        if "line2_at" not in cl:
            E.append("closing.line2_at (seconds after the voice starts) missing: see `clip voice` word timings")
    m = c.j.get("metadata", {})
    d = m.get("description", "")
    src = c.j["source"]
    need = [(QUESTION, f"question line '...? {QUESTION}'"), (src.get("page") or src.get("url") or "http", "source link"),
            ("라이선스", "license line")]
    if len(c.segments) > 1:
        need.append(("편집", "cut note (what was removed, marked by a zoom)"))
    if c.closing:
        need += [("채널", "closing labelled as the channel's interpretation"), ("해석", "closing labelled as interpretation")]
    for key, what in need:
        if key not in d:
            E.append(f"description: missing {what}")
    if "#shorts" not in m.get("title", "").lower():
        W.append("title has no #Shorts")
    if len(m.get("title", "")) > 100:
        E.append("title > 100 chars")
    return E, W


def _toks(text):
    """lower-case word tokens; hyphenated words joined ('long -term' == 'long-term' == 'longterm'), apostrophes kept"""
    return re.findall(r"[a-z0-9']+", text.lower().replace("’", "'").replace(" -", "").replace("-", ""))


def words(path):
    """faster-whisper (ours) or ElevenLabs Scribe JSON -> [(start, end, text)]"""
    d = json.loads(Path(path).read_text(encoding="utf-8"))
    return [(w["start"], w["end"], w["text"]) for w in d["words"] if w.get("type", "word") == "word" and w["text"].strip()]


def verify_quotes(c, threshold=0.8):
    """Compare each subtitle's English line with the transcript words inside its source window (±0.35 s).
    Returns rows (ok, score, english, heard)."""
    import difflib
    tr = c.j.get("transcript")
    if not tr or not (c.dir / tr).exists():
        return None
    W = words(c.dir / tr)
    rows = []
    for s in c.j.get("subtitles", []):
        t0, t1 = s["t"]
        heard = [w for a, b, w in W if a >= t0 - 0.35 and b <= t1 + 0.35 and (a + b) / 2 >= t0 - 0.15 and (a + b) / 2 <= t1 + 0.15]
        A = _toks(s.get("en", ""))
        B = _toks(" ".join(heard))
        sc = 1.0 if A and "".join(A) == "".join(B) else difflib.SequenceMatcher(None, A, B).ratio() if A and B else 0.0
        rows.append((sc >= threshold, sc, s.get("en", ""), " ".join(heard)))
    return rows
