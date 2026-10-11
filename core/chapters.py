"""Chapters for landscape videos.

script.txt may contain heading lines that start with '#'. They are NOT spoken; each one opens a chapter:

    # 왜 비상문엔 막대가 있을까        <- hook (first chapter, starts at 00:00)
    비상문엔 손잡이 대신, 긴 막대가 있죠. ...
    # 1883년, 선덜랜드
    ...

`spoken_text(script)` strips the headings; `parse(script)` -> [(title, body_text)];
`compute(ep)` maps every heading to the first spoken word after it (words.json, same tokens as the spoken text)
and writes chapters.json = [{"title", "start", "word"}]; `describe(ep)` writes the YouTube chapter list
("00:00 제목" lines) into metadata.json -> description (between existing text and the sources), idempotently.
"""
import re, sys

HEAD = re.compile(r"^\s*#+\s*(.+?)\s*$")
TS_LINE = re.compile(r"^\d{1,2}:\d{2}(?::\d{2})?\s+\S")
BLOCK_TITLE = "챕터"


def parse(script):
    """-> [(title or None, body)] ; text before the first heading gets title None."""
    out, title, body = [], None, []
    for line in script.splitlines():
        m = HEAD.match(line)
        if m:
            if title is not None or " ".join(body).strip():
                out.append((title, " ".join(body).strip()))
            title, body = m.group(1), []
        else:
            if line.strip():
                body.append(line.strip())
    out.append((title, " ".join(body).strip()))
    return [(t, b) for t, b in out if b or t]


def spoken_text(script):
    return "\n".join(b for _, b in parse(script) if b)


def has_headings(script):
    return any(HEAD.match(l) for l in script.splitlines())


def compute(ep, quiet=False):
    script = ep.p("script.txt").read_text(encoding="utf-8")
    parts = parse(script)
    if not any(t for t, _ in parts):
        if not quiet:
            print("[chapters] script.txt has no '# 제목' lines -> no chapters")
        return []
    words = ep.json("words.json")
    toks = [w["word"] for w in words]
    i, ch = 0, []
    for title, body in parts:
        bt = body.split()
        if bt and toks[i:i + len(bt)] != bt:
            # tolerate tiny differences (ElevenLabs normalisation): find the first token of this part nearby
            j = next((k for k in range(max(0, i - 3), min(len(toks), i + 40)) if toks[k] == bt[0]), None)
            if j is None:
                sys.exit(f"[chapters] script.txt does not match words.json near {' '.join(bt[:6])!r} "
                         f"(words: {' '.join(toks[i:i + 6])!r}). Re-run tts or fix the script.")
            i = j
        if title and i < len(words):
            ch.append({"title": title, "start": 0.0 if not ch and i == 0 else round(max(0.0, words[i]["start"] - 0.15), 2),
                       "word": i})
        i += len(bt)
    if ch and ch[0]["start"] > 0:          # YouTube needs 00:00: the first chapter always starts at 0
        ch[0]["start"] = 0.0
    ep.save_json("chapters.json", ch)
    if not quiet:
        for c in ch:
            print(f"  {stamp(c['start'])}  {c['title']}")
        warn(ch, ep.total())
    return ch


def stamp(s):
    s = int(s)
    return f"{s // 3600}:{s // 60 % 60:02d}:{s % 60:02d}" if s >= 3600 else f"{s // 60:02d}:{s % 60:02d}"


def warn(ch, total):
    """YouTube shows chapters only with >= 3 chapters, first at 00:00, each >= 10 s."""
    msgs = []
    if len(ch) < 3:
        msgs.append(f"{len(ch)} chapters (YouTube needs at least 3)")
    for a, b in zip(ch, ch[1:] + [{"start": total}]):
        if b["start"] - a["start"] < 10:
            msgs.append(f"'{a['title']}' is {b['start'] - a['start']:.1f}s (< 10 s)")
    for m in msgs:
        print("  ! chapters:", m)
    return not msgs


def block(ch):
    return "\n".join([BLOCK_TITLE] + [f"{stamp(c['start'])} {c['title']}" for c in ch])


def describe(ep):
    """Insert/replace the chapter block in metadata.json description (idempotent)."""
    ch = ep.chapters()
    if not ch or not ep.p("metadata.json").exists():
        return None
    meta = ep.metadata
    desc = meta.get("description", "")
    lines = desc.split("\n")
    # drop an old block: optional '챕터' header + consecutive timestamp lines
    keep, k = [], 0
    while k < len(lines):
        if lines[k].strip() == BLOCK_TITLE and k + 1 < len(lines) and TS_LINE.match(lines[k + 1]):
            k += 1
            while k < len(lines) and TS_LINE.match(lines[k]):
                k += 1
            if keep and keep[-1] == "" and k < len(lines) and lines[k] == "":
                k += 1
            continue
        if TS_LINE.match(lines[k]):
            k += 1; continue
        keep.append(lines[k]); k += 1
    desc = "\n".join(keep).strip("\n")
    blk = block(ch)
    if "{chapters}" in desc:
        desc = desc.replace("{chapters}", blk)
    else:
        paras = desc.split("\n\n") if desc else []
        src = next((i for i, p in enumerate(paras) if p.lstrip().startswith(("출처", "Sources", "참고"))), None)
        pos = src if src is not None else min(1, len(paras))
        paras.insert(pos, blk)
        desc = "\n\n".join(paras)
    meta["description"] = desc
    meta["chapters"] = [{"time": stamp(c["start"]), "title": c["title"]} for c in ch]
    ep.save_json("metadata.json", meta)
    print("[chapters] description updated:\n" + blk)
    return blk
