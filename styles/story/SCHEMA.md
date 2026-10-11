# Episode folder & file schema

```
my-episode/
  facts.md            주장별 출처 (직접 작성)
  script.txt          대본 전체 (직접 작성, 한 덩어리)
  metadata.json       제목/상단 타이틀/설명/태그/썸네일 문구 (직접 작성)
  shots.json          샷 리스트 (shots --init 으로 뼈대 생성 -> 작성 -> shots 로 타이밍 계산)
  narration.mp3       tts 가 생성
  alignment.json      tts 가 생성 (ElevenLabs 글자별 타이밍)
  words.json          tts 가 생성 (단어 타이밍)
  subtitles.json/.srt tts 가 생성 (자막 청크)
  gen/PROMPTS.md      shots 가 생성 (이미지/영상 생성기에 넣을 프롬프트)
  gen/01.jpg ...      이미지 생성기로 만든 16:9 스틸 (샷 id 두 자리). png/webp 도 가능
  gen/01.mp4 ...      (선택) video 샷의 image-to-video 클립, 5초 내외
  config.json         (선택) 이 에피소드만의 설정 덮어쓰기
  build/              중간 산출물 (mix.wav, video_only.mp4 ...)
  out/<폴더명>.mp4    최종 영상,  out/thumb.png,  out/frames/contact.png,  out/qa.json, out/upload-result.json
```

## metadata.json
| 키 | 설명 |
|---|---|
| title | 유튜브 제목 (100자 이내, `#Shorts` 포함). 공식: "[물건] 왜 ~일까? (스테이크)" |
| video_title_lines | 화면 상단 고정 2줄. `<y>...</y>` = 노란색 (여러 단어 가능) |
| subtitle_keywords | 자막에서 노란색으로 강조할 단어 (부분 일치) |
| thumbnail | top / big / bottom1 / bottom2 / shot(배경으로 쓸 샷 id, 기본 1) |
| description, tags, categoryId(27=교육), defaultLanguage, defaultAudioLanguage, containsSyntheticMedia | 업로드용 |

## shots.json
```json
{
 "style_suffix": "Cinematic, photorealistic, ... no text, no logos, 16:9.",
 "subtitle_keywords": [],
 "shots": [
  {"id": 1, "type": "video", "line": "약 뚜껑을 열면, 은박 막이 붙어 있죠.", "overlay": "지금, 약병 뚜껑 아래",
   "prompt": "Extreme close-up of ...", "motion_prompt": "The cap twists off ...",
   "move": "", "flash": false, "reveal": false, "shake": false}
 ],
 "sound": {"seed": 7, "events": [{"kind": "room", "from": 1, "to": 2}, {"kind": "reveal", "at": 12}]}
}
```
- `line`: 이 샷에서 말하는 **대본의 정확한 연속 단어들** (구두점 포함). 모든 샷의 line 을 이으면 script.txt 와 같아야 함.
- `type`: `image` (켄번즈) / `video` (gen/NN.mp4 클립이 있으면 사용, 없으면 강한 푸시인)
- `overlay`: 화면 하단의 짧은 캡션 (장소·연도·숫자)
- `move` (image 샷, 선택): right / left / up / down / in / out. 비우면 자동 순환
- `flash`: 컷 시작에 흰 플래시 (충격/반전 1~2회만)
- `reveal`: 자동 사운드 플랜에서 반전 히트 위치
- `file` / `clip` (선택): 기본값 gen/NN.jpg / gen/NN.mp4
- `start`/`end`/`speech_*` 는 `shots` 명령이 채움 (직접 쓰지 않음)

## sound.events
- 배경(구간): `{"kind": K, "from": 샷id, "to": 샷id}` 또는 `{"start": 초, "end": 초}`
  room, traffic, birds, rain, wind, hum, buzz, ticks, heartbeat, siren, drone, tension_pad, sad_pad, cold_pad, piano, ending
- 효과(순간): `{"kind": K, "at": 샷id, "offset": 초}` 또는 `{"time": 초}`
  clicks, crinkle, shimmer, bell, boom, thud, whoosh, pluck_question, reveal(라이저→정적→큰 히트), chime
- 모든 이벤트에 `"gain"` (기본 1.0)
- sound 블록이 없으면 자동 플랜: room → drone/heartbeat → 질문 pluck → reveal → piano → sad_pad → ending(뮤직박스) → chime
