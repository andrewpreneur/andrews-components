# Make a style family from a reference reel (SOP)

A **style family** is one visual system for a whole video: scenes, caption look, camera rules and planner notes. Each family is a
folder in `src/video/families/<id>/`, found automatically, and a plan picks it with `"style": "<id>"`. Examples to copy:
`concept-panels` (calm glass panels) and `neon-ad` (dense product-UI ad).

Follow the steps in order. Don't report until step 6 passes.

## 0. Get the reel
- Download the reference to `/dev/shm/<id>/ref.mp4`, or another place with space. Never use the repo or a small main disk.
- `ffprobe` it and note the size, fps and length.

## 1. Look at it
- **Contact sheet:** take one frame every 1-2 s, tile them, and LOOK at the sheet.
  `ffmpeg -i ref.mp4 -vf "fps=1,scale=240:-1,tile=6x5" sheet_%02d.jpg`
- **Change points:** find where the picture changes (`ffmpeg -i ref.mp4 -vf "select='gt(scene,0.25)',showinfo" -f null -`).
  Pull 30 fps strips around 3-5 of them, e.g. a panel entering, a caption building, a transition:
  `ffmpeg -ss <t-0.2> -i ref.mp4 -frames:v 18 -vf "scale=240:-1,tile=9x2" anim.jpg`. Count frames for each move:
  frames to enter, rise in px, scale, blur, what happens on the exit.
- Save 8-15 full-size stills, one for each kind of scene, as `reference/t<seconds>.jpg`.

## 2. Transcript with word timings
- Run faster-whisper on the audio with `word_timestamps=True` (decode with ffmpeg to 16 kHz float32 first) and save
  `words.json` as `[[word, start, end], ...]`.
- Line the stills up with the words: what is he saying when each graphic appears, and for how long does it hold?

## 3. Write the spec (`docs/<id>.md`)
Cover each of these with measured numbers, not adjectives:
- **Why ours look worse.** Compare the reference with our current output frame by frame, in a table.
- **Look:** palette as hex/rgba (background, glass or card, rim, accent or gradient, text, muted), corner radius, blur, glow.
- **Type:** the family, then every level (hook, titles, numbers, labels, captions) with size as a % of frame height or px at
  1080 wide, weight, tracking and case.
- **Caption motion:** words per phrase, how each word arrives (hard cut, or blur plus rise with frame counts), where the
  captions sit and how they avoid the face, and when they hide.
- **Camera:** face lock (eye height), the framings and when they change, push-ins, and any shakes or whips (or "none").
- **Scene vocabulary:** a table that maps what he says to what is on screen. Every graphic must diagram the sentence.
- **Planner rules:** how often a graphic appears, how long each holds, how many full screens and what share of runtime,
  where a graphic may never go (the face), and that captions and graphics never overlap.

## 4. Build the folder
```
src/video/families/<id>/
  family.json   id, name, about, palette, fonts, captions, camera, grade, density, planner, scenes[]
  scenes.tsx    export const SCENES: Record<sceneId, (props) => ReactNode>
  reference/    the stills from step 1
```
- **family.json**
  - `captions.look` names a look in `src/video/components/Captions.tsx` (`tight-build`, `gradient-word`). For a new look,
    add a component there and a case in `FamilyCaptions`.
  - `camera`: `mode face-lock|static`, `eyesY`, `sizes` (the framings to alternate between), `alternate sentence|none`,
    `push` and `pushMax` (slow push-in, scale per second).
  - `grade`: a CSS filter for the footage and a vignette strength from 0 to 1.
  - `planner`: text pasted into the platform planner. Say when to use each scene, the density and the full-screen share.
  - Each entry in `scenes`:
    - `id`, `kind`: `overlay` (over the footage), `full` (covers it), or `split` (draws its own speaker)
    - `use`: one sentence on when to use it
    - `props`: a short signature
    - `min` and `max` seconds
    - `hideCaps` (captions hide while it is up), `keepCaps` (a full scene that keeps captions), `wide` (the camera holds its
      widest framing)
    - `sfx`
    - `example`: props for the sampler. Times are relative to the scene start; the sampler shifts `at`, `…At`, `ats`,
      `picks` and `ticks`.
- **scenes.tsx** rules:
  - Each scene is a pure function of `useTime()` that gets `{a, b, ...props}`. No timers, no CSS transitions, no `Date`.
  - It enters as measured, keeps animating its own state while it holds (ticks, counters, sliders, drift), and exits as
    measured.
  - Place every overlay through `usePlacer()` from `../engine`: it puts the scene where he points, then at your preferred
    spot, then in free space, keeping off the face, screens and pointing hands. It returns null when nothing is clear, and
    then the scene draws nothing. Base the preferred spot on `placer.below` and `placer.face`, not the moving face.
  - Use `SpeakerFrame` from `../engine` to put the speaker inside any box.
  - Every text and label comes from props, so the planner can reuse the scene for any topic.
- Run `npx tsc -b`, then `node tools/scenes-catalog.mjs`, and copy `catalog/scenes.json` to content-hq
  `backend/supabase/functions/_shared/scenecatalog.json`.

## 5. Render a sample on the person's footage
- Pick 8-10 s of their real footage. Extract the frames to `/dev/shm`:
  `ffmpeg -i clean.mp4 -q:v 3 -start_number 1 frames/%04d.jpg`.
- Run `python3 tools/frame_regions.py clean.mp4 regions.json` (face, hands, pointing, screen footage, free space every
  0.2 s; format in `docs/regions.md`) and put it in the plan as `"regions"`. With regions the plan needs no `face`. Get
  `words` from step 2, run on their clip.
- Plan with the regions: when he points, put the graphic where he points (start it on `regions.points[].t`). Never put
  anything over screen footage (`regions.screens`), and plan graphics before or after it instead.
- Write `src/compositions/auto/plan.json` by hand:
  `{"style": "<id>", "fps": 30, "dur", "videoEnd", "frames": {"count"}, "words", "regions", "emph"?, "camera": {"cuts", "sizes"?}, "scenes": [{"id", "a", "b", "props"}]}`.
  Diagram what they actually say, and follow the family's density rules.
- Stills: `node tools/shoot_edit.mjs auto-edit <frames> /dev/shm/x/s --stills 1.2,3.5,…`, at the middle of every scene.
- Every scene at once: `node tools/shoot_edit.mjs family-<id> <frames> /dev/shm/x/f --stills 2.6,7.6,…` (each scene gets
  5 s; its middle is at 2.6 + 5k).
- Video: `node tools/shoot_edit.mjs auto-edit <frames> out_silent.mp4`, then mux the audio
  (`ffmpeg -i out_silent.mp4 -i clean.mp4 -map 0:v -map 1:a -c:v copy -c:a aac out.mp4`).

## 6. Compare, fix, then report
- Put your stills next to the reference stills for the same kind of scene (`python3 tools/side_by_side.py`, or tile them)
  and LOOK at the result.
- Fix until none of these are left:
  - text clipped or off the frame
  - anything over the face, a pointing hand or screen footage
  - a graphic that misses where he points
  - two graphics at once
  - captions over a graphic
  - colours from outside the palette
  - type sizes or weights that differ from the spec
  - motion that pops where the reference eases, or eases where it cuts
- Check the contact sheet of the whole video for density: the number of graphics, the full-screen share, and the gaps.
- Then run `npm run typecheck` and `npx vite build`, commit, and report:
  - the folder
  - the plan contract (scene ids and their props)
  - the sample's path
  - what still doesn't match, said plainly
