# 끊김 없는 한 컷 모션 그래픽 스타터 (16:9, 22초, 루프)

그림 없이도 바로 돌아가요(임시 그림 자동 생성). 전환 7종(파고들기 2번 포함 8번)이 순서대로 나와요.

## 실행
```bash
npm install                      # playwright-core 만 설치 (크롬은 시스템 크롬을 쓰거나 npx playwright install chromium)
npm run dev                      # http://localhost:5180/  스페이스=재생/정지, 슬라이더=탐색, ?t=12.3 = 한 프레임 고정
npm run look                     # 0.5초 간격 절반 크기 점검 프레임 → renders/look/frames
npm run render                   # 최종: 3 서브프레임 모션블러 + mp4 → final/out_1920x1080.mp4
```
크롬 경로는 환경변수 `CHROME_PATH` 로 지정해요(없으면 흔한 위치를 찾아요). 길이·fps 는 `main.js` 의 `D`, `FPS` 하나만 고치면 렌더러가 따라와요
(`index.html` 슬라이더 max 만 같이 고치세요).

## 내 것으로 바꾸는 순서
1. `layers/README.md` 대로 그림을 만들어 넣기 (이름 같게).
2. `main.js` 맨 위쪽의 `HOLE` `HEX` `BULB` 를 내 그림의 구멍·전구 위치로 고치기.
3. `T` (타임라인 숫자표)만 바꿔서 타이밍 맞추기. 전환 코드는 건드릴 필요가 거의 없어요.
4. `python <스킬폴더>/scripts/seam_scan.py renders/scan/frames` 로 이음매 점검 (SKILL.md 의 QA 단계).
