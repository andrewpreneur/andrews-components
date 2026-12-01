#!/usr/bin/env python3
"""Sound pass for a finished edit: voice + music bed (ducked under the voice) + one real SFX per cue, mastered to
-14 LUFS / true peak <= -1.5 dB, muxed onto the silent picture.
  python3 tools/edit_mix.py --video silent.mp4 --voice voice_source.mp4 --music bed.mp3 --cues cues.json --out final.mp4
cues.json = [{"t": 0.0, "sfx": "impact/fs-177242-cinematic-impact.ogg", "db": -10, "end": false}, ...]
  sfx paths are relative to .claude/skills/sound-effects/sfx/ (CC0 library). "end": true = the sound ENDS at t (risers).
"""
import argparse, json, subprocess
from pathlib import Path
_HERE = Path(__file__).resolve()
SFX = next((d for d in (_HERE.parent / "sound/sfx", _HERE.parents[1] / ".claude/skills/sound-effects/sfx") if d.exists()), _HERE.parent / "sound/sfx")

def dur(p):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)], capture_output=True, text=True).stdout)

def main():
    ap = argparse.ArgumentParser(); [ap.add_argument(k, required=True) for k in ("--video", "--voice", "--music", "--cues", "--out")]
    ap.add_argument("--music-db", type=float, default=-17); ap.add_argument("--sfx-db", type=float, default=-6, help="added to every cue (Andrew, Dec 1: effects 50%% quieter = -6 dB)"); ap.add_argument("--voice-db", type=float, default=0)
    a = ap.parse_args(); cues = json.loads(Path(a.cues).read_text()); D = dur(a.video)
    ins = ["-i", a.video, "-i", a.voice, "-stream_loop", "-1", "-i", a.music]; fl = []
    fl.append(f"[1:a]aformat=sample_rates=48000:channel_layouts=stereo,volume={a.voice_db}dB,apad,atrim=0:{D}[vo]")
    fl.append("[vo]asplit=2[v1][v2]")
    fl.append(f"[2:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:{D},volume={a.music_db}dB,afade=t=in:d=0.6,afade=t=out:st={D-2.2}:d=2.2[mu]")
    fl.append("[mu][v2]sidechaincompress=threshold=0.04:ratio=6:attack=20:release=350[duck]")
    labels = ["[v1]", "[duck]"]
    for i, c in enumerate(cues):
        f = SFX / c["sfx"]; ins += ["-i", str(f)]; k = 3 + i
        t = c["t"] - (dur(f) if c.get("end") else 0) - c.get("lead", 0.03)
        ms = max(0, int(t * 1000))
        fl.append(f"[{k}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume={c.get('db', -8) + a.sfx_db}dB,adelay={ms}|{ms},apad,atrim=0:{D}[s{i}]"); labels.append(f"[s{i}]")
    fl.append(f"{''.join(labels)}amix=inputs={len(labels)}:duration=first:normalize=0,loudnorm=I=-14:TP=-2:LRA=11,alimiter=limit=0.82:level=false[out]")
    subprocess.run(["ffmpeg", "-v", "error", "-y", *ins, "-filter_complex", ";".join(fl), "-map", "0:v", "-map", "[out]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", a.out], check=True)
    r = subprocess.run(["ffmpeg", "-i", a.out, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    print(a.out, [l.strip() for l in r.splitlines() if "I:" in l or "Peak:" in l][-2:])

if __name__ == "__main__":
    main()
