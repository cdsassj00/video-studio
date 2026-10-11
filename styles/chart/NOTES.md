# Chart style notes (모션차트)

`--style chart` 상세 가이드. 공통 단계(주제·내레이션·QA·업로드)는 루트 SKILL.md 에 있다.
차트 하나 = HTML 한 장(`chart.html`). `draw(ctx, t)` 를 프레임마다 찍어 MP4 로 굽고, 합성 비트를 깐다.

| 파일 | 하는 일 |
|---|---|
| `charts/lib.js` | 공용 도구 — `defineChart`, 이징, 글자·도형 함수, 필름 그레인, (내레이션 모드) 자막 오버레이 연결 |
| `charts/*.html` | 예제 차트 4편 — `new --style chart --chart <이름>` 으로 에피소드에 복사 |
| `music.mjs` / `beat.mjs` | 합성 비트(킥·스네어·베이스·코드, 임팩트) → WAV |
| `build.py` | 준비 → 렌더(`core/web/render.mjs`) → 비트/믹스 → 음량 -14 LUFS → 썸네일 → QA |

## 두 가지 모드 (`episode.json`)
```json
{"style": "chart", "chart": "chart.html", "narration": false, "bpm": 118, "key": 0, "punchline": "넷플릭스보다 256배"}
```
- `narration: false` (기본) — 원래 차트 쇼츠처럼 화면 + 비트만. 길이 = 차트 `duration`.
- `narration: true` — `tts` 로 만든 내레이션 + 단어별 자막(공용 오버레이). 길이 = 내레이션 끝 + 1초.
  비트는 목소리 밑으로 사이드체인 덕킹(`bed_level`, 기본 0.22).
  - `subtitle_y` (기본 1480, UI 안전 영역 위), `subtitle_size` (76), `subtitle_key_color` (배경이 노랑이면 다른 색)
  - `stretch: true` — 기존 차트 타임라인(예: 27초)을 내레이션 길이에 맞춰 늘림. 새로 만들 땐 `duration` 을
    내레이션 길이로 두고 `NARR.w('단어')` 로 장면을 말에 맞추는 편이 더 좋다.
  - `overlay_title: true` / `overlay_footer: true` — 공용 고정 제목·푸터를 차트 위에 그림(차트가 제목을 직접 그리면 끔).
- `bpm`(100~124)·`key`(-4~3)는 편마다 바꿔 비트가 겹치지 않게 한다.

## 핵심 원칙 (어기면 영상이 망가지거나 틀린 숫자가 나간다)

1. **숫자는 확인된 것만.** 공식 발표·널리 인용된 출처가 있는 값만 쓴다. 확실하지 않으면 그 점을 빼거나
   "발표 시점끼리 직선 연결"처럼 화면 아래 각주에 기준을 밝힌다. 사이 값을 지어내지 않는다.
2. **눈금을 속이지 않는다.** 선형 눈금이 웃음 포인트면 그대로 두고(ChatGPT 5일 막대가 2px),
   로그나 넓이 비례를 쓰면 화면에 "원의 넓이 = 토큰 수"처럼 적는다.
3. **애니메이션은 전부 t 의 함수.** CSS 트랜지션·requestAnimationFrame 금지. `draw(ctx, t)` 가
   "t 초의 화면"을 그리는 순수 함수여야 몇 번을 다시 찍어도 같은 영상이 나온다.
4. **첫 2초에 질문, 끝 5초에 한 방.** 제목은 질문형("걸린 시간은?"), 마지막엔 비교 한 줄
   ("넷플릭스보다 256배", "대한민국 인구의 15배", "4조→5조 단 112일").
5. **편마다 디자인을 다르게.** 아래 카탈로그에서 아직 안 쓴 스타일을 고르거나 새로 만든다.
6. **세로 영상 UI 자리를 비운다.** 아래 약 300px 와 오른쪽 아래 버튼 줄(x>940, y 1000~1600)에는
   핵심 숫자를 두지 않는다. 각주는 y≈1836.

## 디자인 카탈로그 (이미 쓴 것)

| 파일 | 차트 | 스타일 |
|---|---|---|
| `speedrun.html` | 가로 막대 + 돋보기 | 팝·네오브루탈: 노랑, 굵은 검정 테두리, 딱딱한 그림자 |
| `weekly.html` | 라인 + 따라 오르는 세로축 | 다크 네온: 민트 글로우, 핑 링 |
| `nvidia.html` | 계단(폭 = 걸린 날수) | 블랙&골드: 골드 그라디언트, 얇은 프레임 |
| `context.html` | 넓이 비례 원 + 무한 줌아웃 | 크림 종이 에디토리얼: 잉크 남색, 버밀리언 |

아직 안 쓴 아이디어: 3D 막대 레이스, 버블 레이스, 도넛 점유율 변화, 와플(100칸) 차트, 지도 위 점, 슬로프 차트.

## 순서
1. **데이터 표 먼저.** `data.csv` 에 항목·값·단위·날짜/기간·출처·메모를 채워 사용자에게 보여 주고 확인받는다.
   펀치라인(마지막 비교 한 줄)과 질문형 제목도 같이 정한다.
2. **chart.html 수정.** 예제에서 시작해 데이터·색·레이아웃을 바꾼다. 뼈대:
```html
<!doctype html><html><head><meta charset="utf-8">
<style>html,body{margin:0;background:#000}canvas{display:block}</style></head>
<body><canvas id="c"></canvas><script src="lib.js"></script><script>
defineChart({
  duration: 27,            // 초 (내레이션 모드면 내레이션 길이에 맞춘다)
  hits: [13.75, 16.3],     // 임팩트(쿵) 시각 — 핵심 순간에만 2~5개
  draw(ctx, t) {
    // 배경 → 제목 → 데이터 → 펀치라인 → 각주 → grain()
  },
});
</script></body></html>
```
   `lib.js` 도구: `prog(t,a,b)`, `E.outBack/outCubic/outExpo/outElastic/inOutCubic`, `lerp`, `clamp`,
   `txt(ctx, s, x, y, {font, color, align, ls, alpha})`, `rr()`, `measure()`, `comma()`, `days(a,b)`, `grain()`.
   폰트 `f(굵기, 크기, KR|NUM)`. 화면 `W=1080, H=1920`. `<script src="lib.js">` 줄은 그대로 둔다(build 가 그 자리에 오버레이를 끼운다).
3. **정지 화면 확인 (렌더 전 필수).** `python -m studio preview episodes/<slug> --at 1,6,13,17,24` → `out/frames/stills/`,
   또는 `--at 12` 로 12장 contact sheet. 겹침·잘림·빈 공간·타이밍을 고친다. 전환 구간은 0.3초 간격으로 촘촘히.
4. **빌드.** `python -m studio build episodes/<slug>` → `out/<slug>.mp4` (+ thumb.png = 끝 2.5초 전 프레임,
   `metadata.thumbnail_time` 으로 변경). 음량은 공용 기준 -14 LUFS (원래 차트 키트는 -15 였다).

## 겪은 함정

- **새 원/막대가 카메라보다 먼저 커진다.** outBack 오버슈트 + 줌 동시 진행이면 화면을 덮는다.
  카메라를 먼저 물리고(`tIn-1.0 → tIn+0.15`) 그다음 요소를 키운다. 무대 영역을 clip 한다.
- **제목이 비는 순간.** 현재 항목을 카메라 진행률로 고르면 줌 중에 라벨이 사라진다 — "나타난 항목 수"로 고른다.
- **Playwright 브라우저 버전 불일치.** "Executable doesn't exist" 가 나면 config.json `render.chromium_path` (또는 env `CHROMIUM_PATH`) 를 주거나 `npx playwright install chromium`.
- **한글 폰트.** build 가 `build/web/fonts/` 에 Pretendard·Black Han Sans 를 복사하고 차트가 거기서 읽는다(시스템 폰트 불필요).
- **카운터 반올림.** 255.6 → 256 처럼 화면 숫자와 설명 문구의 숫자를 맞춘다.
- **임팩트 과다.** 2초 간격으로 7개를 넣으면 시끄럽다. 핵심 순간 2~5개만.

## Landscape (16:9)
A chart HTML is designed for one canvas size. `lib.js` sets `W,H` from the episode format (1080x1920 shorts,
1920x1080 landscape; `build.py` injects `window.STUDIO_FORMAT`). Landscape designs are named `<chart>_wide.html`
and `new --format landscape --style chart --chart <name>` picks the `_wide` file when it exists.
Available: `speedrun_wide` (same data and timing as speedrun: rows left, finale panel right).
To make another one: copy the 9:16 chart, pass `format: 'landscape'` to defineChart, re-lay it out for 1920x1080
(header top-left, rows/plot in the left 60%, punchline panel right, source footnote bottom-right), keep the
timings, and preview. With narration on, subtitles default to y 968 (size 60) and the chapter tag/bug are drawn.
