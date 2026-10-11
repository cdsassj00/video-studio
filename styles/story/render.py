"""Story renderer (PIL), format-aware. Pipes RGB frames into ffmpeg (H.264 Main).

shorts    1080x1920: fixed 2-line question title, 16:9 band with Ken Burns / image-to-video clips over a blurred
          fill, word-highlighted subtitles, per-shot overlay caption, footer.
landscape 1920x1080: the image/clip fills the frame (Ken Burns), bottom word-highlighted subtitles over a soft shade,
          chapter tag top-left (chapters.json), channel bug top-right + notice bottom-right, title card over the hook,
          per-shot overlay caption top-center."""
import json, math, re, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from core.config import resolve_fonts, load_font, probe_duration

W, H = 1080, 1920
YEL = (255, 214, 40); WHITE = (255, 255, 255); GRAY = (150, 150, 150)
WX, WY, WW, WH = 0, 560, 1080, 608          # 16:9 band
MOVES = {"right": (1, 0, 1), "left": (-1, 0, 1), "up": (0, -1, 1), "down": (0, 1, 1), "in": (0, 0, 1), "out": (0, 0, 0)}
CYCLE = ["right", "in", "left", "down", "in", "right", "up", "in", "out"]


def ease(p):
    return 0.5 - 0.5 * math.cos(math.pi * p)


def tparts(line, col=WHITE):
    """'약 뚜껑 <y>왜 은박</y>막이' -> [(text,color,glue_to_next)]; <y>..</y> may span several words."""
    out = []
    for seg in [x for x in re.split(r"(<y>.*?</y>)", line) if x]:
        c = YEL if seg.startswith("<y>") else col
        txt = re.sub(r"</?y>", "", seg)
        toks = txt.split(" ")
        for j, tk in enumerate(toks):
            if tk:
                out.append([tk, c, False])
            elif out and j == 0:
                out[-1][2] = False
        # glue to the next segment when there is no space at the boundary
        if out and not txt.endswith(" "):
            out[-1][2] = True
    if out:
        out[-1][2] = False
    return [tuple(x) for x in out]


class ClipReader:
    """Streams an image-to-video clip frame by frame through ffmpeg (no whole-clip RAM cache: landscape shots can be
    long). get(i) must mostly be called with increasing i; going back restarts the stream. Past the end -> last frame."""

    def __init__(self, path, vf, w, h):
        self.path, self.vf, self.w, self.h = path, vf, w, h
        self.proc = None; self.idx = -1; self.last = None

    def _start(self):
        self.close()
        self.proc = subprocess.Popen(["ffmpeg", "-v", "error", "-i", str(self.path), "-an", "-vf", self.vf, "-f", "rawvideo",
                                      "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE,
                                     stderr=subprocess.DEVNULL)   # closing early = harmless 'broken pipe' noise
        self.idx = -1

    def get(self, i):
        if self.proc is None or i < self.idx:
            self._start()
        n = self.w * self.h * 3
        while self.idx < i:
            buf = self.proc.stdout.read(n) if self.proc else b""
            if len(buf) < n:
                break
            self.last = Image.frombuffer("RGB", (self.w, self.h), buf); self.idx += 1
        if self.last is None:
            raise SystemExit(f"could not decode {self.path}")
        return self.last

    def close(self):
        if self.proc:
            try:
                self.proc.stdout.close(); self.proc.kill(); self.proc.wait()
            except Exception:
                pass
            self.proc = None


class Renderer:
    def __init__(self, ep, allow_missing=False):
        self.ep = ep; self.allow_missing = allow_missing
        self.land = ep.landscape
        self.W, self.H = ep.size
        self.fps = int(ep.cfg.get("fps", 30))
        self.fonts = resolve_fonts(ep.cfg)
        self.fcache = {}; self.cache = {}; self.srcs = {}; self.fills = {}; self.clipframes = {}
        data = ep.json("shots.json"); meta = ep.metadata
        self.SH = data["shots"]
        words = ep.json("words.json"); PH = ep.json("subtitles.json")
        self.TOTAL = ep.total()
        self.shots = [dict(s) for s in self.SH]
        self.shots[-1]["end"] = self.TOTAL
        for i, s in enumerate(self.shots):
            s.setdefault("move", ""); s["_k"] = i
        # subtitle chunks with word start times
        wi = 0; self.subs = []
        for p in PH:
            ws = []
            for tk in p["text"].split():
                if words[wi]["word"] != tk:
                    sys.exit(f"subtitles.json does not match words.json at {tk!r} (re-run `tts --words-only`)")
                ws.append((tk, words[wi]["start"], wi)); wi += 1
            self.subs.append({"ws": ws, "s": ws[0][1] - 0.05, "e": p["end"]})
        for k, s in enumerate(self.subs):
            nx = self.subs[k + 1]["s"] if k + 1 < len(self.subs) else self.TOTAL
            s["e"] = min(nx, s["e"] + 0.6) if nx - s["e"] < 0.6 else s["e"] + 0.35
        keys = meta.get("subtitle_keywords") or data.get("subtitle_keywords") or []
        self.keyidx = {i for i, w in enumerate(words) if any(k in w["word"] for k in keys)}
        self.flash = [s["start"] for s in self.shots if s.get("flash")]
        # static layer
        TL = meta.get("video_title_lines") or [meta.get("title", "").split("#")[0].strip(), ""]
        self.TL = TL
        cfg = ep.cfg
        self.chapters = ep.chapters() if self.land else []
        if self.land:
            self._init_landscape(cfg)
        else:
            self._init_shorts(cfg, TL)
        self.clips = {}
        for s in self.shots:
            if s.get("type") == "video":
                c = ep.clip_for(s)
                if c is not None:
                    self.clips[s["id"]] = (c, min(probe_duration(c) - 0.1, max(1.0, (s["end"] - s["start"]) * 1.3)))
        missing = [s["id"] for s in self.shots if ep.image_for(s) is None]
        if missing and not allow_missing:
            sys.exit(f"missing images for shots {missing} (see gen/PROMPTS.md). Use --allow-missing for a gray-placeholder preview.")

    def _init_landscape(self, cfg):
        LW, LH = self.W, self.H
        self.TXT = Image.new("RGBA", (LW, LH), (0, 0, 0, 0))
        a = np.zeros((LH, 1), np.float32)
        y0 = int(LH * 0.70); a[y0:, 0] = np.linspace(0, 0.55, LH - y0) ** 1.2          # bottom shade for subtitles
        a[:150, 0] = np.maximum(a[:150, 0], np.linspace(0.35, 0, 150))                  # top shade for chapter/bug
        sh = Image.fromarray((np.repeat(a, LW, 1) * 255).astype(np.uint8))
        self.TXT.paste(Image.new("RGBA", (LW, LH), (0, 0, 0, 255)), (0, 0), sh)
        if cfg.get("channel_footer"):
            im = self.textimg([(cfg["channel_footer"], (215, 215, 215))], 28, "bold", stroke=2)
            self.TXT.alpha_composite(im, (int(1864 - im.width + 16), int(62 - im.height / 2)))
        if cfg.get("ai_notice"):
            im = self.textimg([(cfg["ai_notice"], (160, 160, 160))], 20, "regular")
            self.TXT.alpha_composite(im, (int(1864 - im.width + 14), int(1050 - im.height / 2)))
        self.CW, self.CH = 2016, 1134                     # clip decode size (5% margin for a slow push-in)

    def _init_shorts(self, cfg, TL):
        self.TXT = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        self.place(self.TXT, self.textimg(tparts(TL[0]), 100, stroke=4, maxw=1020), W / 2, 328)
        if len(TL) > 1 and TL[1]:
            self.place(self.TXT, self.textimg(tparts(TL[1]), 118, stroke=4, maxw=1020), W / 2, 460)
        if cfg.get("channel_footer"):
            self.place(self.TXT, self.textimg([(cfg["channel_footer"], GRAY)], 36, "bold"), W / 2, 1532)
        if cfg.get("ai_notice"):
            self.place(self.TXT, self.textimg([(cfg["ai_notice"], (110, 110, 110))], 27, "regular"), W / 2, 1582)
        m = np.ones((WH, WW), np.float32); F = 36
        r = np.linspace(0, 1, F)[:, None]; m[:F] *= r; m[-F:] *= r[::-1]
        self.BANDMASK = Image.fromarray((m * 255).astype(np.uint8))
        self.CW, self.CH = 1188, 668

    # -- text
    def font(self, role, size):
        k = (role, size)
        if k not in self.fcache:
            self.fcache[k] = load_font(self.fonts[role], size, weight=700 if role == "bold" else 400)
        return self.fcache[k]

    def textimg(self, parts, size, role="display", stroke=0, maxw=1000, shadow=False, alphas=None):
        parts = [p if len(p) == 3 else (p[0], p[1], False) for p in parts]
        key = (tuple(parts), size, role, stroke, maxw, shadow, tuple(alphas) if alphas else None)
        if key in self.cache:
            return self.cache[key]
        while True:
            f = self.font(role, size); sp = f.getlength(" ")
            tw = sum(f.getlength(t) for t, _, _ in parts) + sum(sp for _, _, g in parts[:-1] if not g)
            if tw + 2 * stroke <= maxw or size < 30:
                break
            size -= 4
        asc, desc = f.getmetrics(); pad = stroke + 14
        im = Image.new("RGBA", (int(tw) + 2 * pad, asc + desc + 2 * pad), (0, 0, 0, 0)); x = pad
        for j, (t, c, g) in enumerate(parts):
            a = 1 if alphas is None else alphas[j]
            if a > 0:
                l = Image.new("RGBA", im.size, (0, 0, 0, 0))
                ImageDraw.Draw(l).text((x, pad), t, font=f, fill=c, stroke_width=stroke, stroke_fill=(0, 0, 0))
                if a < 1:
                    l.putalpha(l.getchannel("A").point(lambda v: int(v * a)))
                im.alpha_composite(l)
            x += f.getlength(t) + (0 if g else sp)
        if shadow:
            sh = Image.new("RGBA", im.size, (0, 0, 0, 0)); sh.putalpha(im.getchannel("A").point(lambda v: int(v * .75)))
            sh = sh.filter(ImageFilter.GaussianBlur(9)); o = Image.new("RGBA", im.size); o.alpha_composite(sh, (0, 5)); o.alpha_composite(im); im = o
        self.cache[key] = im
        return im

    @staticmethod
    def place(c, im, cx, cy, alpha=1.0):
        if alpha < 1:
            im = im.copy(); im.putalpha(im.getchannel("A").point(lambda v: int(v * alpha)))
        c.alpha_composite(im, (int(cx - im.width / 2), int(cy - im.height / 2)))

    # -- media
    def still(self, s):
        i = s["id"]
        if i not in self.srcs:
            p = self.ep.image_for(s)
            if p is not None:
                self.srcs[i] = Image.open(p).convert("RGB")
            else:
                a = np.linspace(40, 110, 1344)[None, :, None] * np.ones((768, 1, 3)); im = Image.fromarray(a.astype(np.uint8))
                ImageDraw.Draw(im).text((520, 330), f"SHOT {i}", font=self.font("display", 90), fill=(200, 200, 200))
                self.srcs[i] = im
        return self.srcs[i]

    def fill(self, s):
        i = s["id"]
        if i not in self.fills:
            st = self.still(s); sw, sh = st.size; cw = sh * W / H
            f = st.crop((int(sw / 2 - cw / 2), 0, int(sw / 2 + cw / 2), sh)).resize((W // 4, H // 4)).filter(ImageFilter.GaussianBlur(10)).resize((W, H), Image.BILINEAR)
            a = np.asarray(f).astype(np.float32)
            g = np.full((H, 1), 0.30, np.float32); g[:WY] = 0.16; g[WY + WH:] = 0.16
            self.fills[i] = Image.fromarray((a * g[:, :, None]).clip(0, 255).astype(np.uint8)).convert("RGBA")
        return self.fills[i]

    def load_clip(self, s):
        sid = s["id"]
        if sid in self.clipframes:
            return self.clipframes[sid]
        for r in self.clipframes.values():
            r.close()
        path, span = self.clips[sid]; dur = s["end"] - s["start"]; sp = span / dur; CW, CH = self.CW, self.CH
        vf = (f"trim=start=0:duration={span},setpts=(PTS-STARTPTS)/{sp:.5f},fps={self.fps},"
              f"scale={CW}:{CH}:force_original_aspect_ratio=increase:flags=lanczos,crop={CW}:{CH},unsharp=5:5:0.5:5:5:0.0")
        self.clipframes = {sid: ClipReader(path, vf, CW, CH)}
        return self.clipframes[sid]

    def media(self, s, t):
        lt = t - s["start"]; p = min(1, lt / (s["end"] - s["start"]))
        OW, OH = (self.W, self.H) if self.land else (WW, WH)
        if s["id"] in self.clips:
            src = self.load_clip(s).get(int(lt * self.fps + 1e-6)); sw, sh = src.size
            e = ease(p); z = 1.0 + 0.05 * e; ox = 0.0; oy = 0
            m = 1.05 if self.land else 1.10
            cw, ch = sw / m / z, sh / m / z
        else:
            src = self.still(s); sw, sh = src.size
            if s.get("type") == "video":   # no clip: stronger eased push-in (gentler on long landscape shots)
                e = ease(p); z = 1.0 + (0.15 if self.land else 0.25) * e; ox = 0.0; oy = 0.02 * (e - 0.5)
                if s.get("shake"):
                    ox += 0.004 * math.sin(t * 37); oy += 0.004 * math.cos(t * 31)
            else:
                dx, dy, zin = MOVES.get(s.get("move") or CYCLE[s["_k"] % len(CYCLE)], (0, 0, 1))
                z = 1.04 + 0.10 * (p if zin else 1 - p); ox = dx * 0.03 * (p - 0.5); oy = dy * 0.025 * (p - 0.5)
            cw, ch = sw / z, sh / z
            ch = min(ch, cw * OH / OW); cw = ch * OW / OH
        cx = sw / 2 + ox * sw; cy = sh / 2 + oy * sh
        cx = min(max(cx, cw / 2), sw - cw / 2); cy = min(max(cy, ch / 2), sh - ch / 2)
        return src.resize((OW, OH), Image.BICUBIC, box=(cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2)).convert("RGBA")

    def chapter_tag(self, k):
        """Rounded pill '02  제목' (cached per chapter)."""
        key = ("chap", k)
        if key not in self.cache:
            c = self.chapters[k]
            num = self.textimg([(f"{k + 1:02d}", YEL)], 30, "bold")
            tit = self.textimg([(c["title"], WHITE)], 32, "bold", maxw=1200)
            w = 14 + num.width + 4 + tit.width + 14; h = 58
            im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
            ImageDraw.Draw(im).rounded_rectangle((0, 0, w - 1, h - 1), 12, fill=(0, 0, 0, 140))
            im.alpha_composite(num, (14, (h - num.height) // 2)); im.alpha_composite(tit, (14 + num.width + 4, (h - tit.height) // 2))
            self.cache[key] = im
        return self.cache[key]

    def frame_landscape(self, t):
        s = [x for x in self.shots if x["start"] <= t + 1e-9][-1]
        c = self.media(s, t)
        for ft in self.flash:
            if ft <= t < ft + 0.25:
                a = 1 - (t - ft) / 0.25; c = Image.blend(c, Image.new("RGBA", c.size, (255, 255, 255, 255)), 0.55 * a)
        c.alpha_composite(self.TXT)
        # title card over the hook
        dur = float(self.ep.econf.get("title_card_dur", 3.6))
        if self.ep.econf.get("title_card", True) and t < dur + 0.5:
            a = min(1, max(0, (t - 0.15) / 0.45)) * (1 - min(1, max(0, (t - dur) / 0.5)))
            if a > 0:
                band = Image.new("RGBA", c.size, (0, 0, 0, 0)); g = np.zeros((self.H, 1), np.float32)
                y0, y1 = 220, 680; g[y0:y1, 0] = np.sin(np.linspace(0, np.pi, y1 - y0)) * 0.5
                band.paste(Image.new("RGBA", c.size, (0, 0, 0, 255)), (0, 0), Image.fromarray((np.repeat(g, self.W, 1) * 255 * a).astype(np.uint8)))
                c.alpha_composite(band)
                self.place(c, self.textimg(tparts(self.TL[0]), 96, stroke=5, maxw=1700, shadow=True), self.W / 2, 380, a)
                if len(self.TL) > 1 and self.TL[1]:
                    self.place(c, self.textimg(tparts(self.TL[1]), 120, stroke=6, maxw=1700, shadow=True), self.W / 2, 520, a)
        # chapter tag top-left (slides in on change)
        k = max([i for i, ch in enumerate(self.chapters) if ch["start"] <= t + 1e-9], default=-1)
        if k >= 0:
            pa = min(1, (t - self.chapters[k]["start"]) / 0.45); e = 1 - (1 - pa) ** 3
            tag = self.chapter_tag(k)
            if e < 1:
                tag = tag.copy(); tag.putalpha(tag.getchannel("A").point(lambda v: int(v * e)))
            c.alpha_composite(tag, (int(56 - 40 * (1 - e)), int(62 - tag.height / 2)))
        if s.get("overlay"):
            self.place(c, self.textimg([(s["overlay"], (235, 235, 235))], 36, "bold", stroke=3, maxw=1100), self.W / 2, 62)
        for sb in self.subs:
            if sb["s"] <= t < sb["e"]:
                parts = [(w, YEL if i in self.keyidx else WHITE) for w, _, i in sb["ws"]]
                al = [round(0.5 + 0.5 * min(1, max(0, (t - ts + 0.05) / 0.08)), 1) for _, ts, _ in sb["ws"]]
                self.place(c, self.textimg(parts, 64, "display", stroke=7, maxw=1640, shadow=True, alphas=al), self.W / 2, 968)
        br = 1.0
        if t < 0.3:
            br = 0.35 + 0.65 * t / 0.3
        if t > self.TOTAL - 0.9:
            br = max(0, (self.TOTAL - t) / 0.9)
        if br < 1:
            c = Image.blend(Image.new("RGBA", c.size, (0, 0, 0, 255)), c, br)
        return c.convert("RGB")

    def frame(self, t):
        if self.land:
            return self.frame_landscape(t)
        s = [x for x in self.shots if x["start"] <= t + 1e-9][-1]
        c = self.fill(s).copy()
        band = self.media(s, t)
        for ft in self.flash:
            if ft <= t < ft + 0.25:
                a = 1 - (t - ft) / 0.25; band = Image.blend(band, Image.new("RGBA", band.size, (255, 255, 255, 255)), 0.55 * a)
        c.paste(band, (WX, WY), self.BANDMASK)
        c.alpha_composite(self.TXT)
        if s.get("overlay"):
            self.place(c, self.textimg([(s["overlay"], (225, 225, 225))], 40, "bold", maxw=1000), W / 2, WY + WH + 56)
        for sb in self.subs:
            if sb["s"] <= t < sb["e"]:
                parts = [(w, YEL if i in self.keyidx else WHITE) for w, _, i in sb["ws"]]
                al = [round(0.5 + 0.5 * min(1, max(0, (t - ts + 0.05) / 0.08)), 1) for _, ts, _ in sb["ws"]]
                self.place(c, self.textimg(parts, 84, "display", stroke=9, maxw=1010, shadow=True, alphas=al), W / 2, WY + WH - 82)
        br = 1.0
        if t < 0.3:
            br = 0.35 + 0.65 * t / 0.3
        if t > self.TOTAL - 0.9:
            br = max(0, (self.TOTAL - t) / 0.9)
        if br < 1:
            c = Image.blend(Image.new("RGBA", c.size, (0, 0, 0, 255)), c, br)
        return c.convert("RGB")

    def render(self):
        self.ep.ensure_dirs()
        N = int(round(self.TOTAL * self.fps)); out = self.ep.build / "video_only.mp4"
        p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{self.W}x{self.H}", "-r", str(self.fps),
                              "-i", "-", "-c:v", "libx264", "-profile:v", "main", "-pix_fmt", "yuv420p", "-preset", "medium",
                              "-crf", "18", str(out)], stdin=subprocess.PIPE)
        for n in range(N):
            p.stdin.write(self.frame(n / self.fps).tobytes())
            if n % (self.fps * 5) == 0:
                print(f"  render {n / self.fps:5.1f}/{self.TOTAL}s", flush=True)
        p.stdin.close(); p.wait()
        if p.returncode != 0:
            sys.exit(f"ffmpeg failed ({p.returncode}) while encoding {out}")
        from core.qa import assert_frames
        assert_frames(out, N)
        if p.returncode:
            sys.exit("ffmpeg encode failed")
        (self.ep.build / "timeline.json").write_text(json.dumps({"total": self.TOTAL, "cuts": [s["start"] for s in self.shots[1:]]}))
        print(f"build/video_only.mp4  {N} frames  {self.TOTAL}s")

    def preview(self, times):
        d = self.ep.out / "preview"; d.mkdir(parents=True, exist_ok=True)
        for tt in times:
            self.frame(float(tt)).save(d / f"preview_{tt}.png")
        print("preview frames ->", d)
