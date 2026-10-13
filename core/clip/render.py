"""clip.json -> out/<slug>.mp4 in one ffmpeg graph (the layout proven on 2026-10-11, Reagan v2 / Clark v2).

Frame (1080x1920): title 2 lines (line 2 yellow) at the top, context line (date · event · speaker), a 4:5 stage
1080x1350 at y 330-1680 filled by a fixed crop of the source (lanczos, CAS 0.45, slow push 1.00 -> 1.03 per
segment), Korean phrase subtitle (80 px, key lines yellow) + small English line over the lower stage, attribution at
the bottom. A cut = the next segment's crop is tighter (zoom jump). Closing: last frame frozen (tpad clone), dimmed by a
translucent card, '채널 코멘트' tag + 2 lines, the spoken comment (Bin) mixed in at voice_at; the original audio has
already faded out at the segment end.
Audio: highpass 70 -> compressor 3:1 -> limiter (-6 dB) -> (+ closing voice) -> two-pass loudnorm -14 LUFS / TP -1.5
-> limiter 0.79 (-2 dBFS) so AAC stays under TP -1.5."""
import json, subprocess
from pathlib import Path

Y = "&H0000D7FF&"   # ASS BGR yellow ~ #FFD700


def ts(t):
    t = max(0, t); h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f"{h}:{m:02d}:{s:05.2f}"


def ass(c):
    T, TM = c.total, c.body
    t1, t2 = c.title["size"]
    st = f"""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: T1,Black Han Sans,{t1},&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,0,0,0,0,100,100,0,0,1,6,3,8,40,40,42,1
Style: T2,Black Han Sans,{t2},&H0000D7FF,&H00FFFFFF,&H00000000,&H64000000,0,0,0,0,100,100,0,0,1,7,3,8,40,40,128,1
Style: Ctx,Pretendard,32,&H00E6E6E6,&H00FFFFFF,&H00000000,&H64000000,1,0,0,0,100,100,0,0,1,3,0,8,40,40,256,1
Style: KO,Pretendard,80,&H00FFFFFF,&H00FFFFFF,&H00000000,&H96000000,1,0,0,0,100,100,0,0,1,7,2,2,50,50,318,1
Style: EN,Pretendard,36,&H00D0D0D0,&H00FFFFFF,&H00000000,&H96000000,0,0,0,0,100,100,0,0,1,3,0,2,60,60,262,1
Style: Laugh,Pretendard,50,&H00FFFFFF,&H00FFFFFF,&H00000000,&HB4000000,1,0,0,0,100,100,0,0,3,14,0,2,50,50,330,1
Style: Attr,Pretendard,32,&H00DCDCDC,&H00FFFFFF,&H00000000,&H64000000,0,0,0,0,100,100,0,0,1,2,0,2,40,40,150,1
"""
    if c.closing or c.layout["stage_y"] == 0:
        st += """Style: Card,Pretendard,10,&H00000000,&H00000000,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1
Style: CardTag,Pretendard,40,&H00101010,&H00FFFFFF,&H0000D7FF,&H0000D7FF,1,0,0,0,100,100,2,0,3,10,0,8,40,40,820,1
Style: CardL1,Black Han Sans,78,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,0,0,0,0,100,100,0,0,1,6,3,8,40,40,920,1
Style: CardL2,Black Han Sans,92,&H0000D7FF,&H00FFFFFF,&H00000000,&H64000000,0,0,0,0,100,100,0,0,1,7,3,8,40,40,1030,1
"""
    l1, l2 = c.title["lines"]
    st += f"""
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 0,{ts(0)},{ts(T)},T1,,0,0,0,,{l1}
Dialogue: 0,{ts(0)},{ts(T)},T2,,0,0,0,,{l2}
Dialogue: 0,{ts(0)},{ts(T)},Ctx,,0,0,0,,{c.j['context']}
Dialogue: 0,{ts(0)},{ts(T)},Attr,,0,0,0,,{c.j['attribution']}
"""
    if c.layout["stage_y"] == 0:                    # full-frame stage: soft dark bands keep title/attribution readable
        st += f"Dialogue: 0,{ts(0)},{ts(T)},Card,,0,0,0,,{{\\p1\\c&H000000&\\1a&H78&\\blur12\\pos(0,0)}}m 0 0 l 1080 0 l 1080 310 l 0 310{{\\p0}}\n"
        st += f"Dialogue: 0,{ts(0)},{ts(T)},Card,,0,0,0,,{{\\p1\\c&H000000&\\1a&H90&\\blur12\\pos(0,1700)}}m 0 0 l 1080 0 l 1080 220 l 0 220{{\\p0}}\n"
    pop = r"{\fad(60,60)\t(0,90,\fscx106\fscy106)\t(90,180,\fscx100\fscy100)}"
    for s in c.j["subtitles"]:
        a, b = c.span(*s["t"])
        col = "{\\c" + Y + "}" if s.get("key") else ""
        st += f"Dialogue: 1,{ts(a)},{ts(b)},KO,,0,0,0,,{pop}{col}{s['ko']}\n"
        st += f"Dialogue: 1,{ts(a)},{ts(b)},EN,,0,0,0,,{{\\fad(60,60)}}{s.get('en', '')}\n"
    for r in c.j.get("reactions", []):            # e.g. (객석 폭소) under the subtitle, until the segment ends
        a, b = c.span(*r["t"])
        st += f"Dialogue: 1,{ts(a)},{ts(b)},Laugh,,0,0,0,,{{\\fad(80,0)}}{r.get('text', '(객석 폭소)')}\n"
    if c.closing:
        k = c.closing; L1, L2 = k["lines"]
        st += f"Dialogue: 2,{ts(TM)},{ts(T)},Card,,0,0,0,,{{\\fad(250,0)\\p1\\c&H000000&\\1a&H{k.get('dim', '50')}&\\pos(0,{c.layout['stage_y']})}}m 0 0 l 1080 0 l 1080 {c.layout['stage'][1]} l 0 {c.layout['stage'][1]}{{\\p0}}\n"
        st += f"Dialogue: 3,{ts(TM + 0.15)},{ts(T)},CardTag,,0,0,0,,{{\\fad(200,0)}}{k['tag']}\n"
        st += f"Dialogue: 3,{ts(TM + 0.25)},{ts(T)},CardL1,,0,0,0,,{{\\fad(200,0)}}{L1}\n"
        st += (f"Dialogue: 3,{ts(c.voice_at + k['line2_at'])},{ts(T)},CardL2,,0,0,0,,"
               f"{{\\fad(120,0)\\t(0,120,\\fscx108\\fscy108)\\t(120,240,\\fscx100\\fscy100)}}{L2}\n")
    return st


def graph(c):
    L, A, T = c.layout, c.audio, c.total
    sw, sh = L["stage"]; hw, hh = sw // 2, sh // 2
    tags = "abcdefghijklmnopqrstuvwxyz"
    fc = ""
    for i, s in enumerate(c.segments):
        n = s["out"] - s["in"]
        cw, ch, cx, cy = s["crop"]
        fc += (f"[0:v]trim={s['in']}:{s['out']},setpts=PTS-STARTPTS,crop={cw}:{ch}:{cx}:{cy},"
               f"scale=w='2*trunc({hw}*(1+{L['push']}*t/{n:.3f}))':h='2*trunc({hh}*(1+{L['push']}*t/{n:.3f}))':eval=frame:flags=lanczos,"
               f"crop={sw}:{sh}:(iw-{sw})/2:(ih-{sh})*{L['anchor_y']},setsar=1[v{tags[i]}];")
    vin = "".join(f"[v{tags[i]}]" for i in range(len(c.segments)))
    hold = f",tpad=stop_mode=clone:stop_duration={c.closing['duration']}" if c.closing else ""
    fc += (f"{vin}concat=n={len(c.segments)}:v=1:a=0,fps={L['fps']}{hold},cas=strength={L['cas']}[fg];"
           f"color=c={L['bg']}:s=1080x1920:r={L['fps']}:d={T:.3f}[bg];"
           f"[bg][fg]overlay=0:{L['stage_y']}:shortest=1,ass=subs.ass:fontsdir={L['fonts_dir']},format=yuv420p[v];")
    for i, s in enumerate(c.segments):
        n = s["out"] - s["in"]; fi, fo = s.get("fade", [0.05, 0.35])
        fc += (f"[0:a]atrim={s['in']}:{s['out']},asetpts=PTS-STARTPTS,afade=t=in:d={fi},"
               f"afade=t=out:st={n - fo}:d={fo}[a{tags[i]}];")
    ain = "".join(f"[a{tags[i]}]" for i in range(len(c.segments)))
    fc += (f"{ain}concat=n={len(c.segments)}:v=0:a=1,aformat=sample_rates=48000:channel_layouts=stereo,"
           f"highpass=f={A['highpass']},acompressor={A['comp']},alimiter=limit={A['pre_limit']}:attack=1:release=50:level=false")
    if A.get("src_db"):
        fc += f",volume={A['src_db']}dB"
    fc += f",apad=whole_dur={T:.3f}[ah];"
    mix, k = ["[ah]"], 1
    vo = []
    if c.closing:
        ms = int(c.voice_at * 1000)
        fc += f"[{k}:a]adelay={ms}|{ms},apad=whole_dur={T:.3f}[an];"; vo.append("[an]"); k += 1
    for i, n in enumerate(c.j.get("narration", [])):     # optional voice-over lines over the body (output seconds)
        ms = int(n["at"] * 1000)
        fc += f"[{k}:a]aformat=sample_rates=48000:channel_layouts=stereo,adelay={ms}|{ms},apad=whole_dur={T:.3f}[n{i}];"
        vo.append(f"[n{i}]"); k += 1
    if vo:
        fc += f"{''.join(vo)}amix=inputs={len(vo)}:normalize=0:duration=first,asplit=2[vo][vk];"
        mix.append("[vo]")
    mu = c.j.get("music")
    if mu:                                               # optional BGM, ducked under every voice line
        fc += (f"[{k}:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:{T:.3f},volume={mu.get('db', -20)}dB,"
               f"afade=t=in:d=0.5,afade=t=out:st={T - 1.5:.3f}:d=1.5,apad=whole_dur={T:.3f}[mb];")
        if vo:
            fc += f"[mb][vk]sidechaincompress=threshold=0.02:ratio=6:attack=20:release=350[md];"
        else:
            fc += "[mb]anull[md];"
        mix.append("[md]")
    elif vo:
        fc += "[vk]anullsink;"
    fc += f"{''.join(mix)}amix=inputs={len(mix)}:normalize=0:duration=first[a0]" if len(mix) > 1 else "[ah]anull[a0]"
    return fc


def build(c, log=print):
    c.build.mkdir(parents=True, exist_ok=True); c.out.mkdir(parents=True, exist_ok=True)
    (c.build / "subs.ass").write_text(ass(c), encoding="utf-8")
    src = c.src()
    if not src.exists():
        raise SystemExit(f"source file missing: {src} (see clip.json source.fetch / licenses.md)")
    ins = ["-i", str(src)]
    if c.closing:
        na = c.closing_audio()
        if not na.exists():
            raise SystemExit(f"closing voice missing: {na} (python -m studio clip voice {c.dir})")
        ins += ["-i", str(na)]
    for n in c.j.get("narration", []):
        ins += ["-i", str(c.dir / n["audio"])]
    if c.j.get("music"):
        ins += ["-i", str(c.dir / c.j["music"]["file"])]
    fc = graph(c); A = c.audio
    tgt = f"I={A['lufs']}:TP={A['tp']}:LRA={A['lra']}"
    m = subprocess.run(["ffmpeg", "-hide_banner", *ins, "-filter_complex", fc + f";[a0]loudnorm={tgt}:print_format=json[ao]",
                        "-map", "[v]", "-map", "[ao]", "-f", "null", "-"], capture_output=True, text=True, cwd=c.build,
                       encoding="utf-8", errors="replace").stderr
    if "input_i" not in m:
        raise SystemExit("ffmpeg pass 1 failed:\n" + m[-2500:])
    j = json.loads(m[m.rfind("{"):m.rfind("}") + 1])
    ln = (f"loudnorm={tgt}:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:"
          f"measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true"
          f",alimiter=limit={A['post_limit']}:attack=1:release=40:level=false")
    (c.build / "filter.txt").write_text(fc + f";[a0]{ln},aresample=48000[ao]\n", encoding="utf-8")
    r = subprocess.run(["ffmpeg", "-v", "error", "-y", *ins, "-filter_complex", fc + f";[a0]{ln},aresample=48000[ao]",
                        "-map", "[v]", "-map", "[ao]", "-c:v", "libx264", "-profile:v", "main", "-preset", "slow", "-crf", "18",
                        "-r", str(c.layout["fps"]), "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-t", f"{c.total:.3f}",
                        str(c.video)], cwd=c.build)
    if r.returncode:
        raise SystemExit("ffmpeg encode failed")
    log(f"[clip] {c.video}  {c.total:.3f}s (body {c.body:.3f}s + closing {c.total - c.body:.3f}s)  pre-norm {j['input_i']} LUFS")
    return c.video
