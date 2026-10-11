"""1080x1920 thumbnail from shot 1 (the everyday object) with a strong 2-line question + 2-line bottom tag.

metadata.json "thumbnail": {"top": "약 뚜껑 열면,", "big": "<y>왜 은박 막이?</y>",
                             "bottom1": "그 얇은 막은", "bottom2": "<y>일곱 명이 남긴 답</y>", "shot": 1}
Missing fields fall back to video_title_lines."""
import numpy as np
from PIL import Image
from .render import Renderer, tparts, W, H, GRAY


def thumb_landscape(ep, R):
    """1280x720 JPG: shot image full-bleed, dark left gradient, 2 big lines on the left (top / big), channel tag."""
    TW, TH = ep.fmt["thumb"]
    meta = ep.metadata; th = meta.get("thumbnail", {}); TL = meta.get("video_title_lines", ["", ""])
    sid = int(th.get("shot", 1)); s = next(x for x in R.shots if x["id"] == sid)
    src = R.still(s).convert("RGB"); sw, sh = src.size
    cw = min(sw, sh * TW / TH); chh = cw * TH / TW
    img = src.resize((TW, TH), Image.LANCZOS, box=((sw - cw) / 2, (sh - chh) / 2, (sw + cw) / 2, (sh + chh) / 2)).convert("RGBA")
    g = np.zeros((1, TW), np.float32); g[0, :] = np.clip(1.15 - np.linspace(0, 1.6, TW), 0, 0.85)
    img.paste(Image.new("RGBA", (TW, TH), (0, 0, 0, 255)), (0, 0), Image.fromarray((np.repeat(g, TH, 0) * 255).astype(np.uint8)))
    top = th.get("top", TL[0]); big = th.get("big", TL[1] if len(TL) > 1 else "")
    def left(im, x, cy):
        img.alpha_composite(im, (int(x), int(cy - im.height / 2)))
    left(R.textimg(tparts(top), 78, stroke=5, shadow=True, maxw=1100), 40, 250)
    if big:
        left(R.textimg(tparts(big), 118, stroke=7, shadow=True, maxw=1180), 40, 390)
    if th.get("bottom1"):
        left(R.textimg(tparts(th["bottom1"]), 54, stroke=5, shadow=True, maxw=1100), 40, 540)
    if ep.cfg.get("channel_footer"):
        left(R.textimg([(ep.cfg["channel_footer"], (220, 220, 220))], 30, "bold", stroke=3), 44, 660)
    ep.out.mkdir(exist_ok=True)
    p = ep.thumb_path; img.convert("RGB").save(p, quality=92)
    print("->", p)


def thumb(ep, allow_missing=False):
    R = Renderer(ep, allow_missing=allow_missing)
    if ep.landscape:
        return thumb_landscape(ep, R)
    meta = ep.metadata; th = meta.get("thumbnail", {}); TL = meta.get("video_title_lines", ["", ""])
    sid = int(th.get("shot", 1)); s = next(x for x in R.shots if x["id"] == sid)
    c = Image.new("RGBA", (W, H), (0, 0, 0, 255))
    src = R.still(s); sw, sh = src.size; IH = 1100; cw = sh * W / IH
    x0 = max(0, min(sw - int(cw), int(sw * 0.5 - cw / 2)))
    img = src.crop((x0, 0, x0 + int(min(cw, sw)), sh)).resize((W, IH), Image.LANCZOS).convert("RGBA")
    a = np.ones((IH, 1), np.float32); F = 260
    a[:F, 0] = np.linspace(0, 1, F) ** 1.2; a[-F:, 0] = np.linspace(1, 0, F) ** 1.2
    c.paste(img, (0, 520), Image.fromarray((np.repeat(a, W, 1) * 255).astype(np.uint8)))
    top = th.get("top", TL[0]); big = th.get("big", TL[1] if len(TL) > 1 else "")
    R.place(c, R.textimg(tparts(top), 130, stroke=5, shadow=True, maxw=1040), W / 2, 250)
    if big:
        R.place(c, R.textimg(tparts(big), 170, stroke=6, shadow=True, maxw=1040), W / 2, 430)
    if th.get("bottom1"):
        R.place(c, R.textimg(tparts(th["bottom1"]), 80, stroke=7, shadow=True, maxw=1020), W / 2, 1560)
    if th.get("bottom2"):
        R.place(c, R.textimg(tparts(th["bottom2"]), 92, stroke=7, shadow=True, maxw=1020), W / 2, 1670)
    if ep.cfg.get("channel_footer"):
        R.place(c, R.textimg([(ep.cfg["channel_footer"], GRAY)], 38, "bold"), W / 2, 1790)
    ep.out.mkdir(exist_ok=True)
    p = ep.out / "thumb.png"; c.convert("RGB").save(p)
    print("->", p)
