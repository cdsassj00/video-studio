"""Upload out/<slug>.mp4 to YouTube (PRIVATE by default) with metadata.json + thumbnail.

First run opens a browser for Google login (local OAuth flow) and saves the token; later runs reuse/refresh it.
Aborts if the logged-in channel is not youtube.channel_id (config.json or env SHORTS_CHANNEL_ID)."""
import datetime, json, os, subprocess, sys, time
from .config import expand

SCOPES = ["https://www.googleapis.com/auth/youtube.upload", "https://www.googleapis.com/auth/youtube"]


def credentials(yc, login=False):
    from google.oauth2.credentials import Credentials
    from google.auth.transport.requests import Request
    tok, sec = expand(yc["token"]), expand(yc["client_secret"])
    c = None
    if tok.exists() and not login:
        data = json.loads(tok.read_text(encoding="utf-8"))
        if "client_id" not in data and sec.exists():
            cs = json.loads(sec.read_text(encoding="utf-8")); cs = cs.get("installed") or cs.get("web")
            data["client_id"], data["client_secret"] = cs["client_id"], cs["client_secret"]
        c = Credentials.from_authorized_user_info(data)
        if not c.valid:
            try:
                c.refresh(Request())
            except Exception as e:
                print("token refresh failed:", e, "-> new login"); c = None
    if c is None:
        if not sec.exists():
            sys.exit(f"OAuth client secret not found: {sec}\n(Google Cloud Console > APIs & Services > Credentials > "
                     "OAuth client ID > Desktop app > JSON 다운로드, config.json youtube.client_secret 에 경로 지정)")
        from google_auth_oauthlib.flow import InstalledAppFlow
        flow = InstalledAppFlow.from_client_secrets_file(str(sec), SCOPES)
        c = flow.run_local_server(port=0, prompt="consent", access_type="offline")
    tok.parent.mkdir(parents=True, exist_ok=True)
    tok.write_text(c.to_json(), encoding="utf-8")
    try:
        os.chmod(tok, 0o600)
    except OSError:
        pass
    return c


def _thumb_under_2mb(path):
    if os.path.getsize(path) <= 2 * 1024 * 1024:
        return str(path)
    out = os.path.splitext(str(path))[0] + "_upload.jpg"
    for q in (3, 5, 8, 12):
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(path), "-q:v", str(q), out], check=True)
        if os.path.getsize(out) <= 2 * 1024 * 1024:
            return out
    raise RuntimeError("thumbnail could not be made < 2MB")


def login(ep):
    from googleapiclient.discovery import build
    yt = build("youtube", "v3", credentials=credentials(ep.cfg["youtube"], login=True), cache_discovery=False)
    ch = yt.channels().list(part="id,snippet", mine=True).execute()
    for it in ch.get("items", []):
        print("logged in as channel:", it["snippet"]["title"], it["id"])
    print("token saved ->", expand(ep.cfg["youtube"]["token"]))


def upload(ep, privacy=None, video=None, thumb=None):
    from googleapiclient.discovery import build
    from googleapiclient.http import MediaFileUpload
    from googleapiclient.errors import HttpError
    yc = ep.cfg["youtube"]; meta = ep.metadata
    video = video or ep.video_path
    thumb = thumb or ep.thumb_path
    if not os.path.exists(video):
        sys.exit(f"video not found: {video} (run build first)")
    yt = build("youtube", "v3", credentials=credentials(yc), cache_discovery=False)
    ch = yt.channels().list(part="id,snippet", mine=True).execute()
    ids = [i["id"] for i in ch.get("items", [])]
    want = yc.get("channel_id")
    if want and ids != [want]:
        sys.exit(f"ABORT: logged-in channel {ids} != configured {want}")
    if not want:
        print("! youtube.channel_id not set - skipping channel check")
    print("channel:", ch["items"][0]["snippet"]["title"] if ids else "?")
    privacy = privacy or yc.get("privacy", "private")
    if ep.landscape and "#shorts" in meta.get("title", "").lower():
        print("! landscape video title contains #Shorts - remove it from metadata.json title")
    if ep.landscape and ep.chapters():
        from .chapters import describe
        describe(ep); meta = ep.metadata          # make sure the description carries the chapter list
    snippet = {"title": meta["title"][:100], "description": meta.get("description", "")[:5000],
               "tags": meta.get("tags", []), "categoryId": str(meta.get("categoryId", "27"))}
    for k in ("defaultLanguage", "defaultAudioLanguage"):
        if meta.get(k):
            snippet[k] = meta[k]
    status = {"privacyStatus": privacy, "selfDeclaredMadeForKids": False}
    if "containsSyntheticMedia" in meta:
        status["containsSyntheticMedia"] = bool(meta["containsSyntheticMedia"])
    req = yt.videos().insert(part="snippet,status", body={"snippet": snippet, "status": status},
                             media_body=MediaFileUpload(str(video), mimetype="video/mp4", chunksize=8 * 1024 * 1024, resumable=True))
    resp, tries = None, 0
    while resp is None:
        try:
            st, resp = req.next_chunk()
            if st:
                print(f"uploaded {int(st.progress() * 100)}%")
        except HttpError as e:
            if e.resp.status in (500, 502, 503, 504) and tries < 5:
                tries += 1; time.sleep(2 ** tries); continue
            raise
    vid = resp["id"]
    print("video id:", vid, "privacy:", resp["status"]["privacyStatus"])
    tr = None
    if thumb and os.path.exists(thumb):
        try:
            tp = _thumb_under_2mb(thumb)
            mt = "image/jpeg" if tp.lower().endswith((".jpg", ".jpeg")) else "image/png"
            yt.thumbnails().set(videoId=vid, media_body=MediaFileUpload(tp, mimetype=mt)).execute(); tr = {"ok": True}
        except Exception as e:
            tr = {"ok": False, "error": str(e)}
        print("thumbnail:", "OK" if tr["ok"] else "FAILED - " + tr["error"] + " (채널 전화 인증이 필요할 수 있음)")
    res = {"uploaded_at": datetime.datetime.now().astimezone().isoformat(timespec="seconds"), "video_id": vid,
           "privacy": privacy, "studio_url": f"https://studio.youtube.com/video/{vid}/edit",
           "watch_url": f"https://youtu.be/{vid}" if ep.landscape else f"https://youtube.com/shorts/{vid}", "thumbnail": tr}
    (ep.out / "upload-result.json").write_text(json.dumps(res, ensure_ascii=False, indent=2), encoding="utf-8")
    print(res["studio_url"]); print(res["watch_url"])
