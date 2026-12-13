#!/usr/bin/env bash
# Mux music onto the silent render, trimmed to the video length with a short fade-out.
# Usage: mux.sh video.mp4 music.(m4a|mp3|wav) out.mp4 [duration=39.2] [fade=0.6]
set -euo pipefail
V=$1; A=$2; O=$3
DUR=${4:-$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$V")}
FD=${5:-0.6}
ST=$(awk -v d="$DUR" -v f="$FD" 'BEGIN{printf "%.3f", d-f}')
ffmpeg -y -loglevel error -i "$V" -i "$A" -map 0:v -map 1:a -c:v copy \
  -af "atrim=0:$DUR,afade=t=out:st=$ST:d=$FD" -c:a aac -b:a 192k -t "$DUR" "$O"
echo "wrote $O"
