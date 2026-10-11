"""Shared configuration, paths, fonts, ffmpeg helpers and the Episode model (cross-platform, no hardcoded paths)."""
import json, os, platform, shutil, subprocess, sys
from pathlib import Path

STUDIO_DIR = Path(__file__).resolve().parent.parent       # the repo root (video-studio)
KIT_DIR = STUDIO_DIR                                      # backwards compatible name
COMMON_DIR = STUDIO_DIR / "core"
WEB_DIR = COMMON_DIR / "web"
FONT_DIR = WEB_DIR / "fonts"
STYLES = ("story", "motion", "chart", "whiteboard", "scrapbook", "footage", "capture")   # keep in sync with styles/__init__.py

DEFAULTS = {
    "channel_footer": "",                         # footer line 1 (your channel tagline), set in config.json
    "ai_notice": "",                              # footer line 2; default comes from notices[style]
    "notices": {
        "story": "※ 장면은 AI 생성 재구성입니다",
        "motion": "※ 그래픽은 이해를 돕기 위한 재구성입니다",
        "chart": "",
        "whiteboard": "※ 그림은 이해를 돕기 위한 설명용 그래픽입니다",
        "scrapbook": "※ 그림은 이해를 돕기 위한 재구성입니다",
        "capture": "※ 출처 문장을 그대로 옮겨 재구성한 화면입니다 (캡처 아님)",
        "footage": "※ 영상: 무료 스톡({sites})",                       # {sites} = Pexels·Pixabay actually used
        "footage_hybrid": "※ 스톡 영상({sites}) + 일부 AI 생성 재구성 장면",
    },
    "stock": {"cache_hours": 168, "margin": 0.6, "skip_head": 0.8},   # footage style (keys: env PEXELS_API_KEY / PIXABAY_API_KEY)
    "voice_id": "jB1Cifc2UQbq1gR3wnb0",          # ElevenLabs "Bin"
    "tts_model": "eleven_multilingual_v2",
    "tts_speed": 1.2,
    "tts_trim_pauses": {"shorts": 0.3, "landscape": 0},   # shorten pauses between words/sentences to this (s); 0 = off.
                                                        # originals kept as narration.orig.mp3 / alignment.orig.json
    "voice_settings": {"stability": 0.45, "similarity_boost": 0.8, "style": 0.3, "use_speaker_boost": True},
    "tts_chunk_chars": 1800,                      # landscape: max characters per ElevenLabs request (split at sentences)
    "tts_chunk_gap": 0.35,                        # silence between chunks inside a chapter (s)
    "tts_chapter_gap": 0.7,                       # silence between chapters (s)
    "tts_seed": 7,                                # same seed for every chunk -> steadier voice
    "tail_hold": 1.0,                             # seconds kept after the last word (fade out)
    "music": {"shorts": True, "landscape": False},  # BGM (ElevenLabs /v1/music, cached music.mp3) under the voice;
                                                    # true/false or per format. episode.json "music" and --no-music override
    "music_options": {"model": "music_v1", "extra": 1.0, "duck_db": -22, "gap_db": -12, "end_db": -6},  # see core/music.py
    "fps": 30,
    "loudness": {"I": -14, "TP": -1.5, "LRA": 11},
    "fonts": {"display": "", "bold": "", "regular": ""},
    "render": {"workers": 2, "chromium_path": "", "format": "png"},   # motion/chart frame capture
    "chart": {"bpm": 118, "key": 0, "bed_level_narrated": 0.22},
    "crosspost": {"enabled": False, "command": "", "targets": []},     # optional hook, see core/crosspost.py
    "youtube": {
        "channel_id": "",                         # e.g. UCxxxx ; upload aborts if the login is another channel
        "client_secret": "~/.shorts_studio/client_secret.json",
        "token": "~/.shorts_studio/token.json",
        "privacy": "private",
    },
}

ENV_MAP = {  # env var -> dotted config key
    "SHORTS_CHANNEL_ID": "youtube.channel_id",
    "SHORTS_CLIENT_SECRET": "youtube.client_secret",
    "SHORTS_TOKEN": "youtube.token",
    "SHORTS_VOICE_ID": "voice_id",
    "SHORTS_TTS_SPEED": "tts_speed",
    "SHORTS_FONT_DISPLAY": "fonts.display",
    "SHORTS_FONT_BOLD": "fonts.bold",
    "SHORTS_FONT_REGULAR": "fonts.regular",
    "CHROMIUM_PATH": "render.chromium_path",
}


def _merge(a, b):
    out = dict(a)
    for k, v in b.items():
        out[k] = _merge(out[k], v) if isinstance(v, dict) and isinstance(out.get(k), dict) else v
    return out


def load_config(episode=None, explicit=None):
    """Merge: defaults < ~/.shorts_studio/config.json < studio config.json < ./config.json < episode/config.json < --config < env."""
    cfg = DEFAULTS
    cands = [Path.home() / ".shorts_studio" / "config.json", STUDIO_DIR / "config.json", Path.cwd() / "config.json"]
    if episode:
        cands.append(Path(episode) / "config.json")
    if explicit:
        cands.append(Path(explicit))
    seen = set()
    for p in cands:
        p = p.resolve()
        if p in seen or not p.is_file():
            continue
        seen.add(p)
        cfg = _merge(cfg, json.loads(p.read_text(encoding="utf-8")))
    for env, key in ENV_MAP.items():
        if os.environ.get(env):
            d = cfg = json.loads(json.dumps(cfg))
            *head, last = key.split(".")
            for h in head:
                d = d[h]
            val = os.environ[env]
            d[last] = float(val) if last == "tts_speed" else val
    return cfg


def expand(p):
    return Path(os.path.expandvars(os.path.expanduser(str(p))))


# ---------------------------------------------------------------- fonts
def _font_candidates():
    home = Path.home()
    kit = FONT_DIR
    win = Path(os.environ.get("WINDIR", "C:/Windows")) / "Fonts"
    winuser = home / "AppData/Local/Microsoft/Windows/Fonts"
    lin = [Path("/usr/share/fonts"), Path("/usr/local/share/fonts"), home / ".fonts", home / ".local/share/fonts"]
    mac = [Path("/Library/Fonts"), Path("/System/Library/Fonts"), home / "Library/Fonts", Path("/System/Library/Fonts/Supplemental")]
    roots = [kit, win, winuser] + lin + mac
    display = ["BlackHanSans-Regular.ttf"]
    bold = ["NotoSansKR-Bold.ttf", "NotoSansKR-Bold.otf", "NotoSansKR[wght].ttf", "NotoSansKR-VariableFont_wght.ttf",
            "NotoSansCJK-Bold.ttc#1", "NotoSansCJKkr-Bold.otf", "malgunbd.ttf", "AppleSDGothicNeo.ttc#6", "NanumGothicBold.ttf"]
    regular = ["NotoSansKR-Regular.ttf", "NotoSansKR-Regular.otf", "NotoSansKR[wght].ttf", "NotoSansKR-VariableFont_wght.ttf",
               "NotoSansCJK-Regular.ttc#1", "NotoSansCJKkr-Regular.otf", "malgun.ttf", "AppleSDGothicNeo.ttc#0", "NanumGothic.ttf"]
    return roots, display, bold, regular


_index_cache = None


def _find(name, roots):
    global _index_cache
    fname, _, idx = name.partition("#")
    for r in roots[:3]:  # cheap direct checks first (kit + windows)
        if (r / fname).is_file():
            return f"{r / fname}#{idx}" if idx else str(r / fname)
    if _index_cache is None:
        _index_cache = {}
        for r in roots[3:]:
            if r.is_dir():
                for dp, _, fs in os.walk(r):
                    for f in fs:
                        _index_cache.setdefault(f.lower(), os.path.join(dp, f))
    p = _index_cache.get(fname.lower())
    if p:
        return f"{p}#{idx}" if idx else p
    return None


def resolve_fonts(cfg):
    roots, display, bold, regular = _font_candidates()
    out = {}
    for role, names in (("bold", bold), ("regular", regular), ("display", display)):
        given = cfg.get("fonts", {}).get(role)
        if given:
            path = str(expand(given.split("#")[0]))
            if not Path(path).is_file():
                sys.exit(f"[fonts] {role} font not found: {given}")
            out[role] = path + ("#" + given.split("#")[1] if "#" in given else "")
            continue
        for n in names:
            f = _find(n, roots)
            if f:
                out[role] = f
                break
    if "bold" not in out:
        sys.exit("[fonts] 한글 폰트를 찾지 못했습니다. `python -m studio fonts` 로 내려받거나 config.json 의 fonts 에 경로를 지정하세요.")
    out.setdefault("regular", out["bold"])
    if "display" not in out:
        print("[fonts] Black Han Sans 없음 -> bold 폰트로 대체 (python -m studio fonts 로 설치 가능)", file=sys.stderr)
        out["display"] = out["bold"]
    return out


def load_font(spec, size, weight=None):
    from PIL import ImageFont
    path, _, idx = spec.partition("#")
    f = ImageFont.truetype(path, size, index=int(idx) if idx else 0)
    try:  # variable fonts (e.g. NotoSansKR[wght].ttf): pick a weight
        axes = f.get_variation_axes()
        if axes and weight:
            f.set_variation_by_axes([weight])
    except Exception:
        pass
    return f


FONT_URLS = {
    "BlackHanSans-Regular.ttf": "https://github.com/google/fonts/raw/main/ofl/blackhansans/BlackHanSans-Regular.ttf",
    "NotoSansKR[wght].ttf": "https://github.com/google/fonts/raw/main/ofl/notosanskr/NotoSansKR%5Bwght%5D.ttf",
}


def download_fonts():
    import requests
    d = FONT_DIR
    d.mkdir(exist_ok=True)
    for name, url in FONT_URLS.items():
        p = d / name
        if p.exists():
            print("exists", p); continue
        print("downloading", url)
        r = requests.get(url, timeout=120); r.raise_for_status()
        p.write_bytes(r.content)
        print("saved", p, len(r.content), "bytes")


# ---------------------------------------------------------------- ffmpeg
def need_ffmpeg():
    for b in ("ffmpeg", "ffprobe"):
        if not shutil.which(b):
            hint = "winget install Gyan.FFmpeg" if platform.system() == "Windows" else (
                "brew install ffmpeg" if platform.system() == "Darwin" else "sudo apt install ffmpeg")
            sys.exit(f"{b} 가 PATH 에 없습니다. 설치: {hint}")


def run(cmd, **kw):
    kw.setdefault("check", True)
    return subprocess.run([str(c) for c in cmd], **kw)


def probe_duration(p):
    r = run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p], capture_output=True, text=True)
    return float(r.stdout.strip())


# ---------------------------------------------------------------- episode
class Episode:
    def __init__(self, path, cfg=None):
        self.dir = Path(path).resolve()
        if not self.dir.is_dir():
            sys.exit(f"episode folder not found: {self.dir}")
        self.cfg = cfg or load_config(self.dir)
        self.slug = self.dir.name
        ej = self.dir / "episode.json"
        self.econf = json.loads(ej.read_text(encoding="utf-8")) if ej.is_file() else {}
        self.style = self.econf.get("style") or ("story" if (self.dir / "shots.json").exists() else None)
        if self.style and self.style not in STYLES:
            sys.exit(f"episode.json style must be one of {STYLES}, got {self.style!r}")
        if not self.cfg.get("ai_notice"):
            self.cfg = dict(self.cfg); self.cfg["ai_notice"] = self.cfg.get("notices", {}).get(self.style or "story", "")
        if "footer" in self.econf:                 # episode.json can override both footer lines
            f = list(self.econf["footer"]) + ["", ""]
            self.cfg = dict(self.cfg); self.cfg["channel_footer"], self.cfg["ai_notice"] = f[0], f[1]
        from .formats import get as _fmt, DEFAULT_FORMAT
        self.format = self.econf.get("format", DEFAULT_FORMAT)
        self.fmt = _fmt(self.format)
        self.size = self.fmt["size"]
        self.build = self.dir / "build"
        self.out = self.dir / "out"

    def p(self, *a):
        return self.dir.joinpath(*a)

    def json(self, name):
        return json.loads(self.p(name).read_text(encoding="utf-8"))

    def save_json(self, name, data):
        self.p(name).write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")

    @property
    def metadata(self):
        return self.json("metadata.json") if self.p("metadata.json").exists() else {}

    @property
    def video_path(self):
        return self.out / f"{self.slug}.mp4"

    def ensure_dirs(self):
        self.build.mkdir(exist_ok=True); self.out.mkdir(exist_ok=True)

    @property
    def narrated(self):
        """story/motion always narrated; chart only when episode.json says narration: true."""
        return self.style != "chart" or bool(self.econf.get("narration"))

    def footer_lines(self):
        return [x for x in (self.cfg.get("channel_footer", ""), self.cfg.get("ai_notice", ""))]

    @property
    def thumb_path(self):
        """shorts: out/thumb.png (1080x1920); landscape: out/thumb.jpg (1280x720)."""
        return self.out / ("thumb.jpg" if self.format == "landscape" else "thumb.png")

    @property
    def landscape(self):
        return self.format == "landscape"

    def chapters(self):
        """chapters.json -> [{title, start, word}] (landscape); [] when absent."""
        return self.json("chapters.json") if self.p("chapters.json").exists() else []

    def total(self):
        words = self.json("words.json")
        return round(words[-1]["end"] + float(self.cfg.get("tail_hold", 1.0)), 2)

    def image_for(self, shot):
        """Shot image: shot['file'] if given, else gen/NN.(jpg|png|webp) or gen/<any prefix>NN.*"""
        if shot.get("file") and self.p(shot["file"]).exists():
            return self.p(shot["file"])
        n = f"{int(shot['id']):02d}"
        g = self.p("gen")
        for ext in ("jpg", "jpeg", "png", "webp"):
            for pat in (f"{n}.{ext}", f"s{n}.{ext}", f"*{n}.{ext}"):
                hits = sorted(g.glob(pat))
                if hits:
                    return hits[0]
        return None

    def clip_for(self, shot):
        if shot.get("clip") and self.p(shot["clip"]).exists():
            return self.p(shot["clip"])
        img = self.image_for(shot)
        if img is not None and img.with_suffix(".mp4").exists():
            return img.with_suffix(".mp4")
        return None
