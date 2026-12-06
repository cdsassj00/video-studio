# Papercraft Shorts (video-studio)

Pop-up paper diorama videos in the look taught by [xikhar/papercraft](https://github.com/xikhar/papercraft) 0.7.0 (MIT, Copyright (c) 2026 Shikhar). The vendored skill lives at `skills/papercraft/` (`LICENSE`, `ATTRIBUTION.md`).

## When

The user wants a handmade pop-up book / paper diorama (팝업, 페이퍼크래프트, 종이 디오라마). start-here Q3 option 10 routes here.

## Steps

Follow `skills/papercraft/VIDEO_STUDIO.md` and the upstream `SKILL.md`:

1. Paper spec (section 3), authored for 9:16 unless they asked for 16:9.
2. `assets/templates/popup-3d/` harness + your own `scene.js`. Prove one test card first.
3. Three direction stills with `scripts/capture.py … shot:time=… --size reel`.
4. Full clip with `capture.py … clip:timeline=… --size reel --verify-frames 4` (no `--audio` for Work by AX Shorts unless they asked for paper sound).
5. Mix channel narration + real BGM (fade-out, ducking, −14 LUFS). No SFX unless asked.
6. QA + `_m720` preview. Uploads stay private until the user says otherwise.

Do not auto-install pip or Playwright. Image generation only when asked. Episode outputs stay in `episodes/<name>/`, not inside the skill.
