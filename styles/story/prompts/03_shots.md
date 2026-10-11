# 프롬프트 3: 샷 리스트 + 이미지/모션 프롬프트 (shots.json)

아래 대본과 단어 타이밍(문장별 시작-끝 초)을 보고 shots.json 의 "shots" 배열을 JSON 으로 만들어라.

## 규칙
- 12~16샷. 각 샷의 "line" 은 대본의 **정확한 연속 단어들** (구두점 포함, 한 글자도 바꾸지 말 것). 모든 line 을 이으면 대본 전체.
- 한 샷은 2~5초. 긴 문장은 쉼표에서 두 샷으로 나눈다.
- 샷 1 = 그 물건의 익스트림 클로즈업 (현재 시점), type "video".
- type "video" 는 4~5개: 오프닝 물건, 충격 순간, 반전 물건, 엔딩 직전. 나머지 "image".
- "overlay": 화면 하단 짧은 캡션 (장소·연도·숫자, 15자 내외). 예: "1982년 9월 · 미국 시카고"
- "prompt": 영어. 장면 묘사만 (피사체·장소·시대·빛·분위기). 끝에 붙는 공통 스타일은 style_suffix 에 둔다.
  금지: 유혈, 시신, 실존 인물 얼굴, 글자/간판/로고/브랜드명, 항공사 도장. 사람은 뒷모습·손·흐림·화면 밖으로.
  시대 고증: "early-1980s ..." 처럼 시대를 명시. 현재 장면은 "modern-day".
- "motion_prompt" (video 샷만): 영어, 5초 image-to-video 움직임 한 문장 (카메라 + 피사체 움직임).
- 반전 샷에 "reveal": true, 충격/반전 컷 1~2개에 "flash": true.
- 이미지 샷에 "move" 를 다양하게: right/left/up/down/in/out.

## 사운드 (선택) — "sound": {"seed": 1, "events": [...]}
배경: room, traffic, birds, rain, wind, hum, buzz, ticks, heartbeat, siren, drone, tension_pad, sad_pad, cold_pad, piano, ending  ({"kind","from","to"} 샷 id)
효과: clicks, crinkle, shimmer, bell, boom, thud, whoosh, pluck_question, reveal, chime  ({"kind","at","offset"})
원칙: 오프닝은 물건 소리(clicks/crinkle/shimmer), 사건은 drone/heartbeat/siren, 질문엔 pluck_question,
반전 샷에 reveal(라이저→정적→히트), 그 뒤 piano, 비용·여운엔 sad_pad/cold_pad, 마지막 두 샷 ending + 마지막 샷 chime.

대본:
{{script.txt}}
문장 타이밍 (tts 출력):
{{timing}}
