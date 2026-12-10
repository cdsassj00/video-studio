# Video Studio (영상 스튜디오)

> **모든 영상 요청은 `start-here`에서 시작해요. / Any video request starts at `skills/start-here/SKILL.md`.**
> 쉬운 질문 3개(무엇을 / 세로·가로 / 어떤 느낌)로 맞는 스킬을 골라 줘요. 다른 스킬을 바로 열어도 그 스킬 맨 위에서 이리로 안내해요.

> **에이전트는 먼저 `skills/start-here/SKILL.md` 를 읽어요** (어떤 스킬·스타일을 쓸지 고르는 표). If unsure which skill, read
> skills/start-here first. 슬라이드·PDF·문서는 내용 재료일 뿐, 슬라이드 자체를 넘기는 영상은 만들지 않아요 (`core/rules/no-slideshow.md`).

한국어 영상을 만드는 키트 하나를 세 층으로 나눈 저장소예요. 예전 `shorts-studio`(내레이션 영상)와
`motion-lab`(모션 피스)을 합쳤고, 새 모션그래픽 아티클은 **새 스킬이 아니라 스타일·규칙으로** 쌓여요.

```
3층  skills/      일의 종류별 스킬 (얇은 SKILL.md, 아래 층을 불러 씀)
     start-here(라우터) · narrated-video · daily-news-shorts · product-shorts · motion-piece · clip-shorts · ingest-article
     · cinematic-promo · vector-motion · stick-scene · illustration-3d-motion · papercraft · seamless-transition-motion
2층  styles/ + templates/   그림 스타일·프리셋 (옵션, 한 영상 안에서 섞기 가능)
     story(생성 이미지·영상) · motion · whiteboard · scrapbook · capture · chart · footage
     + 모션 피스 룩 piece2d / piece3d(three.js·레이마칭)
     + anime.js 시크 어댑터 templates/anime-seek (CC0 일러스트 라인드로우·3D 아이콘 카드, assets/vendor)
     + 프리미엄 9:16 fx 프리셋 templates/fx-presets (크롬 멜트·유리 파편 스웜·세포 분열·카드 캐스케이드·셀→산점도, 모션블러+DOF)
     + 졸라맨 스킬 skills/stick-scene (손그림 막대 인간 위젯·나레이션 필름, Pretendard, 9:16/16:9)
     + 일러스트+3D 아트 모션 skills/illustration-3d-motion (2K AI 그림 레이어 + Three.js 원테이크 카메라·블룸·슬로모션 파편, 프레임 단위 렌더, 스타터 템플릿)
     + 페이퍼크래프트 skills/papercraft (팝업 종이 디오라마, xikhar/papercraft 0.7.0 MIT; VIDEO_STUDIO.md 로 공유 엔진에 연결)
     + 끊김 없는 전환 모션그래픽 skills/seamless-transition-motion (정지 일러스트 + 코드 카메라 한 컷: 화면·창문 파고들기·틸트업·구름/거품 덮기·패널 와이프·루프, 16:9 스타터)
1층  core/        공용 엔진 (한 벌만): 형식(9:16·16:9·1:1) · 내레이션+단어 타이밍 · 자막 · 음악/효과음 믹스
     · 헤드리스 렌더(core/web) · QA · 업로드 · 피스 도구(core/piece) · 클립 도구(core/clip)
     core/rules/  모든 스타일이 따르는 공통 규칙: 숫자 프롬프트 · 모션 숫자표 · 프레임 비평 루프
                  · 효과음 1프레임 싱크 · 금지 연출 · 렌더 계약 · 증상→해결표
```

## 폴더
```
video-studio/
├─ .claude-plugin/              Claude Code 플러그인 + 마켓플레이스 매니페스트
├─ .cursor-plugin/plugin.json   Cursor 플러그인 매니페스트 (skills/ 를 스킬로 인식)
├─ skills/<job>/SKILL.md         3층 스킬 13개 (start-here 가 입구)
├─ studio.py                     명령 입구: python -m studio ... (예전 shorts-studio 와 같은 명령 + piece ...)
├─ core/                         1층: config, formats, tts, music, mux, qa, upload, crosspost, chapters, excerpt, web.py
│   ├─ web/                      render.mjs(에피소드 계약) · piece.mjs(피스 계약) · browser.mjs(크로미움·CDN 캐시) · overlay.js · fonts/ · vendor/
│   ├─ clip/                     cli.py · spec.py(clip.json·검사) · render.py(한 번의 ffmpeg) · license.py · isvp.py · stt.py · voice.py
│   ├─ piece/                    cli.py · motion.js(이징 토큰) · lab.py · sound.py · qa.py · log_qa.py
│   ├─ rules/                    공통 규칙 (README.md 가 목차)
│   └─ prompts/                  주제·대본·메타데이터 프롬프트
├─ styles/                       2층: story motion whiteboard scrapbook capture chart footage piece3d (+ __init__.py 등록표)
├─ templates/                    에피소드 틀 (common, landscape, 스타일별, 프리셋 motion/presets/ainews) + piece/ 시작 파일
├─ examples/                     에피소드 예제 5편 + pieces/ 모션 피스 + clip-hearing·clip-classic (clip.json 만, 영상 없음)
├─ docs/recipes/                 narrated.md(내레이션 영상 전체 절차) · piece.md(모션 피스 전체 절차) · clip.md(실제 영상 클립 쇼츠) · stick-scene.md(졸라맨 위젯·필름) · illustration-3d-motion.md(일러스트+3D 아트 모션) · papercraft.md(팝업 페이퍼크래프트)
├─ docs/articles/                아티클 반영 기록 (README 절차·배치표, TEMPLATE, 날짜-제목.md)
├─ CHANGELOG.md
├─ episodes/  pieces/  clips/    내 작업 폴더 (git 에 안 들어감)
└─ config.example.json           → config.json 으로 복사 (git 에 안 들어감)
```

## 모션 피스 (내레이션 없는 로고·루프)
```bash
python -m studio piece new pieces/<이름>                     # prompt.md(숫자 템플릿) + LOG.md + 시작 index.html
python -m studio piece probe pieces/<이름>                   # 계획 프레임 == 실제 프레임 검사
python -m studio piece preview pieces/<이름> --fmt sq --scale 0.5 --tag r1   # 초안 렌더 + 컨택트 시트
python -m studio piece lab onion pieces/<이름>/out/sq_r1 60 120 --step 4      # 어니언 스킨 (sheet/stills/speed/pair)
python -m studio piece render pieces/<이름> --fmt sq --blur 4               # 최종 (세로 --fmt vt, 가로 --fmt ls)
python -m studio piece sound pieces/<이름> && python -m studio piece qa pieces/<이름> --fmt sq
python -m studio piece gif pieces/<이름> --fmt sq && python -m studio piece log pieces/<이름> "약점"
python -m studio piece preview pieces/<이름> --fmt sq --range 180-249        # 장면 경계 부분 클립 (소리 있으면 같이)
```
브리프 단계 검토(2.2.0): `python -m studio reference <참고영상>` → `python -m studio brief pieces/<이름>` (BRIEF.md + layout.json)
→ `python -m studio copyfit pieces/<이름>` (가장 긴 문구까지) → 방향 정지 화면 3장 → 1단계(첫 장면들) 승인 → 나머지 → 수정은
4칸 형식 `critique --correction` → `python -m studio cues pieces/<이름>` (효과음 큐 표). 예제: `examples/pieces/export-demo`.
자세한 절차: `docs/recipes/piece.md`. GPU 없는 박스에서는 레이마칭 3D 가 느려요 (1080 서브프레임당 1~2.5초).

## 클립 쇼츠 (실제 영상 → 한국어 세로 쇼츠)
청문회·연설·NASA/NARA 기록 영상처럼 **쓸 수 있는 라이선스가 확인된** 실제 영상에서 25~45초를 골라 세로로 다시 짜고,
한국어 구 단위 자막 + 작은 영어 줄, 마지막 '채널 코멘트'(Bin 목소리)를 붙여요. 한 폴더의 `clip.json` 하나로 움직여요.
```bash
python -m studio clip new clips/<이름> --like hearing          # clip.json (예제: examples/clip-hearing · clip-classic)
python -m studio clip isvp help help072926 --download clips/<이름>/media/help072926.mp4   # 상원 위원회 공식 영상
python -m studio clip license clips/<이름> --check             # 라이선스 관문 → licenses.md (허용 안 되면 build 거부)
python -m studio clip transcribe clips/<이름> --scan            # faster-whisper small.en 로 전체 훑기
python -m studio clip find clips/<이름> "career pathways"       # 훅 찾기 → --window a-b 로 medium.en
python -m studio clip cut clips/<이름> --stills                 # 길이·첫 줄 2초·컷=줌 점프·인용 대조·설명란 검사 + 크롭 상자
python -m studio clip voice clips/<이름>                        # 마무리 코멘트 (ElevenLabs Bin)
python -m studio clip build clips/<이름>                        # 렌더 + QA(-14 LUFS, TP -1.5) + metadata.json(비공개)
python -m studio clip upload clips/<이름> --confirm             # 사용자가 OK 한 뒤에만, 비공개
```
자세한 절차·숫자·청문회 출처 메모: `docs/recipes/clip.md`. 예비 TTS 메모(Supertonic-3, 기본 아님): `docs/notes/tts-fallback.md`.

## 스타일 섞기
캔버스 스타일(motion·whiteboard·scrapbook·capture)끼리는 `episode.json` 에 `"mix": ["capture", "whiteboard"]` 를 넣으면
그 스타일의 부품(CAP.*, WB.*, SB.*)을 한 영상 안에서 같이 쓸 수 있어요. 배경·자막 테마는 주 스타일 것을 유지해요.
story·footage·chart 는 렌더러가 달라서 아직 섞을 수 없어요.

## 새 아티클 반영하기
`skills/ingest-article/SKILL.md` 와 `docs/articles/README.md` 를 따라요. 아티클 하나 = 기록 하나(`docs/articles/<날짜>-<제목>.md`)
+ 바뀐 파일 + 전후 비교 샘플 + CHANGELOG 한 줄 = 커밋 하나. 기법은 가장 낮은 층에 넣어요(규칙 → 엔진 → 스타일/프리셋 → 부품 → 스킬 단계).

## Claude Code 플러그인으로 설치

```
/plugin marketplace add cdsassj00/video-studio
/plugin install video-studio@work-by-ax
```

비공개 저장소라 GitHub 로그인(git 자격 증명)이 되어 있어야 해요. 설치 후 새 세션에서 `/video-studio:start-here` 로 시작해요.
플러그인은 저장소 전체를 캐시에 복사하므로 `templates/`, `core/`, `styles/` 가 스킬과 같이 들어가요 (`${CLAUDE_PLUGIN_ROOT}`).
매니페스트: `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`.

### 수동 복사 (플러그인 없이)
저장소를 한 폴더에 두고, 스킬 폴더만 스킬 위치에 복사해요. 스킬이 저장소 루트를 "두 단계 위"로 찾으므로 저장소 전체를 같이 두는 게 안전해요
(예: 저장소를 `~/.claude/skills/video-studio` 에 두고 `skills/*` 13개를 `~/.claude/skills/` 로 복사하면 경로가 어긋날 수 있어요. 어긋나면 저장소 전체를 심볼릭 링크로 연결).
- Claude Code: `~/.claude/skills/` (윈도우 `%USERPROFILE%\.claude\skills\`)
- Codex: `%USERPROFILE%\.agents\skills\` (맥/리눅스 `~/.agents/skills/`)
복사 후 세션을 새로 열어야 보여요.

## Codex / ChatGPT 플러그인으로 설치

```
codex plugin marketplace add cdsassj00/video-studio
```

GitHub 에서 설치하세요. 로컬 폴더를 통째로 복사하지 마세요 (episodes/clips/pieces 는 gitignore 대상이며 약 12GB).
매니페스트: `plugin.json`, `.codex-plugin/plugin.json`, `.agents/plugins/marketplace.json`.

## Cursor 플러그인으로 쓰기
- 로컬: 저장소 폴더를 `~/.cursor/plugins/local/video-studio/` 에 두고(복사 또는 심볼릭 링크) Developer: Reload Window.
  `.cursor-plugin/plugin.json` 의 `"skills": "./skills/"` 로 스킬 13개가 잡혀요 (입구: start-here). 명령은 저장소 루트에서 실행해요.
- 다른 에이전트(Claude 등): `skills/<job>/` 폴더를 스킬 폴더(`~/.agents/skills/` 등)에 넣되, 스킬이 저장소 루트를
  "두 단계 위"로 찾으므로 저장소 전체를 함께 두거나 SKILL.md 의 경로를 고쳐 주세요.
- 팀 배포: GitHub 비공개 저장소에 올린 뒤 Cursor 팀 마켓플레이스로 추가 (`.cursor-plugin/marketplace.json` 필요, 아직 없음).
- `core/rules/` 는 일부러 플러그인 `rules/` 자리에 두지 않았어요 (Cursor 가 규칙 파일로 자동 적용하지 않게, 스킬이 필요할 때 읽음).

## shorts-studio 와의 호환
명령이 같아요 (`python -m studio new|tts|music|build|upload ... --style motion --preset ainews|capture`).
설정은 `~/.shorts_studio/config.json`(채널 ID·OAuth 경로)과 저장소의 `config.json`(gitignore) 을 그대로 읽어요.
옛 예제를 새 엔진으로 렌더한 정지 화면은 예전 키트와 바이트 단위로 같아요. 매일 루틴은 아직 `/workspace/shorts-studio` 에서
돌고, 옮길 때는 `tools/switch_from_shorts_studio.sh` 를 (확인 후) 한 번 실행하면 `/workspace/shorts-studio` 가 이 저장소를 가리키게 돼요.

## 1. 설치 (처음 한 번)
| 항목 | 설치 |
|---|---|
| Python 3.10+ | https://www.python.org (윈도우는 "Add to PATH" 체크) |
| ffmpeg | 윈도우 `winget install Gyan.FFmpeg` / 맥 `brew install ffmpeg` / 리눅스 `sudo apt install ffmpeg` |
| Node 18+ (motion·whiteboard·scrapbook·capture·chart) | https://nodejs.org |
| ElevenLabs API 키 | https://elevenlabs.io → Profile → API Keys |
| (footage) Pexels / Pixabay API 키 | https://www.pexels.com/api/ , https://pixabay.com/api/docs/ (무료, 가입하면 바로 발급) |

```bash
cd video-studio
pip install -r requirements.txt
npm install                        # playwright
npx playwright install chromium    # 크로미움이 없을 때만 (있으면 config.json render.chromium_path 에 경로)
copy config.example.json config.json   # 맥/리눅스: cp config.example.json config.json  → 채널 푸터·채널 ID 수정
python -m studio doctor            # 전부 [OK] 면 준비 끝
```
ElevenLabs 키: 윈도우 `setx ELEVENLABS_API_KEY "키"` (터미널 새로 열기) / 맥·리눅스 `export ELEVENLABS_API_KEY=키`.
스톡 키도 같은 방식으로 `PEXELS_API_KEY`, `PIXABAY_API_KEY` 환경변수에 넣어요. 키는 파일에 저장하지 않아요.
윈도우에서 `python` 이 안 되면 `py -m studio ...` 로 쓰세요.

## 2. 명령어
| 명령 | 하는 일 |
|---|---|
| `python -m studio formats` | 형식 2개 설명 (shorts / landscape) |
| `python -m studio styles [--format landscape]` | 스타일 5개 설명 (고를 때) |
| `python -m studio new episodes/<이름> --format shorts\|landscape --style story\|motion\|whiteboard\|scrapbook\|capture\|chart\|footage` | 새 에피소드 폴더 (`episode.json` 에 format·style 기록) |
| `  ... --style chart --chart speedrun\|weekly\|nvidia\|context [--narration]` | 차트 예제에서 시작 (가로면 `<이름>_wide` 자동 선택), 내레이션 모드 |
| `  ... --from episodes/<다른 편>` | 이미 녹음한 내레이션·대본·메타데이터를 가져와 다른 스타일로 |
| `  ... --style motion --preset ainews` | AI 뉴스 쇼츠 프리셋 (컴포넌트 장면 14개·효과음·푸터 "AI 뉴스 · Work by AX"·뉴스용 facts/metadata 틀). `--preset list` = 프리셋 목록 |
| `python -m studio excerpt <긴 편> <새 편> --words 120-185 [--format shorts]` | 긴 내레이션의 일부를 잘라 쇼츠 등으로 |
| `python -m studio chapters <ep>` | (가로) 장 시작 시간 계산·검사, 설명란에 `00:00 제목` 목록 넣기 |
| `python -m studio doctor [--style X]` | 설치 상태 점검 (크로미움 실행까지) |
| `python -m studio tts <ep> [--trim 0.3 \| --no-trim \| --trim-only]` | 내레이션 생성 + 단어 타이밍 + 자막 (쇼츠는 한 번에, 가로는 장별로 나눠 같은 목소리로 이어붙임). 쇼츠는 문장 사이 쉼을 0.3초로 줄이고 타이밍을 다시 맞춤 (원본은 `narration.orig.mp3`·`alignment.orig.json`; `--trim-only` = API 호출 없이 다시 줄이기) |
| `python -m studio shots <ep> [--init]` | (story·footage) 샷 리스트 타이밍 계산, `gen/PROMPTS.md` 생성 |
| `python -m studio footage <ep> [--shots 3,9] [--dry] [--refresh]` | (footage) 장면별 스톡 영상 검색·다운로드(캐시), 출처를 설명란에 자동 기록, 검토용 `out/stock_sheet.png` |
| `python -m studio preview <ep> --at 1,10,20` | 본 렌더 전 정지 화면 확인 (`--at 24` = 24장 컷 모음) |
| `python -m studio critique <ep\|piece> --at 1.5,4,7.5,10,13` | 체크포인트 정지 화면 → 1~10점 채점 기록(`--score 7 --defect ".." --defect ".."`). 8점 미만이면 상위 결함 2개만 고치고 다시, 최대 2회, 같은 결함 반복 시 중단. 기록 `critique/LOG.md` |
| `python -m studio preview <ep> --range 180-249` | 부분 클립 (전역 프레임, 양끝 포함) → `out/frames/range_180-249.mp4` (`build/mix.wav` 가 있으면 소리 포함). 장면 경계 확인용 |
| `python -m studio critique <ep\|piece> --correction "[info] f212 \| 보이는 것 \| 바꿀 것 \| 유지할 것"` | 4칸 수정 지시 추가 (위치는 `f212`·`f210-215`·`s3+f12`, 순서 정보→타이밍→디테일, 한 번에 최대 5개, 위 2개만 이번 패스에 고침) |
| `python -m studio scenecheck <ep\|scenes.js> [--strict] [-v]` | 슬라이드쇼 방지 검사: 장면마다 기법 1개(컴포넌트·`tech:`) + 화면 안 사건 1개, 글자만 장면 연속 금지. `preview`·`qa` 에서도 자동 실행(경고), `--strict` 면 실패 |
| `python -m studio reference <영상> [--out 폴더] [--around 6.5,7] [--span 8]` | 참고 영상 분석: 메타데이터(측정), 2fps 개요 시트, 움직임 곡선·컷·구간·박스(`motion.json`), 지정 시각 연속 프레임, `REFERENCE.md` 틀 (측정 / 눈대중 / 창작 제안 구분) |
| `python -m studio brief <ep\|piece>` | `templates/brief/BRIEF.md` + `layout.json` 복사 (없을 때만): 목표 → 납품·소스 → 레이아웃 → 장면 표 → 단계 검토 |
| `python -m studio copyfit <ep\|piece> [--fmt sq]` | `layout.json` 의 글상자에 지금 문구 + 가장 긴 문구를 실제 페이지 폰트로 줄바꿈해 검사 → `out/copyfit.png`·`.json`, 넘치면 종료 코드 1. `preview` 도 layout.json 이 있으면 자동 실행 |
| `python -m studio cues <ep\|piece> [--fmt sq]` | 효과음 큐 표: 이벤트 프레임, 소리, 정렬(onset/peak/start), 측정한 시작 지점(ms), 들리는 프레임, QA 측정값 |
| `python -m studio tokens <참고화면.png> -o episodes/<이름>/design-tokens.json` | 참고 스크린샷 한 장에서 색 팔레트·역할(배경/면/글자/강조) 추출 → episode.json `"tokens"` 로 사용 (모서리·여백·글자 크기는 직접 재서 기입) |
| `python -m studio music <ep> [--force] [--prompt "..."] [--synth]` | 배경음악(BGM): ElevenLabs 연주곡(보컬 없음, 길이 = 내레이션 + 1초)을 `music.mp3` 로 저장(캐시). 분위기는 episode.json `music_mood` (ainews = 긴장감 있는 뉴스/테크 비트 116 BPM). API 실패 시 같은 분위기의 합성 배경음 |
| `python -m studio build <ep> [--no-music]` | 렌더 + 사운드 + BGM(쇼츠 기본) + 음량 + 썸네일 + QA → `out/<이름>.mp4`. 소리만 다시: `step <ep> mux` |
| `python -m studio qa <ep>` | QA 다시 실행 |
| `python -m studio upload <ep>` | 유튜브 **비공개** 업로드 (처음엔 구글 로그인 창) |
| `python -m studio crosspost <ep>` | (선택) 교차 게시용 `out/crosspost.json` 만들기 (실제 게시 안 함) |

## 3. 에피소드 폴더 (모든 스타일 공통)
```
episodes/<이름>/
  episode.json        {"format": "shorts|landscape", "style": "...", ...스타일 옵션}
  facts.md            주장 → 출처
  script.txt          대본 (쇼츠 42~48초 / 가로: '# 장 제목' 줄로 장 구분, 3~10분)
  metadata.json       제목, 고정 제목 2줄(<y>강조</y>, 가로는 오프닝 타이틀), 자막 강조 단어, 설명({chapters}), 태그
  narration.mp3, alignment.json, words.json, subtitles.json/.srt   ← tts 가 생성
  chapters.json       (가로) 장 제목과 시작 시간 ← tts / chapters 가 생성
  story:  shots.json, gen/01.jpg … (+ gen/01.mp4)
  motion·whiteboard·scrapbook·capture: scenes.js (장면), sound.json (효과음·배경음)
  chart:  chart.html (차트), data.csv (날짜·값·출처)
  footage: shots.json (query·alt_queries·require·fallback_image), gen/stock/ (받은 클립), gen/stock_manifest.json (사이트·ID·작가·링크·라이선스), gen/ai/ (AI 대체 이미지)
  build/              중간 파일 (video_only.mp4, mix.wav, web/)
  out/<이름>.mp4, out/thumb.png (쇼츠 1080x1920) 또는 out/thumb.jpg (가로 1280x720), out/frames/contact.png, out/qa.json
```

## 4. 한 편 만드는 순서
1. 형식 고르기 → 스타일 고르기 → `new --format ... --style ...`
2. 주제·사실 확인(`facts.md`)·대본(`script.txt`)·메타데이터 — `core/prompts/` 프롬프트 사용
   (가로 대본: `02_script_landscape.md` — 첫 15초 훅 → 인트로 → 장 3~6개 → 정리 → CTA, 장마다 `# 제목` 줄)
3. `tts` (chart 비트 전용 모드는 생략). 가로는 장 목록이 설명란에 자동으로 들어가요 (`chapters` 로 다시 확인)
   → BGM: `music` (build 가 자동으로 실행; 쇼츠 기본 켜짐, config `music`, episode.json `"music": false`, `build --no-music`).
   내레이션이 나올 때는 음악이 목소리보다 약 22dB 작게, 쉼·끝에서는 올라오게 자동 더킹 (`build/music_mix.json` 에 측정값)
4. 스타일별 화면 작업
   - story: `shots --init` → shots.json 작성 → `shots` → `gen/PROMPTS.md` 로 이미지 생성해 `gen/` 에 저장
   - motion: `scenes.js`·`sound.json` 작성 (예시: `examples/motion-panicbar`, 기법: `styles/motion/CATALOG.md`)
   - motion + `--preset ainews`: `scenes.js` 위쪽의 `TEXT`(화면 글자)와 `PLAN`(장면별 컴포넌트·시작 문장·임팩트 시점)만 고치면 됨.
     시간 표기: `'s3'` 3번 문장 시작, `'e3'` 마지막 단어, `'m3'` 가운데 단어, `'w44'` 44번 단어, `'스팸함'` 그 단어, `+0.2` 오프셋.
     `sound.json` 은 `"k:<장면 id>"`(그 장면의 임팩트 시점)를 써서 PLAN 을 자동으로 따라감
   - whiteboard: `WB.seq` 로 그림·손글씨를 단어 타이밍에 맞춰 쌓기 (`styles/whiteboard/NOTES.md`)
   - scrapbook: `SB.cutout`·`SB.typewriter`·`SB.label` 로 장면 구성 (`styles/scrapbook/NOTES.md`)
   - capture: `CARDS`(article·blog·statement·quote·tweet)에 원문 문장을 **그대로** 옮기고, 문장마다
     `{ start, source, card, marks: [{ text: '카드 속 정확한 구절', at: 'w44', kr: '번역', en: '짧은 원문' }] }` (`styles/capture/NOTES.md`).
     X 카드는 x 도구(get_posts_by_id)로 확인한 실제 게시물만, 수치는 가져온 시각과 함께. 스크린샷·로고 금지
   - chart: `data.csv` 를 먼저 확인받고 `chart.html` 수정
   - footage: `shots --init` → 장면마다 영어 검색어(`query`), 예비 검색어, 꼭 들어가야 할 단어(`require`), 과거 장면은
     `source: "ai"` + `fallback_image` → `shots` → `footage` → `out/stock_sheet.png` 에서 엉뚱한 클립은 `skip` 에
     넣고 다시 `footage` (자세한 내용: `styles/footage/NOTES.md`)
5. `preview` 로 정지 화면 확인 → `build` → `out/frames/contact.png` 확인
6. 영상 확인 후 `upload` (비공개) → 유튜브 스튜디오에서 공개·쇼핑 태그

예시로 바로 돌려 보기:
```bash
python -m studio build examples/chart-speedrun          # 27초 차트 (비트만), 몇 분
python -m studio build examples/motion-panicbar         # 42초 모션그래픽
python -m studio build examples/motion-ainews           # 43초 AI 뉴스 프리셋 (ai_fake_tip 과 프레임 단위로 동일)
python -m studio build examples/capture-ainews          # 같은 내레이션의 캡처형 (기사·성명·보고서·X 카드)
python -m studio build examples/story-foilseal --allow-missing   # 이미지 3장만 있는 예시(나머지 회색)
```
(예시 폴더 안에 build/ out/ 이 생겨요. 원본을 깨끗하게 두려면 episodes/ 로 복사해서 돌리세요.)

### AI 뉴스 쇼츠 (매일 루틴용)
1. 최근 24~48시간 AI 소식 중 일반 시청자가 놀랄 한 건. 채널 최근 업로드와 주제·구성이 겹치지 않게.
2. 핵심 사실·숫자·날짜는 **서로 다른 출처 2곳 이상**으로 확인 (`facts.md` 에 출처 1·2 칸). 1차 출처(회사 발표·공식 성명) 우선.
3. 대본: 첫 2초 훅은 극적으로, 사실은 그대로. 당사자 해명이 있으면 한 줄. 마지막은 질문 + "댓글로 알려주세요".
4. 제목: 짧은 궁금증, 답은 넣지 않음, `#Shorts`. 설명란 **맨 위**에 출처 이름·링크·날짜.
5. `new --style motion --preset ainews` → `tts` (쉼 자동 정리) → `TEXT`/`PLAN` 수정 → `preview --at 24` → `build` → `upload` (비공개).
6. 캡처형으로: `new episodes/<이름> --style capture` (같은 내레이션 재사용은 `--from episodes/<원본>`) → 원문 문장으로 `CARDS`·장면 작성 →
   푸터 `["AI 뉴스 · Work by AX", "※ 출처 문장을 그대로 옮겨 재구성한 화면입니다 (캡처 아님)"]` → preview → build → upload (비공개).

## 5. 품질 기준 (QA 가 자동 확인)
형식별 해상도(1080x1920 / 1920x1080) · H.264 Main · yuv420p · 30fps · AAC 48kHz · faststart ·
60초 미만(쇼츠만) · 의도한 길이 ±0.25초 · **프레임 수 일치**(렌더가 중간에 잘리는 문제 방지) · 오디오 길이 = 영상 길이 ·
-14 LUFS ±1 · 트루피크 -1 dBFS 미만 · 썸네일 크기 · (가로) 챕터 규칙(3개 이상, 00:00 시작, 각 10초 이상).

## 6. 유튜브 업로드 준비
Google Cloud → YouTube Data API v3 사용 설정 → OAuth 클라이언트(데스크톱 앱) JSON 을
`~/.shorts_studio/client_secret.json` 에 저장 → `python -m studio login <ep>` 로 한 번 로그인.
동의 화면을 "프로덕션"으로 두지 않으면 토큰이 7일마다 만료돼요. config.json `youtube.channel_id` 를 넣으면
다른 채널로 잘못 올라가는 걸 막아 줘요. 쇼핑 상품 태그는 API 로 안 되니 스튜디오에서 직접 달아요.

## 7. 확장하기
- **규칙: 새 영상 소스·스타일은 항상 두 곳에 함께 추가해요** — 이 저장소(번들 video-studio 플러그인/스킬)와 `cdsassj00/video-marketplace`(플러그인 또는 해당 플러그인의 새 스킬). / Every new video source or style is added to BOTH this repo and video-marketplace.
- **새 스타일**: `styles/<이름>/build.py` (캔버스형이면 motion 엔진의 `Canvas` 재사용 + `<이름>.js` 에서 `MS.theme`·도우미 정의),
  `styles/__init__.py` 에 설명 등록, `core/config.py` STYLES·notices 에 추가, `templates/<이름>/`, `NOTES.md`.
  두 형식 모두 preview·build·QA 로 확인.
- **새 형식** (예: 1:1): `core/formats.py` 에 항목, `core/web/overlay.js`·`styles/motion/engine/motion.js` 에 레이아웃,
  `styles/story/render.py` 에 `_init_<형식>`, 필요하면 `templates/<형식>/`.
- 자세한 순서는 `docs/recipes/narrated.md` 의 "Extending". 공통 규칙은 `core/rules/`, 아티클로 바꿀 때는 `docs/articles/README.md`.

## 8. 알려진 한계
- 캔버스 스타일 렌더는 브라우저로 한 프레임씩 찍어서 느려요 (약 12fps: 42초 가로 영상 약 2분, 10분 영상이면 25분 안팎). `--workers` 로 조절.
- 가로형 차트 예제는 `speedrun_wide` 하나예요. 다른 차트는 1920x1080 으로 다시 배치해야 해요.
- 세로용으로 만든 장면을 가로로 돌리면 무대 위쪽 내용이 왼쪽 위 장 제목과 겹칠 수 있어요 (무대 y 80~440 안에 두세요).
- 이미지·영상 생성은 키트 밖 도구로 해야 해요 (프롬프트는 자동 생성).
- 실사 스톡형: 검색어가 맞아도 엉뚱한 클립(고양이, 알람시계 등)이 나올 수 있어서 `stock_sheet.png` 확인은 꼭 사람이 해야 해요.
  과거 시대·특정 사건은 스톡으로 거의 안 나와요. 호출 한도는 Pexels 시간당 200회·월 2만 회, Pixabay 60초에 100회
  (검색은 7일 캐시라 같은 편을 다시 돌리면 호출 0회). 두 사이트 라이선스 모두 상업적 이용·출처 표기 선택이지만,
  원본 그대로 재판매하거나 등장 인물이 보증하는 것처럼 쓰면 안 돼요. 받은 클립(gen/stock)은 저장소·zip 에 넣지 마세요.
- 교차 게시는 페이로드만 만들어요. 실제 게시는 스케줄러 도구나 config.json `crosspost.command` 로 직접 연결하세요.
- 윈도우·맥은 경로 처리만 맞춰 두었고 실제 실행 테스트는 리눅스에서만 했어요.
