#!/usr/bin/env bash
# Film pipeline after lines.json + the page exist.
# usage: bash make.sh <episode_dir> <page.html> <out.mp4>
#        WIDE=1 bash make.sh ...     # 1920x1080
#        STILLS=0,90,300 bash make.sh ...   # only those frames, then stop (no audio)
set -euo pipefail
S="$(cd "$(dirname "$0")" && pwd)"
VM="$(cd "$S/../../vector-motion/scripts" && pwd)"
EP="$1"; PAGE="$2"; OUT="${3:-}"
if [[ ! -d "$EP" || -z "$PAGE" ]]; then
  echo "usage: bash make.sh <episode_dir> <page.html> <out.mp4>" >&2
  exit 1
fi
if [[ ! -f "$VM/tts_lines.py" ]]; then
  echo "vector-motion scripts not found at $VM (keep the whole video-studio repo next to this skill)" >&2
  exit 1
fi

if [[ -f "$EP/lines.json" ]]; then
  python3 "$VM/tts_lines.py" "$EP"
else
  echo "no lines.json — expecting the page to already expose duration (META / words.js)"
fi

# render.mjs writes cues.json from META.cues; optional tl.js so templates can read TL
if [[ -f "$EP/tl.json" && ! -f "$EP/tl.js" ]]; then
  python3 - "$EP/tl.json" "$EP/tl.js" <<'PY'
import json,sys
j=json.load(open(sys.argv[1],encoding='utf-8'))
open(sys.argv[2],'w',encoding='utf-8').write('window.TL='+json.dumps(j,ensure_ascii=False)+';\n')
PY
fi

FRAMES="${STILLS:-}"
if [[ -n "$FRAMES" ]]; then
  node "$S/render.mjs" "$EP" "$PAGE" 30 4 --frames "$FRAMES" ${WIDE:+--wide}
  echo "stills only ($FRAMES) — not encoding"
  exit 0
fi

node "$S/render.mjs" "$EP" "$PAGE" 30 4 ${WIDE:+--wide}
python3 "$VM/audio.py" "$EP"
python3 "$VM/mix.py" "$EP"
if [[ -z "$OUT" ]]; then
  echo "frames + mix ready; pass an out.mp4 path to encode" >&2
  exit 0
fi
python3 "$VM/encode.py" "$EP" "$OUT" --mobile
if [[ -f "$VM/stt_check.py" ]]; then
  python3 "$VM/stt_check.py" "$OUT" "$EP" || echo "STT CHECK FAILED - fix before showing"
fi
echo "preview: ${OUT%.mp4}_m720.mp4"
