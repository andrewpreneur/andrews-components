# Neon ad: the "AI Creator Course" reference (Andrew, Dec 2)

Built as the style family `neon-ad`: `src/video/families/neon-ad/` (family.json = scenes, props, planner text).

Reference: instagram.com/p/DgT8rdXg8KV (151 s, 720x1280, a Cyber Monday course ad edited "entirely by AI"). Stills are in
`docs/refs/neon-ad/s_<seconds>.jpg` and word timings in `words.json`. Andrew: "YCS should be able to replicate these styles
perfectly." This is a DIFFERENT family from `concept-panels.md`: much denser, full-screen product UI most of the time.

## The look
- **Canvas:** pure black `#000` to `#07070B`, with a faint violet haze behind the hero element. No textures.
- **Accent:** one gradient, violet `#7B5CFF` → magenta `#E255C8` → orange `#FF8A4C`, used on: the KEY word of every headline,
  glowing rims (prompt bar, active cards, ring counters), connecting lines, chart lines, the speaker's frame border. Everything else is white
  or grey (`#9A9AA6`).
- **Type:** SF Pro Display / Inter Display. Headlines semibold 600, tight (-0.03em), 2 lines max, centred at ~17% height. Line 1 is white,
  the payoff word is gradient and ends with a gradient full stop ("Remove the / **silences.**"). Small grey kicker above sometimes
  ("Just one piece of", "Behind the scenes of a real").
- **Cards:** dark glass `#121218` at 85%, 1px rim `rgba(255,255,255,.08)`, radius 14, soft violet outer glow when active, small
  white label top-left with a thin line icon.

## Layouts (in order of use)
1. **Speaker full frame** with big captions on the chest (see Captions). Used for ~35% of the runtime, mostly at sentence starts.
2. **Full-screen UI on black** (~45%): the graphic is a working miniature of the product doing what he says.
3. **Split**: graphic in the top half, the speaker video cut in below with a curved gradient top edge (an arc of light) (~15%).
4. **Framed speaker**: the speaker inside a glowing gradient border, slightly scaled down, for emphasis moments.

## Scene vocabulary (what each sentence becomes)
| He says | On screen |
|---|---|
| "cut out the mistakes, removed the silences" | 3D tilted filmstrip + waveform track, red chunks get cut out, a countdown clock top-right ticking down (4:46 → 2:33) |
| "organized the footage / every graphic" | stacked timeline lanes Graphics / Footage / Voice / Music & SFX in perspective, filling in |
| "told my AI agent" | prompt bar with gradient rim, text typing "Edit my new ad.", send button; then a vertical filmstrip with tool chips (Transcribe, Cut, Grade, Graphics, Sound) that tick ✓ as frames pass |
| "$ on AI credits" | price "$100" struck through, drops to "$10" (scramble) |
| "600,000 subscribers", "235,000 enrolled" | particle-dust number assembling "600K+", grey label below |
| "YouTube, social, ads, courses" | headline with swapped gradient word ("If you create / YouTube videos.") + a fanned stack of matching phone/desktop mockups |
| "under 30 minutes" | ring counter 0 → 30 MIN with gradient arc |
| "downloadable file … upload to your AI" | document icon flies into an "AI" orb |
| "brain of my content engine" | brain line-icon + progress card "38% Installing…" → "Content engine" card |
| "one piece of … course" | tilted wall of lesson thumbnails scrolling |
| "go viral, grow, market" | stat card: follower count + rising gradient chart + revenue card "$17,324" counting up |
| "better, faster, easier" | single words on black, gradient, one per beat, star-field drift |
| "AI clones" | a split frame of the clone with a pill "My AI Clone" + arrow |
| "plan, script, create in the background" | node graph: Trigger ⚡ → AI agent 🧠 → Plan / Script / Create cards wired by gradient lines, a result card pops out ✓ |
| "the world is changing" | leaderboard table of creators with growth %, "@you" row highlighted at the bottom |
| "all AI content is slop" | comment stack (fake comments fan in), the top one typing |
| "multi-million dollar company" | 4-card dashboard (Content, Editing, Marketing, Sales) around an "AI" hub |
| "automate, streamline, scale" | three words stacking, the newest gradient |
| "millions of views / thousands of sales" | gradient big word + thumbnail wall / "New sale" notifications stacking |
| "Cyber Monday … biggest sale" | huge gradient type with a mirrored reflection below, "MASSIVE discount" |
| "30-day refund" | circular badge "30 DAYS" with rotating ring text |
| "enroll today" | speaker + a pill button "Enroll today →" |

## Captions (speaker shots)
- Big: ~7% of frame height (≈130 px at 1080 w), semibold, white, 1-2 lines, centred on the chest (~55% height).
- 1-3 words at a time; the emphasised word is the gradient ("Trust **me**", "Avoid / **subscriptions.**").
- Each word enters with a short blur-to-sharp + 8 px rise (4-5 frames), no bounce.
- Hidden whenever the graphic is full screen (the headline carries the words).

## Motion
- Everything eases out (cubic 0.16,1,0.3,1), 250-400 ms enters, nothing linear except counters and the starfield.
- Cards enter with a perspective tilt settling to flat, or slide up from below with a blur.
- Constant slow camera drift on full-screen UI (1-3% scale per second), so nothing is ever static.
- Counters roll, prices scramble, typing has a blinking cursor, ticks pop with a small ring.
- Transitions: hard cuts on the beat; to full screen, the speaker shot scales down into its glowing frame or slides into the bottom half.

## Rules for the planner
- Style family `neon-ad`. Dense: a new visual every 1.5-3 s; full-screen UI may be ~50% of runtime (an ad, unlike concept-panels).
- Every graphic must be a miniature of the actual thing said (product UI, numbers, lists), never a decorative word.
- One gradient, one font, black canvas; no other colours except grey and white.
- AI video rules still apply: no AI talking head of the person (the reference uses an AI clone; we don't, unless it's a labelled demo of the product and under the half-screen rule).
