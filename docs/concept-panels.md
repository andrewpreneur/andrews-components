# Concept panels: the "trial reel variance" reference (Andrew, Dec 2)

Built as the style family `concept-panels`: `src/video/families/concept-panels/` (family.json = scenes, props, planner text).

Reference: instagram.com/reel/DgNDldBDiJ3 (stage talk, 69 s, 720x1280). Andrew: "the editing style is spot on… right now our
motion graphics look TERRIBLE." Stills are in `docs/refs/trial-variance/` (t<seconds>.jpg, caps.jpg = caption crops,
anim.jpg = one caption building word by word at 30 fps, panel_in.jpg = a panel entering frame by frame).

## Why ours look bad (compared frame by frame with showreel_test / the Fail reel)

| Ours | The reference |
|---|---|
| A different look every 2-3 s (red orbs, blackletter, italic script, glitch "THIS", stickers, whips). Reads as a template sampler. | ONE visual system for the whole video: warm amber glow, dark smoked glass, soft cream background. Nothing outside it. |
| Graphics decorate (a word stamped big, an orb with chips). They say nothing the voice doesn't. | Every graphic is a **diagram of the sentence**: "a winner" → a phone card gets a ✓ Winner pill; "split test it" → a grid of 8 versions fills in; "change the caption colour / zoom" → a settings panel with colour dots and a slider that moves; the six levers → a table that ticks; "500 variations" → a counter running 100 → 500 with a grid filling. |
| One graphic every ~2.4 s, often two at once, captions on top of graphics, text over text. | About 7 graphic moments in 69 s. Each holds 4-10 s and keeps animating INSIDE (ticks, slider, counter) instead of being replaced. Captions are hidden while a full-screen graphic is up. |
| Big chunky captions, several sizes and colours, popping/bouncing. | Small, quiet captions (see below). The graphics carry the energy. |
| Graphics cover or blur the face. | Face is never covered: panels sit across the torso (y 50-75%), face stays clear at ~32% height. |
| Hard whips, glitches, shakes. | Panels enter in ~5 frames: opacity 0→1, rise ~16 px, scale 0.96→1, ease-out. Exit is a quick fade. Inside motion is slow and smooth. |
| Full-screen graphics on loud colour. | Full-screen only twice (~25% of runtime), on a calm cream→amber radial glow, one centred idea per screen. |

## The look

- **Palette:** glass `rgba(28,22,14,0.72)` + `backdrop-filter: blur(18px)`, 1px rim `rgba(255,220,160,0.14)`, radius 18-22 px.
  Glow: radial amber `#F5A524` → `#C9731A` → transparent. Cream bg `#FBF6EE` with an amber radial bloom at the edges.
  Text on glass: `#F4EFE6`; muted `rgba(244,239,230,0.55)`. Accent pill: amber fill `#E9B45A`, dark text.
- **Phone card** (the hero object): 9:16 rounded card, dark, an amber glow blob, two short white bars at top (title) and two at the
  bottom (caption). Variants of the card = the glow moved / ringed (concentric thin rings) / flipped / dimmed.
- **Pills:** white pill, small icon + label ("Same reel", "Flipped", "AI background"); amber pill with ✓ ("Winner", "New reel").
- **Settings panel:** label "Caption colour" + three dots (white, amber, brown; the picked one ringed); "Lens zoom" + a track with a
  knob that slides; a mini phone preview on the left that changes as the controls change.
- **Matrix table:** white card "Trial reel variations", rows Flip / Background / Captions / Zoom / Hook with icons, columns = versions
  (phone thumbnails on top), amber ✓ checks fill in diagonally, then mix-and-match fills many; a "✓ Winner" pill top right.
- **Counter panel:** big number (regular weight, ~44 px at 720 w) + tiny thin label "variations"; original card → » → a grid of tiny
  cards that multiplies as the number rolls 100 → 374 → 500 (digits roll vertically).

## Type: the bold vs thin hierarchy

Three levels only, one family (SF Pro Display / Inter Display / Helvetica Neue):
1. **Hook label** (first ~7 s, fixed): white rounded box, black **bold UPPERCASE** two lines, e.g. "ONE VIRAL REEL, / POSTED 500 TIMES:", centred at ~37% height.
2. **Panel numbers / titles**: regular or medium, large; labels next to them tiny and light (300) at 40-50% opacity.
3. **Captions**: medium (500), small (~3.2% of frame height; 40 px at 1080 w), white, letter-spacing about -0.04em (tight),
   soft shadow only (`0 1px 8px rgba(0,0,0,.35)`), no stroke, no box, no highlight colour.

## Captions: how they move

- Phrase of 1-5 words. Words appear one at a time exactly when said, HARD CUT (no fade, pop or bounce); the line grows to the right
  ("serious" → "serious serious" → "serious serious numbers"), then the next phrase replaces it.
- Placement is not a fixed lower third: the phrase sits in open space next to the speaker at chest height (~45-55%), left or centre,
  wherever it doesn't touch the face or the hands. It stays put for the phrase.
- Hidden during full-screen graphics and while a panel occupies the same band.

## Camera

- Face tracked and locked: eyes at ~32% height, horizontally centred, every shot (crop follows the speaker smoothly, no jitter).
- Framing alternates between medium (face ~10% of width) and a closer push (~12-13%), a cut on a sentence boundary or emphasis,
  plus a very slow push-in inside long shots. No shakes, no whips.

## Rules for the planner (editplanpure)

- One style family per video (this one, or another, never mixed).
- A graphic only when the sentence has a thing to show (an object, a number, a list, a before/after, a setting). Otherwise just captions.
- ≤ 1 graphic per ~8 s on average; each holds 4-10 s and animates its own state; ≤ 2 full-screen moments, ≤ 30% of runtime.
- Never over the face; never two graphics at once; captions hide under full screens.
