#!/usr/bin/env bash
# Point the old kit path at this repo so routines that `cd /workspace/shorts-studio && python -m studio ...` keep working.
# DRY RUN by default; pass --run to do it. Reversible: rm the symlink and move shorts-studio-v1 back.
#   bash tools/switch_from_shorts_studio.sh [--run] [OLD=/workspace/shorts-studio]
set -euo pipefail
NEW="$(cd "$(dirname "$0")/.." && pwd)"
OLD="${OLD:-/workspace/shorts-studio}"
RUN=0; [ "${1:-}" = "--run" ] && RUN=1
do_() { echo "+ $*"; [ $RUN = 1 ] && "$@" || true; }
[ -L "$OLD" ] && { echo "$OLD is already a symlink -> $(readlink "$OLD")"; exit 0; }
[ -d "$OLD" ] || { echo "no $OLD"; exit 1; }
if pgrep -af "studio (build|tts|music|upload)" >/dev/null; then echo "a studio command is running; try later"; exit 1; fi
[ -f "$NEW/config.json" ] || do_ cp "$OLD/config.json" "$NEW/config.json"
do_ mv "$OLD" "$OLD-v1"
do_ ln -s "$NEW" "$OLD"
# old episodes stay in $OLD-v1/episodes; link them so --from / reruns still find them
[ -e "$NEW/episodes" ] || do_ mkdir -p "$NEW/episodes"
for d in "$OLD-v1"/episodes/*/; do [ -d "$d" ] || continue; n=$(basename "$d"); [ -e "$NEW/episodes/$n" ] || do_ ln -s "$d" "$NEW/episodes/$n"; done
echo "done (run=$RUN). Check: cd $OLD && python -m studio doctor"
