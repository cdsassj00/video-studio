"""Design tokens from ONE reference screenshot (anti "brief contagion": copy measured values, not adjectives).

  python -m studio tokens <screenshot.png> [-o design-tokens.json] [--k 8]

Extracts a palette (median-cut on a downscaled copy, near-duplicates merged) and guesses roles:
bg (largest area), surface (largest area clearly different from bg), text (highest-contrast neutral with >= 0.1% area),
accent (saturated colour with >= 0.2% area, weighted by area up to 1%; text/accent come from a fine 64-colour cut), muted (mid-contrast neutral), onAccent (white or ink by contrast).
radius / padding / type_scale / font are recorded by hand (measure them in px on the screenshot) — the helper
writes them as null with a note. Rules: core/rules/design-tokens.md. Used by: episode.json "tokens", K.morphCard,
pieces (paste into META or read the JSON by hand)."""
import colorsys, json, sys
from pathlib import Path


def _hex(c): return "#%02x%02x%02x" % tuple(int(v) for v in c[:3])


def _lum(c):
    def ch(v):
        v /= 255; return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
    r, g, b = c[:3]; return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)


def contrast(a, b):
    la, lb = sorted((_lum(a), _lum(b)), reverse=True); return (la + 0.05) / (lb + 0.05)


def _sat(c):
    return colorsys.rgb_to_hsv(*[v / 255 for v in c[:3]])[1] * (max(c[:3]) / 255)


def _merge(counts, pal, tot):
    cols = []
    for n, i in counts:
        c = tuple(pal[i * 3:i * 3 + 3])
        for e in cols:                                       # merge near-duplicates (max channel diff < 18)
            if max(abs(a - b) for a, b in zip(e["rgb"], c)) < 18:
                e["share"] += n / tot; break
        else:
            cols.append({"rgb": c, "share": n / tot})
    return sorted(cols, key=lambda e: -e["share"])


def extract(path, k=8):
    from PIL import Image
    im = Image.open(path).convert("RGB"); im.thumbnail((800, 800))
    q = im.quantize(colors=max(2, k * 2), method=Image.Quantize.MEDIANCUT)
    counts = sorted(q.getcolors(), reverse=True); tot = sum(c for c, _ in counts)
    cols = _merge(counts, q.getpalette(), tot)[:k]
    # small-area roles (text, accent) get averaged away by a coarse cut: pick them from a fine 64-colour cut
    f = im.quantize(colors=64, method=Image.Quantize.MEDIANCUT)
    fc = sorted(f.getcolors(), reverse=True); ftot = sum(c for c, _ in fc)
    fine = _merge(fc, f.getpalette(), ftot)
    bg = cols[0]["rgb"]
    surface = next((e["rgb"] for e in cols[1:] if contrast(e["rgb"], bg) > 1.08 and e["share"] > 0.03), bg)
    texts = [e["rgb"] for e in fine if e["share"] >= 0.001 and _sat(e["rgb"]) < 0.3]
    text = max(texts or [e["rgb"] for e in cols], key=lambda c: contrast(c, surface))
    sats = [e for e in fine if e["share"] >= 0.002 and _sat(e["rgb"]) > 0.3 and contrast(e["rgb"], bg) > 2]
    accent = max(sats, key=lambda e: _sat(e["rgb"]) * min(1, e["share"] / 0.01))["rgb"] if sats else text
    neutrals = [e["rgb"] for e in fine if e["share"] >= 0.003 and _sat(e["rgb"]) < 0.2
                and 1.8 < contrast(e["rgb"], surface) < 4.5]
    muted = neutrals[0] if neutrals else text
    on_accent = (255, 255, 255) if contrast((255, 255, 255), accent) >= contrast((15, 24, 39), accent) else (15, 24, 39)
    return {
        "source": str(path),
        "palette": [{"hex": _hex(e["rgb"]), "share": round(e["share"], 3)} for e in cols],
        "roles": {"bg": _hex(bg), "surface": _hex(surface), "text": _hex(text), "muted": _hex(muted),
                  "accent": _hex(accent), "onAccent": _hex(on_accent)},
        "contrast": {"text_on_surface": round(contrast(text, surface), 2), "onAccent_on_accent": round(contrast(on_accent, accent), 2)},
        "radius": None, "padding": None, "type_scale": None, "font": None,
        "notes": "Measure radius / padding / type_scale (px at the screenshot's size) and font by hand; "
                 "fix any role the guess got wrong. Keep text_on_surface >= 4.5.",
    }


def main(img, out=None, k=8):
    t = extract(img, k)
    js = json.dumps(t, ensure_ascii=False, indent=1)
    if out:
        Path(out).write_text(js + "\n", encoding="utf-8"); print("->", out)
    print(js)
    return t
