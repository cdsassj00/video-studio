"""Stock footage fetcher: Pexels + Pixabay (videos first, photos as second fallback, AI image last).

Keys come ONLY from the environment: PEXELS_API_KEY, PIXABAY_API_KEY (never stored in files, never printed).
A missing key just skips that site.

Per shot (shots.json, after `shots` timed it) the fetcher tries, in order:
  for each query in [query] + alt_queries:  Pexels videos -> Pixabay videos
  for each query:                            Pexels photos -> Pixabay photos   (unless media == "video_only")
  fallback_image (+ fallback_clip)           AI still / image-to-video clip ("hybrid")
`source: "ai"` skips stock for that shot; `source: "stock"` forbids the AI fallback.
Video candidates must be landscape-ish (orientation), last >= shot length + margin, be HD (720p..1440p preferred,
never 4K when a smaller rendition exists), not be reused inside the episode (and are pushed back when another
episode already used them), and must contain one of `require` words in their title/tags/alt text when given.
Pixabay items flagged isAiGenerated are skipped.

Results: files in gen/stock/, poster frames gen/stock/*.jpg, manifest gen/stock_manifest.json (site, id, author,
page URL, license), resolved file/clip/type/src written back into shots.json, credits block in metadata.json
description, review sheet out/stock_sheet.png. Searches are cached in ~/.shorts_studio/stock_cache/ (default 7 days).
"""
import hashlib, json, math, os, re, sys, time
from pathlib import Path

CACHE_DIR = Path.home() / ".shorts_studio" / "stock_cache"
USED_LOG = Path.home() / ".shorts_studio" / "stock_used.json"
LICENSES = {
    "pexels": "Pexels License (무료, 출처 표기 선택) https://www.pexels.com/license/",
    "pixabay": "Pixabay Content License (무료, 출처 표기 선택) https://pixabay.com/service/license-summary/",
}
SITE_NAME = {"pexels": "Pexels", "pixabay": "Pixabay"}
UA = {"User-Agent": "shorts-studio/1.2 (+stock footage fetcher)"}


class StockError(SystemExit):
    pass


def _keys():
    return {"pexels": os.environ.get("PEXELS_API_KEY", "").strip(), "pixabay": os.environ.get("PIXABAY_API_KEY", "").strip()}


def _scrub(s, keys):
    s = str(s)
    for k in keys.values():
        if k:
            s = s.replace(k, "***")
    return re.sub(r"key=[^&\s]+", "key=***", s)


# ---------------------------------------------------------------- HTTP + cache
class Client:
    def __init__(self, cache_hours=168, refresh=False):
        import requests
        self.rq = requests
        self.keys = _keys()
        self.cache_hours = cache_hours
        self.refresh = refresh
        self.calls = {"pexels": 0, "pixabay": 0}
        self.remaining = {}
        CACHE_DIR.mkdir(parents=True, exist_ok=True)

    def have(self, site):
        return bool(self.keys.get(site))

    def _get(self, site, url, params):
        headers = dict(UA)
        params = dict(params)
        if site == "pexels":
            headers["Authorization"] = self.keys["pexels"]
        else:
            params["key"] = self.keys["pixabay"]
        for attempt in range(3):
            try:
                r = self.rq.get(url, params=params, headers=headers, timeout=40)
            except self.rq.RequestException as e:
                if attempt == 2:
                    raise StockError(f"[stock] {site} request failed: {_scrub(e, self.keys)}")
                time.sleep(2 + attempt * 3); continue
            self.calls[site] += 1
            rem = r.headers.get("X-RateLimit-Remaining") or r.headers.get("x-ratelimit-remaining")
            if rem is not None:
                self.remaining[site] = rem
            if r.status_code == 429:
                wait = int(r.headers.get("X-RateLimit-Reset") or 60) if site == "pixabay" else 0
                if site == "pixabay" and wait <= 65 and attempt < 2:
                    print(f"  [stock] pixabay rate limit (100 req/60 s) -> waiting {wait}s"); time.sleep(wait + 1); continue
                raise StockError(f"[stock] {site} rate limit hit (HTTP 429). Pexels: 200 req/hour by default; "
                                 "Pixabay: 100 req/60 s. Wait and rerun (cached searches are not repeated).")
            if r.status_code in (401, 403):
                raise StockError(f"[stock] {site} rejected the API key (HTTP {r.status_code}). Check the env var "
                                 f"{'PEXELS_API_KEY' if site == 'pexels' else 'PIXABAY_API_KEY'}.")
            if r.status_code >= 500 and attempt < 2:
                time.sleep(3); continue
            if r.status_code != 200:
                raise StockError(f"[stock] {site} HTTP {r.status_code}: {_scrub(r.text[:200], self.keys)}")
            return r.json()
        raise StockError(f"[stock] {site}: giving up")

    def search(self, site, kind, query, orientation="landscape", per_page=30):
        """kind = videos | photos. Returns normalized candidate dicts (cached)."""
        ck = hashlib.sha1(json.dumps([site, kind, query.lower().strip(), orientation, per_page]).encode()).hexdigest()[:20]
        cp = CACHE_DIR / f"{site}_{kind}_{ck}.json"
        if cp.exists() and not self.refresh:
            j = json.loads(cp.read_text(encoding="utf-8"))
            if time.time() - j.get("t", 0) < self.cache_hours * 3600:
                return j["items"]
        if not self.have(site):
            return []
        if site == "pexels":
            url = "https://api.pexels.com/videos/search" if kind == "videos" else "https://api.pexels.com/v1/search"
            p = {"query": query, "per_page": min(per_page, 80), "size": "medium"}
            if orientation in ("landscape", "portrait", "square"):
                p["orientation"] = orientation
            data = self._get(site, url, p)
            items = [_norm_pexels(x, kind) for x in data.get("videos" if kind == "videos" else "photos", [])]
        else:
            url = "https://pixabay.com/api/videos/" if kind == "videos" else "https://pixabay.com/api/"
            p = {"q": query[:100], "per_page": max(3, min(per_page, 200)), "safesearch": "true"}
            if kind == "photos":
                p["image_type"] = "photo"
                if orientation in ("horizontal", "landscape"):
                    p["orientation"] = "horizontal"
            data = self._get(site, url, p)
            items = [_norm_pixabay(x, kind) for x in data.get("hits", [])]
        cp.write_text(json.dumps({"t": time.time(), "query": query, "items": items}, ensure_ascii=False), encoding="utf-8")
        return items

    def download(self, url, dst):
        dst = Path(dst)
        if dst.exists() and dst.stat().st_size > 1000:
            return dst
        tmp = dst.with_suffix(dst.suffix + ".part")
        try:
            with self.rq.get(url, headers=UA, stream=True, timeout=120) as r:
                if r.status_code != 200:
                    raise StockError(f"[stock] download HTTP {r.status_code}: {_scrub(url, self.keys)}")
                with open(tmp, "wb") as f:
                    for chunk in r.iter_content(1 << 16):
                        f.write(chunk)
        except self.rq.RequestException as e:
            raise StockError(f"[stock] download failed: {_scrub(e, self.keys)}")
        tmp.replace(dst)
        return dst


def _slug_words(url):
    m = re.search(r"/(?:video|photo)/([^/]+?)-\d+/?$", url or "")
    return m.group(1).replace("-", " ") if m else ""


def _norm_pexels(x, kind):
    if kind == "videos":
        files = [{"w": f["width"], "h": f["height"], "url": f["link"], "size": f.get("size")}
                 for f in x.get("video_files", []) if f.get("file_type") == "video/mp4" and f.get("width") and f.get("link")]
        return {"site": "pexels", "kind": "video", "id": x["id"], "w": x["width"], "h": x["height"],
                "duration": float(x.get("duration") or 0), "page": x["url"], "author": " ".join(x["user"]["name"].split()),
                "author_url": x["user"]["url"], "text": _slug_words(x["url"]), "files": files, "thumb": x.get("image")}
    return {"site": "pexels", "kind": "photo", "id": x["id"], "w": x["width"], "h": x["height"], "duration": 0.0,
            "page": x["url"], "author": " ".join(x["photographer"].split()), "author_url": x["photographer_url"],
            "text": ((x.get("alt") or "") + " " + _slug_words(x["url"])).strip(),
            "files": [{"w": min(1920, x["width"]), "h": round(x["height"] * min(1920, x["width"]) / x["width"]),
                       "url": x["src"]["original"] + "?auto=compress&cs=tinysrgb&w=1920"}], "thumb": x["src"].get("medium")}


def _norm_pixabay(x, kind):
    base = {"site": "pixabay", "id": x["id"], "page": x["pageURL"], "author": x["user"],
            "author_url": f"https://pixabay.com/users/{x['user']}-{x['user_id']}/", "text": x.get("tags", ""),
            "ai": bool(x.get("isAiGenerated")), "low": bool(x.get("isLowQuality"))}
    if kind == "videos":
        files = [{"w": v["width"], "h": v["height"], "url": v["url"], "size": v.get("size")}
                 for v in x.get("videos", {}).values() if v.get("url") and v.get("width")]
        big = max(files, key=lambda f: f["w"]) if files else {"w": 0, "h": 0}
        return dict(base, kind="video", w=big["w"], h=big["h"], duration=float(x.get("duration") or 0), files=files,
                    thumb=(x.get("videos", {}).get("tiny") or {}).get("thumbnail"))
    return dict(base, kind="photo", w=x.get("imageWidth", 0), h=x.get("imageHeight", 0), duration=0.0,
                files=[{"w": x.get("webformatWidth", 0) and min(1280, x.get("imageWidth", 1280)),
                        "h": round(x.get("imageHeight", 720) * min(1280, x.get("imageWidth", 1280)) / max(1, x.get("imageWidth", 1280))),
                        "url": x["largeImageURL"]}], thumb=x.get("webformatURL"))


# ---------------------------------------------------------------- choosing
def key_of(c):
    return f"{c['site']}:{c['id']}"


def pick_file(c, target_w):
    """Smallest rendition >= target width (HD, not 4K); else the largest one <= 2560; else the smallest."""
    fs = [f for f in c["files"] if f["w"] >= f["h"] or c["kind"] == "photo"] or c["files"]
    ok = sorted([f for f in fs if target_w <= f["w"] <= 2560], key=lambda f: f["w"])
    if ok:
        return ok[0]
    small = sorted([f for f in fs if f["w"] <= 2560], key=lambda f: -f["w"])
    return small[0] if small else sorted(fs, key=lambda f: f["w"])[0]


def _orient_ok(c, orientation):
    if not c["w"] or not c["h"]:
        return False
    r = c["w"] / c["h"]
    return {"landscape": r >= 1.3, "portrait": r <= 0.8, "square": 0.8 < r < 1.25}.get(orientation, True)


def acceptable(c, need, orientation, used, skip, require, target_w):
    if key_of(c) in used or key_of(c) in skip or c.get("ai") or c.get("low"):
        return False
    if not _orient_ok(c, orientation):
        return False
    if c["kind"] == "video" and c["duration"] < need:
        return False
    if require:
        t = c["text"].lower()
        if not any(w.lower() in t for w in require):
            return False
    if not c["files"]:
        return False
    f = pick_file(c, target_w)
    return f["w"] >= min(1280, target_w) * 0.74      # at least ~950 px wide (shorts stage is 1080 px)


def _used_log():
    try:
        return json.loads(USED_LOG.read_text(encoding="utf-8"))
    except Exception:
        return {}


# ---------------------------------------------------------------- per-episode fetch
def fetch(ep, refresh=False, only=None, dry=False):
    from core.config import probe_duration, run
    data = ep.json("shots.json")
    shots = data["shots"]
    if any("start" not in s for s in shots):
        raise SystemExit("[stock] shots.json is not timed yet -> run: python -m studio shots " + str(ep.dir))
    scfg = ep.cfg.get("stock", {})
    cl = Client(cache_hours=float(scfg.get("cache_hours", 168)), refresh=refresh)
    if not cl.have("pexels") and not cl.have("pixabay"):
        print("  [stock] ! no PEXELS_API_KEY / PIXABAY_API_KEY in the environment -> only cached searches and AI fallbacks")
    target_w = 1920 if ep.landscape else 1280
    margin = float(scfg.get("margin", 0.6))
    gdir = ep.p("gen", "stock"); gdir.mkdir(parents=True, exist_ok=True)
    mpath = ep.p("gen", "stock_manifest.json")
    manifest = json.loads(mpath.read_text(encoding="utf-8")) if mpath.exists() else {"shots": {}}
    log = _used_log()
    used = set()
    redo = set(int(x) for x in only) if only else None
    # keep existing picks that are still valid (so swapping one shot does not reshuffle the others)
    for s in shots:
        m = manifest["shots"].get(str(s["id"]))
        if m and m.get("site") in ("pexels", "pixabay") and (redo is None or s["id"] not in redo) and not refresh:
            used.add(f"{m['site']}:{m['id']}")
    changed = 0
    for s in shots:
        sid = str(s["id"]); dur = s["end"] - s["start"]; need = dur + margin
        old = manifest["shots"].get(sid)
        sig = json.dumps([s.get("query"), s.get("alt_queries"), s.get("require"), s.get("source"), s.get("pick"),
                          s.get("skip"), s.get("media"), s.get("fallback_image"), s.get("fallback_clip"),
                          round(dur, 2), ep.format])
        want_redo = refresh or (redo is not None and s["id"] in redo) or not old or old.get("sig") != sig
        if old and not want_redo:
            files_ok = all(ep.p(f).exists() for f in (old.get("file"), old.get("clip")) if f)
            if files_ok:
                _apply(s, old); continue
        if redo is not None and s["id"] not in redo and old:
            _apply(s, old); continue
        if old and old.get("site") in ("pexels", "pixabay"):
            used.discard(f"{old['site']}:{old['id']}")
        res = _choose(ep, cl, s, need, target_w, used, log, dry)
        res["sig"] = sig
        if dry:
            print(f"  shot {sid:>2} ({dur:4.1f}s) -> {res.get('site')} {res.get('id', '')} {res.get('text', '')[:60]}")
            continue
        # download + poster
        if res["site"] in ("pexels", "pixabay"):
            ext = ".mp4" if res["kind"] == "video" else ".jpg"
            dst = gdir / f"{res['site']}_{res['id']}_{res['fw']}{ext}"
            print(f"  shot {sid:>2} ({dur:4.1f}s) {res['site']} {res['kind']} {res['id']} {res['fw']}x{res['fh']} "
                  f"'{res['query']}' — {res['text'][:50]}")
            cl.download(res["url"], dst)
            if res["kind"] == "video":
                cdur = probe_duration(dst)
                off = s.get("start_at")
                if off is None:
                    off = min(float(scfg.get("skip_head", 0.8)), max(0.0, (cdur - dur) * 0.25))
                off = max(0.0, min(float(off), cdur - min(dur, cdur) - 0.05))
                poster = dst.with_suffix(".jpg")
                run(["ffmpeg", "-v", "error", "-y", "-ss", f"{off + min(dur, cdur) / 2:.2f}", "-i", dst, "-frames:v", "1",
                     "-vf", "scale=1280:-2", "-q:v", "3", poster])
                res.update(clip=str(dst.relative_to(ep.dir)), file=str(poster.relative_to(ep.dir)), clip_dur=round(cdur, 2),
                           offset=round(off, 2), type="video")
            else:
                res.update(file=str(dst.relative_to(ep.dir)), clip="", type="image")
            used.add(f"{res['site']}:{res['id']}")
        else:
            print(f"  shot {sid:>2} ({dur:4.1f}s) AI fallback {res.get('file')}" + (f" + {res['clip']}" if res.get("clip") else "")
                  + (f"  ({res['why']})" if res.get("why") else ""))
        for k in ("url", "files"):
            res.pop(k, None)
        manifest["shots"][sid] = res
        _apply(s, res); changed += 1
    if dry:
        return
    ep.save_json("shots.json", data)
    manifest["updated"] = time.strftime("%Y-%m-%dT%H:%M:%S%z")
    manifest["licenses"] = LICENSES
    mpath.write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding="utf-8")
    # cross-episode usage log (to avoid repeating the same clip in the next episode)
    for m in manifest["shots"].values():
        if m.get("site") in ("pexels", "pixabay"):
            k = f"{m['site']}:{m['id']}"
            log[k] = sorted(set(log.get(k, [])) | {ep.slug})
    USED_LOG.parent.mkdir(parents=True, exist_ok=True)
    USED_LOG.write_text(json.dumps(log, ensure_ascii=False, indent=0), encoding="utf-8")
    # drop downloads that are no longer used by any shot (rejected picks)
    keep = {ep.p(m[k]).resolve() for m in manifest["shots"].values() for k in ("file", "clip") if m.get(k)}
    for f in gdir.iterdir():
        if f.is_file() and f.resolve() not in keep and not f.name.endswith(".part"):
            f.unlink()
    write_credits(ep, manifest)
    sheet(ep, manifest)
    st = summary(manifest)
    print(f"[stock] {st['stock']} stock ({st['video']} video, {st['photo']} photo), {st['ai']} AI fallback; "
          f"{changed} shot(s) (re)picked; API calls this run: pexels {cl.calls['pexels']}, pixabay {cl.calls['pixabay']}"
          + (f"; remaining: {cl.remaining}" if cl.remaining else ""))
    return manifest


def _apply(s, m):
    s["file"] = m.get("file", "")
    s["clip"] = m.get("clip", "")
    s["type"] = m.get("type", "image")
    s["src"] = m.get("site", "ai")
    if m.get("offset") is not None:
        s["clip_offset"] = m["offset"]
    else:
        s.pop("clip_offset", None)


def _choose(ep, cl, s, need, target_w, used, log, dry):
    src = s.get("source", "auto")
    orient = s.get("orientation", "landscape")
    require = s.get("require") or []
    skip = set(s.get("skip") or [])
    queries = [q for q in [s.get("query")] + list(s.get("alt_queries") or []) if q]
    media = s.get("media", "any")          # any | video_only | photo
    if src != "ai" and queries:
        forced = s.get("pick")
        kinds = (["videos"] if media != "photo" else []) + (["photos"] if media != "video_only" else [])
        for kind in kinds:
            for q in queries:
                for site in ("pexels", "pixabay"):
                    items = cl.search(site, kind, q, orient)
                    if forced:
                        items = [c for c in items if key_of(c) == forced]
                    cands = [c for c in items if (forced and key_of(c) == forced)
                             or acceptable(c, need, orient, used, skip, require, target_w)]
                    if not cands:
                        continue
                    other = lambda c: bool(set(log.get(key_of(c), [])) - {ep.slug})   # used by another episode
                    c = sorted(enumerate(cands), key=lambda ic: (other(ic[1]), ic[0]))[0][1]
                    f = pick_file(c, target_w)
                    return {"site": c["site"], "kind": c["kind"], "id": c["id"], "author": c["author"],
                            "author_url": c["author_url"], "page": c["page"], "license": LICENSES[c["site"]],
                            "query": q, "text": c["text"], "duration": c["duration"], "url": f["url"],
                            "fw": f["w"], "fh": f["h"]}
    why = "source=ai" if src == "ai" else ("no query" if not queries else "no stock match")
    fb = s.get("fallback_image")
    if src == "stock" or not fb:
        raise SystemExit(f"[stock] shot {s['id']}: {why} for {queries} and no usable fallback_image. Add alt_queries, "
                         "loosen `require`, or give a fallback_image (AI still).")
    if not ep.p(fb).exists():
        raise SystemExit(f"[stock] shot {s['id']}: fallback_image not found: {fb}")
    clip = s.get("fallback_clip") or ""
    if clip and not ep.p(clip).exists():
        clip = ""
    return {"site": "ai", "kind": "ai", "file": fb, "clip": clip, "type": "video" if clip else s.get("fallback_type", "image"),
            "why": why, "license": "AI 생성 이미지 (직접 생성)"}


def summary(manifest):
    v = p = a = 0
    for m in manifest["shots"].values():
        if m.get("site") == "ai":
            a += 1
        elif m.get("kind") == "video":
            v += 1
        else:
            p += 1
    return {"stock": v + p, "video": v, "photo": p, "ai": a}


# ---------------------------------------------------------------- credits + footer
def sites_used(manifest):
    return [SITE_NAME[s] for s in ("pexels", "pixabay") if any(m.get("site") == s for m in manifest["shots"].values())]


def credits_text(manifest):
    seen, lines = set(), []
    for sid in sorted(manifest["shots"], key=int):
        m = manifest["shots"][sid]
        if m.get("site") not in ("pexels", "pixabay"):
            continue
        k = (m["site"], m["author"], m["page"])
        if k in seen:
            continue
        seen.add(k)
        lines.append(f"- {' '.join(m['author'].split())} ({SITE_NAME[m['site']]}): {m['page']}")
    if not lines:
        return ""
    head = "영상 소스: " + "/".join(sites_used(manifest)) + " (무료 스톡, " + " · ".join(
        {"Pexels": "Pexels License", "Pixabay": "Pixabay Content License"}[s] for s in sites_used(manifest)) + ")"
    out = [head] + lines
    if summary(manifest)["ai"]:
        out.append("※ 일부 장면(과거 재현)은 AI로 생성한 이미지입니다.")
    return "\n".join(out)


def write_credits(ep, manifest):
    """Put the credits block in metadata.json description: replaces {stock_credits} or the previous block,
    otherwise inserts it before the trailing hashtag paragraph."""
    if not ep.p("metadata.json").exists():
        return
    meta = ep.json("metadata.json")
    desc = meta.get("description", "")
    new = credits_text(manifest)
    prev_p = ep.build / "stock_credits.txt"
    prev = prev_p.read_text(encoding="utf-8") if prev_p.exists() else ""
    if "{stock_credits}" in desc:
        desc = desc.replace("{stock_credits}", new)
    elif prev and prev in desc:
        desc = desc.replace(prev, new)
    elif new and new not in desc:
        paras = desc.rstrip().split("\n\n")
        if paras and paras[-1].lstrip().startswith("#"):
            paras.insert(len(paras) - 1, new)
        else:
            paras.append(new)
        desc = "\n\n".join(p for p in paras if p)
    meta["description"] = desc
    ep.save_json("metadata.json", meta)
    ep.build.mkdir(exist_ok=True)
    prev_p.write_text(new, encoding="utf-8")
    print("[stock] credits ->", "metadata.json description", f"({len(new.splitlines())} lines)")


def footer_notice(ep, manifest):
    """Footer line 2 for this style, from config notices (footage / footage_hybrid, {sites} placeholder)."""
    n = ep.cfg.get("notices", {})
    hybrid = summary(manifest)["ai"] > 0
    stock = summary(manifest)["stock"] > 0
    if not stock:
        return n.get("story", "")
    tpl = n.get("footage_hybrid" if hybrid else "footage", "")
    return tpl.replace("{sites}", "·".join(sites_used(manifest)))


# ---------------------------------------------------------------- review sheet
def sheet(ep, manifest):
    """out/stock_sheet.png: one poster per shot with id, source and the query/title, to spot irrelevant picks."""
    from PIL import Image, ImageDraw
    from core.config import resolve_fonts, load_font
    shots = ep.json("shots.json")["shots"]
    tw, th, cols = 384, 216, 4
    rows = math.ceil(len(shots) / cols)
    fonts = resolve_fonts(ep.cfg)
    f1, f2 = load_font(fonts["bold"], 20, 700), load_font(fonts["regular"], 15, 400)
    im = Image.new("RGB", (cols * tw, rows * (th + 64)), (20, 20, 20))
    d = ImageDraw.Draw(im)
    for i, s in enumerate(shots):
        x, y = (i % cols) * tw, (i // cols) * (th + 64)
        p = ep.p(s["file"]) if s.get("file") else None
        if p and p.exists():
            src = Image.open(p).convert("RGB"); sw, sh = src.size; cw = min(sw, sh * 16 / 9); ch = cw * 9 / 16
            im.paste(src.resize((tw, th), box=((sw - cw) / 2, (sh - ch) / 2, (sw + cw) / 2, (sh + ch) / 2)), (x, y))
        m = manifest["shots"].get(str(s["id"]), {})
        tag = "AI" if m.get("site") == "ai" else f"{SITE_NAME.get(m.get('site'), '?')} {m.get('kind', '')}"
        col = (255, 170, 60) if m.get("site") == "ai" else (120, 220, 140)
        d.rectangle((x, y, x + 150, y + 28), fill=(0, 0, 0))
        d.text((x + 6, y + 3), f"#{s['id']} {tag}", font=f1, fill=col)
        d.text((x + 6, y + th + 4), (s.get("overlay") or s.get("line", ""))[:24], font=f1, fill=(235, 235, 235))
        info = (m.get("query", "") + " | " + m.get("text", "")) if m.get("site") != "ai" else m.get("why", "")
        d.text((x + 6, y + th + 32), info[:46], font=f2, fill=(170, 170, 170))
    ep.out.mkdir(exist_ok=True)
    p = ep.out / "stock_sheet.png"; im.save(p)
    print("[stock] review sheet ->", p, "(irrelevant pick? add its id to the shot's `skip` list, or set `pick`, then rerun footage)")
    return p
