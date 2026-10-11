"""Output formats. A format decides the canvas size, layout, length rules, thumbnail size and QA limits; a style
decides how the picture is made. Every style must work in every format (see SKILL.md "Extending").

Add a format: add an entry here, teach core/web/overlay.js (canvas styles) and styles/story/render.py (PIL) its
layout, and give core/qa.py nothing extra (it reads the numbers below)."""

FORMATS = {
    "shorts": {
        "name": "세로 쇼츠 (9:16)",
        "one_line": "1080x1920, 60초 미만. 고정 2줄 제목 + 가운데 16:9 무대 + 단어별 자막 + 푸터",
        "fits": "놀라운 이야기 하나, 숫자 하나, 원리 하나. 첫 2초 질문 → 끝 5초 한 방",
        "size": (1080, 1920),
        "thumb": (1080, 1920),
        "max_duration": 60.0,          # QA hard limit (YouTube Shorts)
        "target": (42, 48),            # seconds of narration we aim for
        "chapters": False,
    },
    "landscape": {
        "name": "가로 영상 (16:9)",
        "one_line": "1920x1080, 약 3~10분. 화면 가득 그림 + 하단 자막 + 왼쪽 위 장 제목 + 작은 채널 표시, 유튜브 챕터",
        "fits": "튜토리얼, AI 업무 설명, 여러 부분으로 나뉘는 주제, 비교·정리형 해설",
        "size": (1920, 1080),
        "thumb": (1280, 720),
        "max_duration": None,          # no hard limit
        "target": (180, 600),
        "chapters": True,
    },
}
DEFAULT_FORMAT = "shorts"


def get(name):
    if name not in FORMATS:
        raise SystemExit(f"unknown format {name!r}; choose one of {', '.join(FORMATS)}")
    return FORMATS[name]


# Piece formats (motion pieces: no narration overlay, design units 1080 wide, vertical is recomposed, never cropped).
# Same aspect names as the episode formats so one word means one shape everywhere.
PIECE_FORMATS = {
    "sq": {"name": "정사각 (1:1)", "size": (1080, 1080), "aliases": ("square", "1:1")},
    "vt": {"name": "세로 (9:16)", "size": (1080, 1920), "aliases": ("shorts", "vertical", "9:16")},
    "ls": {"name": "가로 (16:9)", "size": (1920, 1080), "aliases": ("landscape", "16:9")},
}


def piece_format(name):
    for k, f in PIECE_FORMATS.items():
        if name == k or name in f["aliases"]:
            return k
    raise SystemExit(f"unknown piece format {name!r}; use sq|vt|ls (or square|shorts|landscape)")
