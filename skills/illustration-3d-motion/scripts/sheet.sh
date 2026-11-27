#!/usr/bin/env bash
# Contact sheet + named stills for critique.  sheet.sh <video.mp4> <out-dir> [every_seconds=1]
set -e; V=$1; O=$2; E=${3:-1}; mkdir -p "$O"
ffmpeg -v error -y -i "$V" -vf "fps=1/$E,scale=216:384,tile=10x6" -frames:v 1 "$O/sheet.png"
echo "wrote $O/sheet.png (one tile per $E s). Open it, then pull full-size stills with:"
echo "  ffmpeg -ss <t> -i $V -frames:v 1 $O/still_<t>.png"
