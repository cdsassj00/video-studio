"""Optional cross-post hook (Instagram Reels, Threads, X, LinkedIn, Facebook ... via any social scheduler).

The studio itself never posts anywhere. `python -m studio crosspost <ep>` writes out/crosspost.json:
  {video, thumbnail, caption, title, youtube_url, targets}
An agent can hand that payload to a scheduler tool it has (e.g. a Zernio / Buffer / Later connector), or you can set
config.json  "crosspost": {"enabled": true, "command": "<your script> {payload}", "targets": ["threads:<account>"]}
and run `crosspost <ep> --run` to call your own script with the payload path. Only run it after the user approved
which accounts get which video: posting is public and immediate."""
import json, shlex, subprocess, sys


def caption(ep):
    m = ep.metadata
    first = (m.get("description") or "").strip().split("\n\n")[0]
    tags = " ".join(t for t in (m.get("description") or "").split() if t.startswith("#"))[:200]
    return (m.get("crosspost_caption") or "\n\n".join(x for x in (first, tags) if x)).strip()


def crosspost(ep, run_hook=False):
    cfgc = ep.cfg.get("crosspost", {})
    up = ep.out / "upload-result.json"
    yt = json.loads(up.read_text(encoding="utf-8")).get("watch_url") if up.exists() else None
    payload = {"video": str(ep.video_path), "thumbnail": str(ep.thumb_path), "title": ep.metadata.get("title", ""),
               "caption": caption(ep), "youtube_url": yt, "targets": cfgc.get("targets", [])}
    p = ep.out / "crosspost.json"
    p.write_text(json.dumps(payload, ensure_ascii=False, indent=1), encoding="utf-8")
    print("payload ->", p)
    print(json.dumps(payload, ensure_ascii=False, indent=1))
    if not run_hook:
        print("(dry run: nothing posted. 승인 후 --run 또는 스케줄러 도구로 게시)")
        return
    if not (cfgc.get("enabled") and cfgc.get("command")):
        sys.exit("crosspost.command not configured in config.json")
    cmd = cfgc["command"].replace("{payload}", shlex.quote(str(p)))
    print("running:", cmd)
    sys.exit(subprocess.run(cmd, shell=True).returncode)
