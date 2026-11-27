#!/usr/bin/env bash
# One-shot pipeline after the piece, narration, music and SFX exist.
#   PIECE=pieces/my-piece MUSIC=bgm.mp3 SFX=sfx OUT=final/my.mp4 bash scripts/make.sh
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); P=$(cd "$PIECE" && pwd); WORKERS=${WORKERS:-6}
[ -d "$HERE/node_modules/playwright" ] || (cd "$HERE" && npm install && npx playwright install chromium)
python3 "$HERE/prep_assets.py" "$P"
node "$HERE/check.mjs" "$P" 0 5 10 20 30 40
node "$HERE/render.mjs" "$P" --fmt vt --workers "$WORKERS" --tag final
mkdir -p "$(dirname "$OUT")"
python3 "$HERE/mix.py" "$P" --video "$P/out/vt_final/$(basename "$P")_vt_silent.mp4" --music "$MUSIC" --sfx "$SFX" --out "$OUT"
python3 "$HERE/qa_check.py" "$OUT"
bash "$HERE/sheet.sh" "$OUT" "$(dirname "$OUT")/review"
