"""Style registry. Each style module (styles/<name>/build.py) exposes build(ep, args), preview(ep, args),
step(ep, name, args). Every style must support every format in core/formats.py (shorts + landscape).
Add a style: create styles/<name>/ (build.py, NOTES.md), templates/<name>/, an entry here, and the name in
core/config.py STYLES (+ a notices line). See SKILL.md "Extending"."""

STYLES = {
    "story": {
        "name": "스토리형 (AI 이미지·영상)",
        "one_line": "실화 한 편을 AI 이미지/영상 장면 + 내레이션으로 보여 주는 시네마틱 영상",
        "fits": "일상 물건에 얽힌 실화, 사건·인물 이야기, 분위기와 감정이 중요한 주제",
        "needs": "이미지 생성 도구(필수), 이미지→영상 도구(선택), ElevenLabs",
        "formats_note": {"shorts": "12~18컷, 가운데 16:9 띠", "landscape": "화면 가득 켄번스/클립, 1분에 약 10~14컷"},
        "narrated": True,
    },
    "motion": {
        "name": "모션그래픽형 (코드로 그린 애니메이션)",
        "one_line": "내레이션에 맞춰 선·도식·숫자·점(입자)이 움직이며 원리를 설명하는 애니메이션 (어두운 블루프린트 화면)",
        "fits": "작동 원리·과정·전후 비교·원인→결과 설명, 사람을 직접 보여 주기 곤란한 주제",
        "needs": "Node 18+ / Playwright Chromium, ElevenLabs (이미지 생성 불필요)",
        "formats_note": {"shorts": "가운데 1080x608 무대", "landscape": "같은 무대 좌표가 화면 전체(1920x1080)로 확대"},
        "narrated": True,
    },
    "whiteboard": {
        "name": "화이트보드형 (손그림 설명)",
        "one_line": "하얀 종이 위에 마커로 그림·글씨가 한 획씩 그려지는 설명 영상 (손/마커 커서 선택)",
        "fits": "개념 설명, 튜토리얼, 단계별 프로세스, AI·업무 방법 해설, 비교표 — 차분하게 쌓아 가는 설명형",
        "needs": "Node 18+ / Playwright Chromium, ElevenLabs (이미지 생성 불필요)",
        "formats_note": {"shorts": "무대 하나에 그림 1~2개", "landscape": "넓은 보드에 한 장(章)씩 그려 쌓기 — 가장 잘 맞음"},
        "narrated": True,
    },
    "scrapbook": {
        "name": "스크랩북형 (판화 컷아웃 + 타자기)",
        "one_line": "종이 배경 위에 판화(목판) 느낌의 오려 붙인 그림과 타자기 글씨가 놓이는 콜라주 영상",
        "fits": "역사·인물·사건 이야기, 기록·문서·연표, 레트로 감성의 해설 (실사 없이 이야기를 보여 줄 때)",
        "needs": "Node 18+ / Playwright Chromium, ElevenLabs (이미지 생성 불필요)",
        "formats_note": {"shorts": "컷아웃 1~3개 + 타자 한 줄", "landscape": "페이지 넘기듯 장면 구성, 연표·문서 정리"},
        "narrated": True,
    },
    "capture": {
        "name": "트윗·기사 캡처형 (출처 카드 + 형광펜)",
        "one_line": "실제 기사·공식 발표·성명·X 게시물을 깨끗한 카드로 다시 조판해 띄우고, 핵심 문장에 형광펜을 긋고 카메라가 확대해 들어가는 영상",
        "fits": "뉴스·발표·논란처럼 '누가 정확히 뭐라고 했는지'가 신뢰를 만드는 주제 (AI 뉴스, 공식 입장, 보도 비교)",
        "needs": "Node 18+ / Playwright Chromium, ElevenLabs, 원문 문장 (기사·발표·성명 원문 그대로; X 게시물은 x 도구로 확인된 실제 글만). "
                 "스크린샷·로고 사용 안 함 (매체/회사 이름은 글자로만)",
        "formats_note": {"shorts": "카드 한 장 + 형광펜 줌, 아래 번역 칩, 무대 아래 출처 라벨", "landscape": "같은 카드가 화면 가득 (출처 라벨 왼쪽 아래)"},
        "narrated": True,
    },
    "chart": {
        "name": "모션차트형 (데이터)",
        "one_line": "숫자 데이터를 막대 레이스·라인·계단·원 등 움직이는 차트로 보여 주는 영상 (비트만 / 내레이션+자막 선택)",
        "fits": "순위·성장·비교·기록처럼 숫자가 주인공인 주제",
        "needs": "Node 18+ / Playwright Chromium, 검증된 데이터 표 (내레이션 모드는 ElevenLabs)",
        "formats_note": {"shorts": "예제 4편 (speedrun, weekly, nvidia, context)", "landscape": "가로용 예제 speedrun_wide (나머지는 1920x1080 로 다시 디자인)"},
        "narrated": False,
    },
    "footage": {
        "name": "실사 스톡형 (Pexels·Pixabay 무료 영상)",
        "one_line": "장면마다 영어 키워드로 무료 스톡 실사 영상을 찾아 붙이고, 못 구한 장면만 AI 이미지로 채우는 영상 (하이브리드)",
        "fits": "현대의 일상 장면·물건·도시·자연, 사무실·업무·책상 앞 AI 작업 장면 (특정 역사적 사건·과거 시대 재현에는 약함 → AI 대체 컷)",
        "needs": "PEXELS_API_KEY 와/또는 PIXABAY_API_KEY (무료), ElevenLabs. 과거 장면은 AI 이미지(선택). "
                 "스톡만 이어 붙이면 재사용 콘텐츠 판정 위험 → 항상 직접 쓴 내레이션·자막·편집 + 모션/AI 컷 섞기",
        "formats_note": {"shorts": "가운데 16:9 무대에 가로 클립 (720p~1080p)", "landscape": "1920x1080 화면 가득 실사 (1080p 우선, 4K 피함)"},
        "narrated": True,
    },
}


def module(style):
    import importlib
    if style not in STYLES:
        raise SystemExit(f"unknown style {style!r}; choose one of {', '.join(STYLES)}")
    return importlib.import_module(f"styles.{style}.build")


# Looks for motion pieces (`python -m studio piece ...`, no narration). Same layer as STYLES, different job.
PIECE_LOOKS = {
    "piece2d": {"name": "2D 캔버스 모션 (캐릭터·타이포·UI)", "start": "templates/piece/index.html",
                "example": "examples/pieces/hop-principles"},
    "piece3d": {"name": "3D·셰이더 (three.js, 레이마칭 크롬)", "start": "styles/piece3d/NOTES.md",
                "example": "examples/pieces/keyboard, examples/pieces/liquid-chrome"},
}
# Not built yet (slots the article-ingest workflow can fill): typography-only look, generated-video-first look.
