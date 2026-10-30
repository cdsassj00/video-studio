#!/usr/bin/env bash
# Full pipeline after the brief + lines.json + page are written:  bash make.sh <episode_dir> <page.html> <out.mp4>
set -euo pipefail; S="$(cd "$(dirname "$0")" && pwd)"; EP="$1"; PAGE="$2"; OUT="$3"
python3 "$S/tts_lines.py" "$EP"                       # 1 narration first -> tl.json
node "$S/render.mjs" "$EP" "$PAGE" 30 4               # 3 frames (cuts read tl.json) + cues.json
python3 "$S/audio.py" "$EP"                           # 4 music + SFX on cues
python3 "$S/mix.py" "$EP"                             # 5 voice >= +14 dB over music
python3 "$S/encode.py" "$EP" "$OUT"                   # 6 mp4
python3 "$S/stt_check.py" "$OUT" "$EP" || echo "STT CHECK FAILED - fix before showing"
python3 "$S/sharp_qa.py" "$OUT" "$EP" || echo "SHARPNESS QA FAILED"
