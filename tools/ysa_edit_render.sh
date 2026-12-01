#!/usr/bin/env bash
# Supercomputer RENDER (one of N machines): this machine's slice of a real-footage edit. No improvising:
#   bash tools/ysa_edit_render.sh <compId> <source.mp4|driveId> <K 1..N> <N> <OUT_DIR> [plan.json]
# plan.json (auto-edit only) = the scene plan from the planner; copied to src/compositions/auto/plan.json before the build.
# Writes OUT_DIR/part_KK.mp4 (silent). Join on one machine with tools/ysa_edit_join.sh.
set -euo pipefail
KIT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$KIT"
ID="$1"; SRC="$2"; K="$3"; N="$4"; OUT="$(mkdir -p "$5" && cd "$5" && pwd)"; PLAN="${6:-}"
fail() { echo "[render $K/$N] FAILED: $*" >&2; exit 1; }
T0=$(date +%s); log() { echo "[render $K/$N +$(( $(date +%s) - T0 ))s] $*"; }
command -v ffmpeg >/dev/null || fail "ffmpeg missing"
if [ -n "$PLAN" ]; then [ -f "$PLAN" ] || fail "plan not found: $PLAN"; cp "$PLAN" src/compositions/auto/plan.json; fi
if [ ! -f "$SRC" ]; then python3 tools/drive_fetch.py "$SRC" "$KIT/source.mp4" >/dev/null || fail "drive_fetch $SRC"; SRC="$KIT/source.mp4"; fi; SRC="$(readlink -f "$SRC")"
ffprobe -v error "$SRC" >/dev/null || fail "source unreadable: $SRC"
log "npm ci"; npm ci --no-audit --no-fund --loglevel error >/dev/null 2>&1 || npm install --no-audit --no-fund --loglevel error >/dev/null || fail "npm install"
node -e "require('playwright')" 2>/dev/null || { log "installing playwright"; npm i --no-save --no-audit --no-fund --loglevel error playwright@1.63.0 >/dev/null || fail "playwright"; }
node -e "require('playwright').chromium.launch().then(b=>b.close())" 2>/dev/null || { log "installing chromium"; npx playwright install chromium >/dev/null 2>&1 || npx playwright install --with-deps chromium >/dev/null 2>&1 || fail "chromium"; }
# only THIS slice's frames (whole video = ~330 MB of JPEGs; machines have little disk / tiny /dev/shm)
R="$(node tools/shoot_edit.mjs "$ID" "$KIT" /tmp/x.mp4 --slice "$K/$N" --range 2>/dev/null | grep '^RANGE' | tail -1)"; [ -n "$R" ] || fail "range"
F0=$(echo "$R" | cut -d' ' -f2); F1=$(echo "$R" | cut -d' ' -f3)
TOT=$(ffprobe -v error -select_streams v:0 -count_packets -show_entries stream=nb_read_packets -of csv=p=0 "$SRC")
LO=$(( F0 + 1 > TOT ? TOT : F0 + 1 )); HI=$(( F1 + 2 > TOT ? TOT : F1 + 2 ))
FR="$(mktemp -d "$KIT/frames.XXXX")"; trap 'rm -rf "$FR"' EXIT
log "frames $LO..$HI of $TOT (df: $(df -h "$KIT" | tail -1 | awk '{print $4}') free)"
ffmpeg -v error -i "$SRC" -vf "select='between(n\,$((LO-1))\,$((HI-1)))'" -vsync 0 -q:v 3 -start_number "$LO" "$FR/%04d.jpg" || fail "frame extract"
# a slice that runs past the footage (end card) asks for frames the video doesn't have: repeat the last real frame,
# else the page waits for an image that never loads (the Dec 1 hang on the last machine)
LAST="$(ls "$FR" | sort | tail -1)"; [ -n "$LAST" ] || fail "no frames extracted"
for ((i=LO; i<=F1+2; i++)); do f="$FR/$(printf %04d "$i").jpg"; [ -f "$f" ] || cp "$FR/$LAST" "$f"; done
W=$(nproc); [ "$W" -gt 8 ] && W=8
log "render with $W workers"
node tools/shoot_edit.mjs "$ID" "$FR" "$OUT/part_$(printf %02d "$K").mp4" --slice "$K/$N" --workers "$W" --nobuild 2>&1 | grep -v "^frame " || true
[ -s "$OUT/part_$(printf %02d "$K").mp4" ] || fail "no part written"
[ "$K" = 1 ] && [ -f "${KIT_TAR:-}" ] && cp "$KIT_TAR" "$OUT/kit.tar.gz"
[ "$K" = 1 ] && [ -n "$PLAN" ] && cp "$PLAN" "$OUT/plan.json"   # the join needs the plan too (cues come with it)   # the join only sees machine outputs: hand it the kit
log "done $(du -h "$OUT/part_$(printf %02d "$K").mp4" | cut -f1)"
