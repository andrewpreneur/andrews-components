# Showreel techniques (learned frame by frame from @aslaniedits)

Source: Andrew's own AI-editing page @aslaniedits (50 reels, list + Drive ids in content-management
`research/aslaniedits/README.md`). Studied Dec 2, 2026 at 30 fps around every transition and text reveal in reels
1, 3, 7, 8, 14, 15, 22, 24 (and overviews of 2, 4, 5, 6, 9, 10, 11, 12, 13, 23, 38, 40, which mostly repackage the same
edits as monitor POV or 2x2 grids). Times below are `reel@seconds`; frame counts are at 30 fps.

Each technique lists exactly how it moves, then the scene that rebuilds it (`src/video/scenes/showreel.tsx`,
catalog `catalog/scenes.json`) and the sound the planner puts on it (content-hq `editplanpure.ts` `cuesFor`).
The reference reels have no voice; ours do, so every reveal is pinned to the spoken word instead of the beat.

## Ground rules seen in every reel
- One accent per piece (red 7/15, cyan 22, lime 3/8, maroon+white 14, amber 1). Everything else is white, black or grey.
- Something changes every 0.3-0.5 s while a word is landing, then holds 0.6-1.2 s so it can be read.
- Hard cuts are rare. Changes are hidden inside a flash, a blur or a whip (2-8 frames).
- Type is never one font. Small light sans + script or italic accent + one huge heavy word.
- The person is never covered. Big words sit behind them (depth) or above the head; cards go in the empty space above
  (the camera zooms out to make that space, see 7@3.23).

## 1. Instagram comment-card hook (7, 15, 18, 20, 22, 23, 28, 33, 40)
- First frame already shows it (no animation in): white card, radius ~16 % of its height, centred at the top ~6 % down,
  ~70 % of the frame wide. Inside: grey avatar circle on the left (≈ 1/6 of card height), black semibold comment in 2 lines
  with an emoji at the end, then a grey reply line ("↳ But I love it") at ~70 % size, 60 % grey.
- Holds 1.5-2.2 s (7: 55 frames, 22: 66 frames). The footage plays plainly under it: no captions, no other graphics.
- Leaves with the x-ray whip (technique 2): in the negative frames the card turns black with white text.
- Ours: `comment_hook` (card springs in over 6 frames, 0.92→1 scale, so the first frame is not empty on a still thumbnail).
  Avatar is a neutral grey silhouette circle (no photo of anyone). Sound: `kit/pop.ogg` at a, a soft tick under the reply line.

## 2. X-ray / negative flash + black whip (7@1.87, 15@5.05, 22@4.67; 8@5.25 is the grey version)
Frame by frame (7@1.83 → 2.23, 13 frames):
1. f0-1 (2 frames): the whole frame goes negative + grayscale + contrast (light grey studio → near black, black clothes →
   white, skin → grey). Heavy film grain. The comment card inverts too.
2. f2-4 (3 frames): back to the normal picture (a "blink").
3. f5-10 (6 frames): black (≈ #050505) with the negative silhouette heavily blurred (≈ 3 % of frame width) and smeared
   sideways, sliding left→right about 15 % of the width; a darker vertical band on the left edge (the trailing edge of the push).
4. f11-12 (2 frames): the negative silhouette sharp again, still on black.
5. f13: hard cut to the new shot, usually re-framed WIDER (the subject ~25 % smaller) to make room for the next graphics.
- Reel 8@5.25 does a 2-frame desaturated grain version (grayscale, not inverted) between two states of the same scene.
- Ours: `flash_whip` with `mode: "xray" | "black" | "grey"`. Sound: `glitch/kenney-interface-glitch-002.ogg` on f0, then
  `whoosh/fs-683101-quick-woosh.ogg` on f5.

## 3. Giant word BEHIND the person (7@2.75 "sell", 15 "Scripts", 9/32 "Usa", 31 "EvoMax")
- Build (7@2.23-2.75): 8 frames of small accent "placeholder" bars (dashes 2-6 % of width, 0.6 % tall, some faded) flicker in
  where the lines will be, offset and resizing every 2 frames. Then the small line ("Nobody cares what you") appears in one
  frame at ~3 % frame height in dark sans, with ONE word smaller ("cares") and the last words in the accent with a soft glow.
- The giant word lands 7 frames later: ~24 % of frame width per letter pair, heaviest weight, tight tracking (−0.05 em),
  vertical gradient from dark (#3B0A0A) at the top to the accent at the bottom. Its baseline sits on the head: the head and
  shoulders cover the lower 30-40 % of the letters. Appears with a 4-frame blur-to-sharp settle, no movement.
- Exit (7@3.23-3.47, 8 frames): the camera pulls out (whole picture scales to ~0.6 about the bottom centre) while the type
  gets a vertical motion blur (stretched ~3x), then a 1 px accent light streak runs vertically through the centre (3 frames).
- Ours: `depth_word`. Without a person matte we cut the word with a feathered head + shoulders ellipse from the face track
  (`FootageCtx.face`), so the head always reads in front; with a matte (`plan.matte.base` = frames where the person is
  BLACK and the background WHITE) the matte is used instead. Sound: `kit/riser.ogg` ending on the word, then
  `impact/kenney-impact-impactsoft-heavy-000.ogg`.

## 4. Mixed type stack (3 "You're not / competing on / price.", 8 "More customers mean / more tasks", 20, 33)
- Three registers in one centred stack: small light sans (≈ 3 % frame height, white 85 %), a script word in the accent
  (calligraphic, ≈ 4.5 %, slanted, glowing), then ONE huge heavy word (≈ 9-12 % height, white, tight tracking) ending in an
  accent full stop. Leading is tight: the script overlaps the top of the heavy word by ~20 %.
- Order (3@0.2-1.17): the accent squares (technique 5) appear first where the big word will be (1 square every 2 frames,
  5 squares); the small line arrives behind a white swoosh streak that crosses it (8 frames, curved, motion-blurred); the big
  word replaces the squares at f20 with a horizontal blur of ~8 % width that sharpens in 4 frames; the script writes on
  left→right over 8 frames with a glow that fades over 10 frames.
- Swap (3@3.05-3.25): the old big word dissolves into pixels and a glitch slice (5 frames) while the new one ("value.")
  arrives scaled 1.15→1 with a 4-frame blur; the small lines stay.
- Ours: `type_stack` {small, script, big, accentDot}. Sound: `transition/fs-786514-swoosh-v2.ogg` on the small line,
  `kit/impact.ogg` on the big word.

## 5. Pixel / bitmap dissolve (14 "Why/work", 15 "Scripts", 35 "features don't Sell", 3 squares)
- In: 4-8 accent squares (each ≈ 2.5 % of width, hard-edged) pop in random cells over the word's box, 1-2 per frame, some at
  50 % opacity; then the word appears behind a soft bloom (blur ≈ 2 % width, accent glow) and sharpens over 4-6 frames while
  the squares fade out from the edges (15@5.65-5.82). A thin 1 px accent line flashes vertically through the centre for 2-3
  frames just before (15@5.65).
- Word swaps (14): the pixel font word changes in place on each spoken word with no transition at all, 4 small white
  corner squares framing it (like brackets) stay put.
- Out (14@2.10-2.43): one large white square (≈ 12 % of width) pops beside the word, jumps to cover the centre (2 frames),
  shrinks into a small square that runs off to the side (5 frames) while the frame blurs and cuts to black.
- Ours: `pixel_word` {words: [[word, at]], font: pixel|sans}: Silkscreen pixel font, square grid build-in, in-place word
  swaps, corner squares. Sound: `glitch/kenney-interface-glitch-002.ogg` on each build, `kit/tick.ogg` on swaps.

## 6. Tilted frosted-glass card stack with bloom (7@3.53, 22@4.87, 24@2.5, 8 phone card)
- Needs room: the camera has just pulled out so the person sits in the bottom ~45 %.
- Arrival (7@3.53-4.00, 14 frames): a red bloom fills the top half first (huge blurred accent blobs, blur ≈ 6 % width) that
  condenses into two cards: BACK card = solid accent, rounded (radius ≈ 22 % of width), tilted −8°, a big white "?";
  FRONT card = photo/frosted glass with white heavy text ("they care / what it / fixes."), tilted +5°, a small accent pill
  tag ("Aslani") on its top-left corner and a small accent icon tile on its right edge. Cards scale 1.25→1 while the blur
  goes 30→0 px (outQuart, 8 frames), then settle with a 3 % overshoot by frame 14.
- Behind: 2-3 faint concentric rings and a soft accent glow (bloom) under the cards that stays.
- 22@4.70-4.97: the same stack arrives with a horizontal whip (cards fly in from the right, 6 frames of 40 px motion blur).
- Ours: `glass_stack` {icon|mark, lines, tag, accent} kind `room` (the composition shrinks the footage to make space).
  Sound: `whoosh/fs-169867-swoosh.ogg` on the bloom, `pop/kenney-interface-drop-002.ogg` when the front card lands.

## 7. Glowing orb streak (1@0.9 and 1@4.67, 8@1.77)
- Reel 1: an amber orb (white-hot core ≈ 1.5 % of width, glow radius ≈ 6 %) sits at the end of a typed line, then flies
  left→right across the frame in 12 frames (4.80-5.10) with a comet tail that grows to ~40 % of the width; vertical bars
  it passes collapse to thin lines; the frame flashes into the next shot with a 2-frame motion blur.
- Reel 8: a white light arc wraps around the person (passes in front of the torso, never the face) over 10 frames, the
  whole frame blurs (≈ 20 px, 2 frames) and the streak leads into the next scene as a horizontal comet with a pixel trail.
- Ours: `orb_streak` {color, y}. Sound: `kit/whoosh.ogg` on the start, `kit/riser.ogg` under it.

## 8. Orbit ring with floating glass UI chips (8@3.43-5.40)
- Transition in: a ring of light expands from the previous tile (8@3.30-3.50, 6 frames) and the new scene (green) wipes in
  radially from the centre.
- Scene: one glowing sphere in the centre (≈ 40 % of width), a thick soft ring around it (≈ 1.3x the sphere, 8 % white).
  Headline above: small white sans line, accent italic/script last word.
- Chips: rounded glass tags (white 25 % + 2 px white 50 % border, radius 22 %) holding a tiny priority pill ("High" red,
  "Low" green, "Medium" amber) + one line of text. They pop in one every 2-3 frames at random places AROUND the sphere
  (never over the headline), each scale 0.4→1 with a blur 8→0 over 5 frames, and keep drifting slowly (1-2 px/frame).
- Ours: `orbit_chips` {line, accent, chips:[{text, tag, at}]} (full screen, face bubble kept). No 3D render: the sphere is
  drawn in CSS (radial gradients + noise), no AI pictures. Sound: `kit/tick.ogg` per chip, soft swoosh on entry.

## 9. Hand-drawn scribble circle (3@3.18-3.60, 47 red ring)
- 3 frames before the new word lands, a bright accent circle flashes at the word's centre (small, 6 % width), then a loose
  hand-drawn loop (2 overlapping passes, uneven radius ±8 %, stroke ≈ 0.6 % width) draws itself around the whole word in
  10 frames, starting at the top right, going anticlockwise. It then fades to 50 % accent and holds.
- Ours: part of `type_stack` (`circleAt`). Sound: `transition/fs-702773-swipe-wav.ogg` as it draws.

## 10. Sparkles, X and + pops (3, 22, 42)
- Accent X and + glyphs (≈ 4-6 % width, thick rounded strokes) around the type, plus 2-3 tiny ones (1 %). Each pops with a
  scale 0→1.2→1 over 4 frames and keeps rotating slowly (≈ 2°/frame); small white triangles and dots drift around them.
- Ours: inside `type_stack` and `pixel_word` (seeded, so the same plan always puts them in the same place).

## 11. Bitmap radial burst (14@3.63-4.80)
- On black: 10-14 white squares (≈ 1.5 % width) fly in from off-screen to random points on a circle (5 frames, outCubic),
  a bigger square lands in the centre, then 1 px white lines draw from the centre to every square (4 frames) = a burst.
- Words above swap in place on the beat ("Focus" → "on" → "what" → "matters"); on the last word the centre square turns
  accent, the burst collapses into a white card that scales up to fill the frame (5 frames) = a white flash card.
- Ours: `burst_word` {words:[[w, at]], flash?} (full screen). Sound: `kit/tick.ogg` x3 as squares land, `kit/impact.ogg` on
  the white card.

## 12. Spotlight question card (3@4.58-4.95)
- Whip from the spotlight stage to a black card: 2 frames of horizontal motion blur, the new card's big word ("show") slides
  in from the left 15 % with blur and settles in 5 frames; two white arc strokes (top right, bottom left) rotate 8° while
  it settles. The accent fills the big word from left (white) to right (accent) as a gradient.
- Covered by `flash_whip mode:"black"` + `type_stack` on a `word_card`.

## Packaging (not scenes)
Monitor POV, 2x2 showreel grid and Raw-vs-Edited are post formats, not edits: see the README for where they worked.

## Safety rules the scenes enforce
- Face: overlays read the on-screen face box from `FootageCtx` and place text above the head only when there is room,
  else below the chin; depth words are cut around the head; nothing draws over the face box + 40 px.
- Frame: every word is fitted to ≤ 960 px wide (`fitSize`) and kept between y 120 and 1800 (Instagram UI), key words inside
  the 4:5 band (y 285-1635).
- No AI pictures of people. Spheres, glass and light are drawn in CSS/SVG.
