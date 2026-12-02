#!/usr/bin/env bash
# Supercomputer JOIN (one machine). <source.mp4> may be a Drive file id (fetched with DRIVE_UPLOAD_URL/SECRET).
# Supercomputer JOIN: parts → one video → sound pass → brand's Drive. No improvising:
#   bash tools/ysa_edit_join.sh <compId> <source.mp4|driveId> <PARTS_DIR> "<Drive folder>" "<file name>.mp4" <OUT_DIR> [expected parts] [cues.json]
# compId's folder holds cues.json; music = Mixkit 525 (downloaded at run time, never bundled). Needs DRIVE_UPLOAD_URL/SECRET.
# Writes OUT_DIR/result.json {driveId, link, seconds, lufs, peak} and OUT_DIR/sheet.jpg (one frame a second, to LOOK at).
set -euo pipefail
KIT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$KIT"
ID="$1"; SRC="$2"; PARTS="$(readlink -f "$3")"; FOLDER="$4"; NAME="$5"; OUT="$(mkdir -p "$6" && cd "$6" && pwd)"; EXPECT="${7:-0}"; CUESARG="${8:-}"
fail() { echo "[join] FAILED: $*" >&2; exit 1; }

W="$(mktemp -d)"; trap 'rm -rf "$W"' EXIT
# the source: a path, else the copy the machine was handed ($IN_DIR/source.mp4), else the share link, else the Drive script
if [ ! -f "$SRC" ]; then
  if [ -n "${IN_DIR:-}" ] && ffprobe -v error "$IN_DIR/source.mp4" >/dev/null 2>&1; then SRC="$IN_DIR/source.mp4"
  elif [ -n "${DRIVE_UPLOAD_URL:-}" ]; then python3 tools/drive_fetch.py "$SRC" "$W/source.mp4" >/dev/null || fail "drive_fetch $SRC"; SRC="$W/source.mp4"
  else curl -sSL -m 600 -o "$W/source.mp4" "https://drive.usercontent.google.com/download?id=$SRC&export=download&confirm=t" && ffprobe -v error "$W/source.mp4" >/dev/null 2>&1 || fail "source $SRC: no Drive access on this machine (DRIVE_UPLOAD_URL not set) and the share link didn't download"; SRC="$W/source.mp4"; fi
fi; SRC="$(readlink -f "$SRC")"
CUES=src/compositions/gifter/cues.json
if [ -n "$CUESARG" ]; then CUES="$(readlink -f "$CUESARG")"; [ -f "$CUES" ] || CUES="$(find "$PARTS" -name "$(basename "$CUESARG")" | head -1)"; [ -f "$CUES" ] || fail "cues not found: $CUESARG"; fi
# a plan.json carrying its own "cues" (from the planner) works as the cues file
python3 -c "import json,sys;d=json.load(open(sys.argv[1]));json.dump(d.get('cues', []) if isinstance(d,dict) else d,open(sys.argv[2],'w'))" "$CUES" "$W/cues.json" || fail "cues unreadable"; CUES="$W/cues.json"
find "$PARTS" -name 'part_*.mp4' -printf '%f %p\n' | sort | cut -d' ' -f2- | awk '{print "file \x27"$0"\x27"}' > "$W/list.txt"
[ -s "$W/list.txt" ] || fail "no parts in $PARTS"; NP=$(wc -l < "$W/list.txt"); echo "[join] $NP parts"
[ "$EXPECT" = 0 ] || [ "$NP" = "$EXPECT" ] || fail "expected $EXPECT parts, found $NP: $(find "$PARTS" -name 'part_*.mp4' -printf '%f ')"
ffmpeg -v error -y -f concat -safe 0 -i "$W/list.txt" -c copy "$W/silent.mp4" || fail "concat"
curl -sSLf -o "$W/music.mp3" "https://assets.mixkit.co/music/525/525.mp3" || fail "music download"
python3 tools/edit_mix.py --video "$W/silent.mp4" --voice "$SRC" --music "$W/music.mp3" --cues "$CUES" --out "$W/$NAME" || fail "sound pass"
python3 -c "
import cv2,numpy as np,sys
cap=cv2.VideoCapture(sys.argv[1]);T=[]
for t in np.arange(0.3,62.3,1.0):
  cap.set(cv2.CAP_PROP_POS_MSEC,t*1000);ok,im=cap.read()
  if ok: im=cv2.resize(im,(216,384));cv2.putText(im,f'{t:.0f}s',(5,20),0,.6,(0,255,255),2);T.append(im)
while len(T)%13: T.append(np.zeros_like(T[0]))
cv2.imwrite(sys.argv[2],np.vstack([np.hstack(T[i:i+13]) for i in range(0,len(T),13)]),[cv2.IMWRITE_JPEG_QUALITY,80])" "$W/$NAME" "$OUT/sheet.jpg" || echo "[join] (no contact sheet: opencv missing)"
UP="$(python3 tools/drive_upload.py put "$FOLDER" "$W/$NAME" 2>&1 | grep -oE 'file/d/[A-Za-z0-9_-]+' | head -1 | cut -d/ -f3)" || true
[ -n "$UP" ] || fail "Drive upload"
python3 - "$W/$NAME" "$UP" "$OUT/result.json" <<'PY'
import json, re, subprocess, sys
f, up, out = sys.argv[1:4]
r = subprocess.run(["ffmpeg", "-i", f, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
d = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], capture_output=True, text=True).stdout)
I = re.findall(r"I:\s+(-?[\d.]+) LUFS", r); P = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", r)
json.dump({"driveId": up, "link": f"https://drive.google.com/file/d/{up}/view", "seconds": round(d, 2), "lufs": float(I[-1]) if I else None, "peak": float(P[-1]) if P else None}, open(out, "w"))
print(open(out).read())
PY
