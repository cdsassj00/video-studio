---
name: seamless-transition-motion
description: >-
  Use this when the user wants a "버터처럼 부드러운 화면 전환" motion graphic made as HTML code, not AI video:
  one continuous camera over painted stills, no cuts. Push-in through a screen/window, tilt-up, cloud cover,
  panel wipe with motion blur, foam/white cover, shape-match (white circle becomes a lamp), loop back to the start.
  16:9 starter (Canvas 2D + Playwright frame render + ffmpeg). Triggers: "끊김 없는 전환", "화면 속으로 들어가는
  전환", "컷 없이 이어지는 모션그래픽", "인터스텔라 같은 전환", "HTML로 영상", "seamless transition".
---
# 끊김 없는 전환 모션 그래픽 (Seamless transition motion)

> video-studio 저장소 안에서는 `skills/start-here/SKILL.md` 가 입구예요. 이 스킬은 거기서 "끊김 없는 전환 모션그래픽"을
> 고르면 오는 곳이에요. 혼자 써도 돼요(이 폴더만 복사하면 됨, 아래 경로는 이 폴더 기준).
> 자매 스킬: `illustration-3d-motion` (같은 "그림 + 코드 카메라" 방식, 3D 빛·입자·나레이션 쇼츠용).
> 이 스킬은 **전환 기법**에 집중해요: 나레이션 없이, 컷 없이, 장면에서 장면으로 카메라가 계속 파고들어 가요.

**무엇을 만드나요:** 30~40초 16:9 영상 한 편. 정지 일러스트 6~8장을 깔아 두고, 카메라 움직임과 전환은 전부 코드가 만들어요.
AI 영상 생성은 쓰지 않아요. 모든 프레임이 시간 `t` 의 순수 함수 `renderAt(t)` 라서, 같은 `t` 는 항상 같은 그림이에요.
(실제 사례: 종이비행기 36초 — 책상 → 노트북 화면 속 도시 → 구름 → 우주정거장 → 창문 → 물의 행성 → 파도 거품 → 램프 → 책상으로 복귀.)

## 폴더
```
seamless-transition-motion/
  SKILL.md                        이 문서 (전체 방법)
  references/transition-catalog.md 전환 7종 + 보조 연출: 언제 쓰고, 어떻게 코딩하고, 숫자는 얼마인지
  references/qa-lessons.md         실제로 겪은 문제 6가지와 고치는 법·확인 방법
  references/butter-motion-main.js 사례 원본 코드(36초 종이비행기, 읽기용: 그림 8장이 있어야 실행)
  references/butter-motion-prep.py 사례의 그림 후처리(크로마키·누끼)
  templates/starter/              바로 돌아가는 16:9 스타터 (그림 없이도 임시 그림으로 22초 루프가 나와요)
  scripts/prep_layers.py          raw 그림 → 구멍 뚫기(chroma)/누끼(cut)/일반(plain)
  scripts/contact_sheet.py        점검 프레임 → 컨택트 시트 한 장
  scripts/seam_scan.py            프레임 차이로 이음매가 튀는 곳 찾기
```

## 필요한 것
Node 18+, ffmpeg, Python 3.10+ (`pip install pillow numpy`, 누끼만 `rembg`), `npm install`(playwright-core),
크롬(시스템 크롬 또는 `npx playwright install chromium`). 그림 생성은 `illustration-3d-motion/scripts/gen_image.py`
(OpenRouter, 키는 환경변수 `OPENROUTER_API_KEY`, 채팅에 붙이지 마세요). 유료 API는 그림 8장 정도만 써요.
렌더는 GPU 없이 약 0.13초/프레임(6 워커, 1080p, 모션블러 3) → 36초 영상이 약 2.5분.

## 방법 (순서대로)

### 1. 전환 사슬부터 짜기 (코드 전에 10분)
"장면 A → 전환 → 장면 B …" 를 한 줄로 쓰고, 각 이음매에 `references/transition-catalog.md` 의 전환을 하나씩 붙여요.
- **전환마다 모양이 달라야 해요.** 같은 전환을 두 번 연속 쓰지 마세요(파고들기 → 파고들기 금지, 사이에 덮기·와이프를 끼우기).
- **모든 장면은 다음 장면으로 들어가는 "입구"를 그림 안에 갖고 있어야 해요:** 모니터 화면, 창문, 구멍, 구름, 흰빛.
- **마지막 장면은 첫 장면으로 돌아가요**(루프). 시작 구도와 끝 구도를 같은 숫자로 맞춰요.
- 주인공(종이비행기 같은 것)이 있으면 장면을 가로질러 이어주는 실이 돼요. 없어도 돼요.
- 장면당 3~5초, 전환당 1~2.5초. 36초 안에 장면 8개가 한계예요.

### 2. 그림 만들기 — 입구 처리가 핵심
2752x1536 이상(16:9 2K 원본)으로 생성해요. **업스케일 금지**(파고들 때 흐려져요).
- **입구가 있는 장면(방, 우주선 내부):** 입구(모니터 화면, 창문) 자리를 **순수 초록 #00ff00 으로 칠한 그림**으로 요청 → `prep_layers.py chroma` 가
  투명 구멍으로 바꾸고 구멍 위치(bbox)를 출력해요 → `main.js` 의 `HOLE`/`HEX` 에 적어요.
- **구름·우주정거장·파도처럼 겹쳐 올릴 것:** "isolated on a pure white background" 로 생성 → `prep_layers.py cut` 으로 누끼.
- **배경 장면(도시, 바다, 우주):** 그냥 그려서 `plain` 으로 jpg 변환.
- 프롬프트마다 "no text, no people's faces" 와 화풍·팔레트를 같게 적어서 한 세트로 보이게 해요.
- 그림 파일은 `layers/` 에, 원본은 `raw/` 에. 큰 파일은 git 에 넣지 않아요(스타터 `.gitignore` 참고).

### 3. 스타터 복사해서 맞추기
```
cp -r templates/starter ~/my-piece && cd ~/my-piece && npm install
npm run dev          # 브라우저 미리보기 (그림 없어도 임시 그림으로 돌아가요)
```
1. `layers/` 에 그림을 넣는다 (이름은 `layers/README.md`).
2. `main.js` 위쪽 `HOLE` `HEX` `BULB` 를 내 그림에 맞게 고친다.
3. `T` (타임라인 숫자표) 의 초 단위 숫자만 고쳐서 타이밍을 맞춘다. `D`(전체 길이)와 `index.html` 슬라이더 max 도 같이.
4. 새 장면을 넣을 땐 `draw<이름>(t)` 하나와 `renderAt` 의 장면 선택 줄 하나만 늘리면 돼요.
   **장면 교체는 항상 "완전히 가려졌을 때"** 만 일어나게 조건을 써요(구멍이 화면을 덮음 / 패널이 가운데 / 흰색 100%).

### 4. 점검 → 렌더 → QA
```
npm run look                                   # 0.5초 간격 절반 크기 → renders/look/frames
python <스킬폴더>/scripts/contact_sheet.py renders/look/frames sheet.jpg   # 눈으로 한 번에 확인
node render.mjs --scale 0.25 --tag scan --workers 6 --blur 1       # 전 프레임 작게
python <스킬폴더>/scripts/seam_scan.py renders/scan/frames                 # 이음매 점검 (수치)
npm run render                                 # 최종 (모션블러 3, mp4)
```
`references/qa-lessons.md` 의 체크리스트를 **렌더 전에** 훑고, 특히 구멍이 화면을 덮는 순간·흰색 100% 순간·루프 이음매를
프레임 단위로 눈으로 봐요(`--times 5.0,5.03` 처럼 앞뒤 두 장을 뽑아 비교). 최종 mp4 는 **실제 프레임을 캡처해서**
재생바·글자 잘림·깨진 가장자리가 없는지 확인한 뒤에 사용자에게 보여요.

### 5. 그 뒤 (선택)
무음이에요. 음악·효과음·나레이션은 `illustration-3d-motion` 의 `tts.py`/`music_gen.py`/`mix.py` 를 그대로 쓰면 돼요.
세로(9:16) 쇼츠는 아직 안 해봤어요: 그림을 1536x2752 로 만들고 `?w=1080&h=1920` 로 열면 `camMap` 은 그대로 맞지만
`render.mjs` 의 해상도 계산과 `cover169`(16:9 고정)를 9:16 으로 바꿔야 해요.

## 규칙
- 업로드·게시는 사용자 OK 후에만. 키 값은 채팅·로그·저장소에 쓰지 않아요.
- 인터스텔라 같은 기존 작품의 장면을 베끼지 않아요. **기법만** 가져오고 이야기·그림은 새로 만들어요.
- 이 스킬로 만든 결과물에 "AI 영상 생성"이라고 쓰지 마세요: 그림은 AI 일러스트, 움직임은 코드예요.

## 알려진 한계
- 그림이 정지 일러스트라서 정거장 고리가 실제로 돌지 않는 것처럼 "그림 안의 움직임"은 없어요(필요하면 별도 레이어로 분리해 코드로 돌리기).
- 구멍이 작거나 16:9 가 아니면 구멍이 화면을 덮을 때까지의 줌이 커져요(사례는 3.7~4.7배). 줌이 클수록 바깥 그림이 확대돼 흐려질 수 있어요 — `camMap(...).s` 로 확인(qa-lessons ⑥).
- 램프로 바뀌는 구간처럼 큰 흰 원이 줄어드는 곳은 그림이 잠깐 흐리게 보일 수 있어요(글로우가 크기 때문). 흰 원 반경·글로우 알파를 줄이세요.
