#!/usr/bin/env bash
# Full pipeline after the brief + lines.json + page are written:  bash make.sh <episode_dir> <page.html> <out.mp4>
set -euo pipefail; S="$(cd "$(dirname "$0")" && pwd)"; EP="$1"; PAGE="$2"; OUT="$3"; WIDE="${WIDE:-}"   # WIDE=1 bash make.sh ... for 1920x1080
python3 "$S/tts_lines.py" "$EP"                       # 1 narration first -> tl.json
python3 "$S/envelope.py" "$EP"                         # 2 narration loudness -> env.js (ENV[] @60fps)
node "$S/render.mjs" "$EP" "$PAGE" 30 4 ${WIDE:+--wide}              # 3 frames (cuts read tl.json) + cues.json
python3 "$S/audio.py" "$EP"                           # 4 music + SFX on cues
python3 "$S/mix.py" "$EP"                             # 5 voice >= +16 dB over music (exits 2 if not)
python3 "$S/encode.py" "$EP" "$OUT" --mobile                  # 6 mp4
python3 "$S/stt_check.py" "$OUT" "$EP" || echo "STT CHECK FAILED - fix before showing"
python3 "$S/sharp_qa.py" "$OUT" "$EP" || echo "SHARPNESS QA FAILED"
