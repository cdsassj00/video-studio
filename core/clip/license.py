"""Source + license gate. Allowed:
  us-gov    US federal government works from the producing agency's own feed: committee video on senate.gov / house.gov
            (ISVP), presidential libraries, NASA, NARA (17 U.S.C. §105 public domain)
  commons   Wikimedia Commons files marked public domain, CC0 or CC BY (checked through the Commons API)
  youtube   CC BY only when uploaded by the ORIGINAL owner's channel, proven by the Data API (status.license =
            creativeCommon) and the channel id matching source.owner_channel_id
Not allowed: a YouTube 'remix'/CC tag alone, C-SPAN files, re-upload / compilation channels, press-pool footage that
is not verified as government-produced, TV-news captures (archive.org TV), anything else until checked by a person.
`clip license <dir> --check` fetches the evidence (license.json) and writes licenses.md; `clip build` refuses a
source whose verdict is not ALLOWED."""
import datetime, json, os, re, urllib.parse, urllib.request
from pathlib import Path

GOV_HOSTS = ("senate.gov", "house.gov", "nasa.gov", "archives.gov", "reaganlibrary.gov", "nixonlibrary.gov",
             "fordlibrarymuseum.gov", "jimmycarterlibrary.gov", "georgewbushlibrary.gov", "clintonlibrary.gov",
             "obamalibrary.gov", "trumplibrary.gov", "trumanlibrary.gov", "eisenhowerlibrary.gov", "jfklibrary.org",
             "lbjlibrary.org", "fdrlibrary.org", "hoover.archives.gov", "bush41.org")
BANNED = (("c-span.org", "C-SPAN files are C-SPAN's copyright (not the government's)"),
          ("cspan", "C-SPAN files are C-SPAN's copyright (not the government's)"),
          ("archive.org/details/CSPAN", "TV-news capture (archive.org TV), no reuse license"),
          ("archive.org/details/CNN", "TV-news capture (archive.org TV), no reuse license"),
          ("archive.org/details/MSNBC", "TV-news capture (archive.org TV), no reuse license"),
          ("archive.org/details/FOXNEWS", "TV-news capture (archive.org TV), no reuse license"))
COMMONS_OK = ("pd", "cc0", "cc-zero", "public domain", "cc-by-1.0", "cc-by-2.0", "cc-by-2.5", "cc-by-3.0", "cc-by-4.0", "cc by")
UA = {"User-Agent": "video-studio clip license check (https://github.com/; contact: channel owner)"}


def _host(u):
    return urllib.parse.urlparse(u or "").netloc.lower()


def _get(url, headers=None):
    r = urllib.request.Request(url, headers={**UA, **(headers or {})})
    with urllib.request.urlopen(r, timeout=30) as f:
        return f.status, f.read().decode("utf-8", "replace")


def verdict(src, ev):
    """(status, reasons). status: ALLOWED | NOT ALLOWED | CHECK (needs evidence or a person)."""
    kind = src.get("kind"); urls = " ".join(str(src.get(k, "")) for k in ("page", "url", "file_url", "youtube"))
    for pat, why in BANNED:
        if pat.lower() in urls.lower():
            return "NOT ALLOWED", [why]
    if src.get("pool") and not src.get("pool_verified"):
        return "NOT ALLOWED", ["press-pool footage: verify it was shot by a government office (source.pool_verified + note)"]
    if kind == "us-gov":
        h = _host(src.get("page") or src.get("url"))
        if not any(h == g or h.endswith("." + g) for g in GOV_HOSTS):
            return "CHECK", [f"{h or 'no page'} is not a known producing-agency host ({', '.join(GOV_HOSTS[:5])}, presidential libraries)"]
        p = ev.get("page")
        if not p:
            return "CHECK", ["run `clip license --check` to record the official page"]
        if p.get("status") != 200:
            return "CHECK", [f"official page returned {p.get('status')}"]
        fn = ((src.get("fetch") or {}).get("isvp") or {}).get("filename")
        if fn and fn not in (p.get("isvp") or ""):
            return "CHECK", [f"the official page does not embed ISVP filename {fn}: is this the right hearing?"]
        return "ALLOWED", [f"US federal government work from the agency's own feed ({h})" + (f", ISVP {fn}" if fn else "") + ", 17 U.S.C. §105"]
    if kind == "commons":
        c = ev.get("commons")
        if not c:
            return "CHECK", ["run `clip license --check` (Commons API extmetadata)"]
        lic = (c.get("License") or c.get("LicenseShortName") or "").lower()
        if "sa" in lic.split("-") or "by-sa" in lic:
            return "CHECK", [f"Commons license {lic}: share-alike is not on the allowed list (PD / CC0 / CC BY) — ask first"]
        if any(lic.startswith(x) or lic == x for x in COMMONS_OK):
            return "ALLOWED", [f"Wikimedia Commons: {c.get('LicenseShortName')} ({lic})"]
        return "NOT ALLOWED", [f"Commons license {lic or '?'} is not PD / CC0 / CC BY"]
    if kind == "youtube":
        y = ev.get("youtube")
        if not y:
            return "CHECK", ["run `clip license --check` (YouTube Data API status.license)"]
        if y.get("license") != "creativeCommon":
            return "NOT ALLOWED", [f"status.license = {y.get('license')} (standard YouTube license)"]
        own = src.get("owner_channel_id")
        if not own:
            return "CHECK", [f"CC BY on channel {y.get('channelTitle')} ({y.get('channelId')}): set source.owner_channel_id after "
                             "confirming this channel is the original owner (not a re-upload)"]
        if own != y.get("channelId"):
            return "NOT ALLOWED", [f"uploaded by {y.get('channelId')}, not the owner {own}: re-upload"]
        return "ALLOWED", [f"CC BY by the original owner {y.get('channelTitle')} (status.license creativeCommon)",
                           "YouTube blocks downloads from the box: get the file on the user's PC (or a Commons copy) and copy it in"]
    return "CHECK", [f"source.kind {kind!r}: one of us-gov | commons | youtube, or ask the user"]


def check(c, log=print):
    """Fetch evidence (network), save license.json, write licenses.md. Returns status."""
    src = c.j["source"]; ev = {"checked_at": datetime.datetime.now().astimezone().isoformat(timespec="seconds")}
    kind = src.get("kind")
    try:
        if kind == "us-gov" and (src.get("page") or src.get("url")):
            st, html = _get(src.get("page") or src.get("url"))
            t = re.search(r"<title>([^<]*)", html)
            ev["page"] = {"url": src.get("page") or src.get("url"), "status": st, "title": (t.group(1).strip() if t else "")}
            iv = re.search(r"senate\.gov/isvp/\?[^\"'<> ]+", html)
            if iv:
                ev["page"]["isvp"] = iv.group(0).replace("&amp;", "&").replace("&#038;", "&")
        elif kind == "commons":
            f = src.get("commons_file") or src.get("page", "").rsplit("/", 1)[-1]
            f = urllib.parse.unquote(f)
            q = urllib.parse.urlencode({"action": "query", "titles": f if f.startswith("File:") else "File:" + f, "prop": "imageinfo",
                                        "iiprop": "extmetadata|url|size", "format": "json"})
            st, body = _get("https://commons.wikimedia.org/w/api.php?" + q)
            pg = next(iter(json.loads(body)["query"]["pages"].values()))
            ii = pg["imageinfo"][0]; md = ii.get("extmetadata", {})
            ev["commons"] = {k: re.sub(r"<[^>]+>", "", str((md.get(k) or {}).get("value") or "")).strip() for k in ("LicenseShortName", "License", "Copyrighted", "Artist", "Credit", "UsageTerms")}
            ev["commons"].update({"title": pg["title"], "url": ii.get("url"), "descriptionurl": ii.get("descriptionurl")})
        elif kind == "youtube":
            ev["youtube"] = youtube_status(src["youtube"], c)
    except Exception as e:                              # keep the old evidence when offline
        log(f"[license] evidence fetch failed: {e}")
        old = c.dir / "license.json"
        if old.exists():
            ev = json.loads(old.read_text(encoding="utf-8"))
    st, why = verdict(src, ev)
    ev["verdict"] = st; ev["reasons"] = why
    (c.dir / "license.json").write_text(json.dumps(ev, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    write_md(c, ev)
    log(f"[license] {st}: " + "; ".join(why))
    return st


def youtube_status(vid, c):
    """videos.list part=status,snippet: API key from env YOUTUBE_API_KEY, else the upload OAuth token (config youtube)."""
    vid = re.sub(r".*(?:v=|youtu\.be/|shorts/)", "", vid).split("&")[0]
    p = {"part": "status,snippet,contentDetails", "id": vid}
    hdr = {}
    if os.environ.get("YOUTUBE_API_KEY"):
        p["key"] = os.environ["YOUTUBE_API_KEY"]
    else:
        from core.config import load_config, expand
        from core.upload import credentials
        yc = load_config()["youtube"]
        if not expand(yc["token"]).exists():
            raise RuntimeError("no YOUTUBE_API_KEY and no upload token: set YOUTUBE_API_KEY (Data API key) or log in once")
        hdr["Authorization"] = "Bearer " + credentials(yc).token
    st, body = _get("https://www.googleapis.com/youtube/v3/videos?" + urllib.parse.urlencode(p), hdr)
    it = (json.loads(body).get("items") or [None])[0]
    if not it:
        return {"id": vid, "license": None, "error": "video not found"}
    return {"id": vid, "license": it["status"].get("license"), "channelId": it["snippet"]["channelId"],
            "channelTitle": it["snippet"]["channelTitle"], "title": it["snippet"]["title"],
            "publishedAt": it["snippet"]["publishedAt"], "duration": it["contentDetails"]["duration"]}


def gate(c):
    """Offline: the verdict from the saved evidence (license.json). Used by build."""
    p = c.dir / "license.json"
    ev = json.loads(p.read_text(encoding="utf-8")) if p.exists() else {}
    return verdict(c.j["source"], ev)


def write_md(c, ev):
    s = c.j["source"]
    L = [f"# licenses.md — {c.slug}", "", f"_Written by `python -m studio clip license` ({ev.get('checked_at', '')}). Evidence: license.json._", "",
         f"## Verdict: **{ev['verdict']}**"] + [f"- {r}" for r in ev["reasons"]] + ["", "## Source"]
    for k in ("title", "publisher", "speaker", "date", "page", "url", "youtube", "commons_file", "license"):
        if s.get(k):
            L.append(f"- {k}: {s[k]}")
    f = s.get("fetch") or {}
    if f:
        L.append(f"- fetch: {json.dumps(f, ensure_ascii=False)}")
    L += ["", "## Evidence"]
    for k in ("page", "commons", "youtube"):
        if ev.get(k):
            L.append(f"- {k}: `{json.dumps(ev[k], ensure_ascii=False)}`")
    L += ["", "## Used", f"- On-screen attribution: {c.j.get('attribution', '')}"]
    for i, g in enumerate(c.segments):
        L.append(f"- segment {i + 1}: {g['in']:.2f}–{g['out']:.2f} s of the source" + (f" (cut before it: {g['why']})" if g.get("why") else ""))
    if c.closing:
        L.append(f"- Closing comment (channel's own words, AI voice): \"{c.closing['text']}\" — labelled as the channel's interpretation in the description")
    L += ["", "## Caveats", "- Public domain / CC covers copyright only: no endorsement by the speaker, the committee or the archive is implied.",
          "- Logos / watermarks in the frame are cropped or kept as-is; they are not license conditions."]
    for n in s.get("notes", []):
        L.append(f"- {n}")
    for cand in c.j.get("candidates", []):
        L.append(f"- candidate considered: {cand}")
    (c.dir / "licenses.md").write_text("\n".join(L) + "\n", encoding="utf-8")
