# regions.json: what is where in the footage

Andrew (Dec 3) gave two notes. "You missed where I pointed at stuff." "You covered important screen stuff up with text."
`tools/frame_regions.py` measures where things are in a video. The edit engine (`src/video/families/engine.tsx`) and the
platform planner use the result in every family.

```
python3 tools/frame_regions.py clean.mp4 regions.json [--step 0.2] [--no-ocr] [--models DIR] [--min-point 0.3]
```

- **Needs:** opencv-python, numpy, mediapipe Tasks (1.2.x) and rapidocr-onnxruntime. OCR is optional: `--no-ocr` falls
  back to edge density only.
- **Models:** downloaded once from storage.googleapis.com into `--models`, `$FRAME_REGIONS_MODELS` or
  `~/.cache/frame_regions` (about 15 MB). They are hand_landmarker, blaze_face_short_range and efficientdet_lite0.
- **Speed:** about 1 minute for 30 s of 1080x1920 on 4 CPUs.
- **Input:** the CLEAN CUT the edit is rendered on, so its times are the plan's times.
- **Output:** written to the `out` path. stdout prints a short summary of the points and screens.

## Format (version 1)
Boxes are `[x, y, w, h]` and points are `[x, y]`, in the video's own pixels. That is the same space as the footage frames,
before the camera crop. Times are in seconds.

```json
{
  "version": 1, "w": 1080, "h": 1920, "fps": 30.0, "step": 0.2, "dur": 30.367,
  "frames": [
    { "t": 0.0,
      "face":  { "box": [667, 1014, 418, 558], "eyes": [860, 1232] },
      "hands": [ { "box": [571, 1157, 377, 528], "tip": [652, 1208], "wrist": [911, 1633],
                   "gesture": "point", "dir": [-0.564, -0.826] } ],
      "held":  [],                                  // or [{ "box": [x,y,w,h], "label": "laptop", "score": 0.61 }]
      "text":  0.0017,
      "edges": 0.0227 }
  ],
  "points":  [ { "t": 0.0, "a": 0.0, "b": 1.6, "from": [620, 1168], "dir": [-0.539, -0.842], "target": [484, 955], "on": "space" } ],
  "screens": [ { "a": 2.57, "b": 7.03, "box": [0, 0, 1080, 1920], "kind": "full" } ],
  "free":    [ { "a": 0.0, "b": 1.0, "box": [0, 120, 1080, 800] } ]
}
```

| Field | Meaning |
|---|---|
| `frames[]` | One sample every `step` seconds. |
| `frames[].face` | The largest face, or `null`. `box` is the whole head: the face detector's box grown to take in hat and chin. `eyes` is the midpoint between the eyes. |
| `frames[].hands[]` | Up to 2 hands. `tip` is the index fingertip. `gesture` is one of `point` (index straight, at least 2 other fingers curled), `thumb`, `fist`, `open` or `other`. `dir` is the unit vector from the index knuckle to the tip. |
| `frames[].held[]` | A device screen in shot (laptop, cell phone, tv or monitor) from the object detector. |
| `frames[].text` | Share of the frame covered by OCR text boxes (score ≥ 0.5). |
| `frames[].edges` | Canny edge density at 540 px wide. |
| `points[]` | A pointing gesture held at least `--min-point` s with a steady direction and a still fingertip. `t` (= `a`) is when the point lands and `b` is when it ends. `from` is the fingertip and `dir` the direction. `target` is where the ray from the fingertip meets open space, at least 0.1·W out with about 0.14·W clear around it (`on: "space"`). If the ray hits screen footage first, `target` is there (`on: "screen"`). If neither, `target` is 60 px inside the frame edge (`on: "edge"`). |
| `screens[]` | Screen footage, which is **proof**. `kind: "full"`: no face, plus text- or UI-dense frames (text > 3.5 % or edges > 0.09). Gaps up to 1 s are merged, and the start and end are refined frame by frame to where the face appears. `kind: "held"`: a device box seen in a face shot (score ≥ 0.45). The box of a full span is the whole frame when its text covers more than half of it. |
| `free[]` | One entry per 1 s window: the largest rectangle (40 px grid) clear of the face, hands and screens, inside the IG-safe band (8 % to 82 % of the height). |

## What the engine does with `plan.regions` (every family)
- **Screens are proof.**
  - Every scene is cut back to its longest piece outside the full-screen spans. If that piece is shorter than
    `min(1.2 s, 0.6 × min)`, the scene is dropped.
  - The camera stays at 1× over a full span and doesn't apply the grade.
  - No panel overlaps a held screen.
- **Pointing.**
  - Each scene is matched to a point event. A scene that starts within ±0.5 s of a point (`on` ≠ `screen`) is anchored to
    it. With `props.anchor: "point"` it takes the first point inside its window. `anchor: "none"` opts out.
  - An anchored scene starts on the point time.
  - It is centred on the target and pushed along the pointing direction.
  - It enters from his fingertip.
- **Placement** (`usePlacer()` in scenes). Each spot keeps off:
  - pointing hands and screens, for the whole window;
  - the face, in at least 88 % of the samples.
  Spots are tried in this order: the anchor, the scene's preferred spot, then the free rectangle. Each is tried at scales
  from 1 down to 0.6. If nothing is clear for the whole window, the scene ends early, at least 1.2 s after it starts. If
  nothing is clear at all, the scene isn't drawn. Talking hands (open, fist) may pass under a panel.
- **Captions** keep off screens, pointing hands and the overlays on screen. If their spot isn't clear they move into
  `free`, and if `free` doesn't fit them they hide.
- Without `regions`, everything works as before: the old `face` track and `camera.neutral` are used.

## For the platform planner (content-hq editplanpure)
- Read `regions` from the `&plan=1` POST.
- Start a graphic on `points[].t` when the sentence there names a thing. That puts it where he points.
- Leave every `screens[]` span free of full-screen and split scenes, and plan graphics just before or after it.
- Treat `free[]` as where captions and small cards can go.
- Copy `regions` into plan.json unchanged, so the engine applies the same rules.
