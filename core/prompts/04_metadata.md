# 프롬프트 4: metadata.json (제목·설명·태그·썸네일 문구)

아래 대본과 facts.md 로 metadata.json 을 만들어라 (templates/SCHEMA.md 형식).
- title: "[물건] ~하면, 왜 ~일까? (짧은 스테이크) #Shorts" — 고유명사·연도 금지, 답 금지, 100자 이내
- title_alternatives: 2개
- video_title_lines: 1줄 = 물건/상황, 2줄 = "<y>왜 ~일까?</y>" (노란색)
- subtitle_keywords: 자막 강조 단어 10~14개 (숫자, 핵심 명사, 반전 단어)
- thumbnail: top / big(<y>짧은 질문</y>) / bottom1 / bottom2(<y>마지막 문장 핵심</y>)
- description: 1) 질문 다시 묻기 2) 실화 요약 4~6줄 (숫자·연도 OK) 3) 행동 줄 4) 출처 목록 5) "※ 영상 속 이미지와 영상은 AI로 생성한 재현 장면이며 실제 기록 영상이 아닙니다." 6) 해시태그 (#Shorts 포함)
  쇼핑 상품을 태그할 영상이면 설명 첫 줄에 "이 영상에는 유료 광고(쇼핑 제휴)가 포함되어 있습니다." 같은 고지.
- tags 10~12개, categoryId "27", defaultLanguage/defaultAudioLanguage "ko", containsSyntheticMedia true
