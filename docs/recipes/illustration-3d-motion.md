# 일러스트+3D 아트 모션 (illustration-3d-motion)

전체 절차는 `skills/illustration-3d-motion/SKILL.md` 에 있어요. 짧게 정리하면:

1. 이야기·샷 리스트: `references/story-and-shots.md` 를 채워요. 2초 안에 질문 훅, 은유 하나, 히어로 순간 하나, 마지막 한 줄 시사점.
2. 그림 레이어: `scripts/gen_image.py` 로 2K 원본 해상도로 만들어요 (업스케일 금지). 잘라낼 것은 흰 배경으로.
3. 자르기·준비: `assets.json` 을 쓰고 `scripts/prep_assets.py` 를 돌려요 (rembg / 흰색→투명, 폰트 서브셋, data URI 인라인).
4. 나레이션 먼저: `scripts/tts.py` 로 한 번에 녹음해요 (문장 이어 붙이기 금지). words.json 이 타임라인의 시계예요.
5. 장면: `templates/starter/index.html` 을 복사해 고쳐요. 모든 프레임은 t의 순수 함수예요. 고칠 때마다 `scripts/check.mjs`.
6. 미리보기 시트(`--scale 0.5 --step 30`) → 번호 매긴 비평 → 수정 → 전체 렌더 `scripts/render.mjs`.
7. 소리: `music_gen.py`, `sfx_gen.py`, `mix.py` (음악 덕킹·끝 3초 페이드아웃, 효과음 1프레임 뒤, −14 LUFS).
8. QA: `qa_check.py`, `frame_check.py --white`, `python -m studio scenecheck --strict scenes.js`, 비평 8점 이상.
