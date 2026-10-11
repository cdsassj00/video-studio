"""Senate committee hearing video (ISVP player, www.senate.gov/isvp/?comm=..&filename=..). The committee's own feed is a
US government work. The player page lists per committee [comm, streamNum, domain, streamID, archive folder]; the
archived hearing is served as HLS. resolve() tries the player's URLs in its own order; download() copies the stream
(no re-encode). House committees mostly publish on YouTube / house.gov players: check the page by hand."""
import re, subprocess, urllib.request

PLAYER = "https://www.senate.gov/isvp/?comm={comm}&filename={filename}&type=arch"
UA = {"User-Agent": "Mozilla/5.0 (video-studio clip)"}


def _get(u):
    with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=30) as f:
        return f.status, f.read().decode("utf-8", "replace")


def candidates(comm, filename):
    _, html = _get(PLAYER.format(comm=comm, filename=filename))
    rows = re.findall(r'\[\s*"([^"]*)"\s*,\s*"([^"]*)"\s*,\s*"([^"]*)"\s*,\s*"([^"]*)"(?:\s*,\s*"([^"]*)")?\s*\]', html)
    row = next((r for r in rows if r[0] == comm), None)
    if not row:
        raise SystemExit(f"committee code {comm!r} not in the ISVP player table ({', '.join(r[0] for r in rows)})")
    _, num, dom, sid, msl3 = row
    return [f"https://www-senate-gov-media-srs.akamaized.net/hls/live/{sid}/{comm}/{filename}/master.m3u8",
            f"https://www-senate-gov-msl3archive.akamaized.net/{msl3}/{filename}_1/master.m3u8",
            f"{dom}/i/{filename}_1@{num}/master.m3u8"]


def resolve(comm, filename):
    for u in candidates(comm, filename):
        try:
            st, body = _get(u)
            if st == 200 and "#EXTM3U" in body:
                return u
        except Exception:
            pass
    raise SystemExit("no ISVP stream answered (hearing too old/new, or the committee code is wrong)")


def download(url, out):
    r = subprocess.run(["ffmpeg", "-v", "error", "-stats", "-y", "-i", url, "-map", "0:v:0", "-map", "0:a:0", "-c", "copy",
                        "-bsf:a", "aac_adtstoasc", "-movflags", "+faststart", str(out)])
    if r.returncode:
        raise SystemExit("ffmpeg download failed")
    return out
