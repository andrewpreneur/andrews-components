# andrews-components: operating rules

Andrew George's library of React components, animation tools and rules for making videos faster and better.
It pairs with `andrewpreneur/content-management` (the content engine), which makes and posts the videos.

## Start here
- Video rules (non-negotiable): `docs/video-rules.md`.
- Showreel scenes (comment hook, x-ray whip, depth word, type stack, pixel word, glass stack, orb streak, orbit chips, burst): `src/video/scenes/showreel.tsx`, how each moves in `docs/showreel-techniques.md`. After changing scenes run `node tools/scenes-catalog.mjs` and copy `catalog/scenes.json` to content-hq `_shared/scenecatalog.json`.
- Regions (what is where: face, hands, pointing, screen footage, free space): `tools/frame_regions.py` → plan.json `regions`, format `docs/regions.md`. Graphics go where he points and never over screen footage.
- Style families (one visual system per video): `src/video/families/<id>/` (family.json + scenes.tsx + reference/), found
  automatically; plan.json `"style": "<id>"` makes AutoEdit use only that family. Built: `concept-panels` (docs/concept-panels.md),
  `neon-ad` (docs/neon-ad.md). New one from a reel: `docs/style-from-reference.md`. Sampler: `family-<id>` composition.
- Find anything: `npm run find -- <what you need>` (searches `catalog/*.json`: ours, GSAP, Kokonut, saved 21st).
- Skills: `video-components` (entry point), `gsap-video`, `kokonut-ui`, `21st-dev` in `.claude/skills/`.
- Render: `npm run shoot -- <compId> <fmt>`; stills: `npm run still -- <compId> <fmt> t...`; gallery: `npm run dev`.

## Repo map
- `src/video/` our deterministic video kit: `motion.ts` (measured curves), `time.tsx` (Stage, useTime, Sequence), `components/` (LetterRise, WordRise, Stamp, CardSlide, Typer, PressButton, Cursor, CountBar, Strike, Rise, Captions, EndCard), `gsap/useGsapTimeline.ts`.
- `src/compositions/` renderable videos (registry `index.ts`). `src/components/kokonutui/`, `src/components/21st/`, `src/components/ui/` installed third-party components.
- `catalog/` searchable index. `docs/` rules and how-tos. `tools/` shoot, still, find, kokonut-sync, save-21st.

## Rules for agents
- Use live libraries as they are (GSAP, Kokonut, 21st). Don't rebuild a component that exists; install it.
- Every new reusable piece goes in `src/video/components/` with a `catalog/ours.json` entry. Keep the catalog true.
- Videos must render deterministically (`useTime`) or be flagged `clock: true`.
- Secrets: the 21st key is a network secret on the cloud environment (proxy-injected) or the local env var `API_KEY_21ST`. Never write it into files, commits, or logs.
- Before pushing: `npm run typecheck` and `npx vite build` pass, and a still of anything you changed looks right.

# Kokonut UI

This project installs components from Kokonut UI, a shadcn/ui registry.
The registry is set in components.json as "@kokonutui".

- Before building an animated or interactive component from scratch, check
  Kokonut UI: https://kokonutui.com/llms.txt lists every component with a
  one-line description.
- Install with the shadcn CLI, never by pasting code:
  npx shadcn@latest add @kokonutui/<name>
  It writes components/kokonutui/<name>.tsx and installs its dependencies.
- Installed components are project code. Edit them in place rather than
  wrapping them.
- Any docs page is available as Markdown, with the full source, by adding
  .md to its URL, e.g. https://kokonutui.com/docs/buttons/particle-button.md

## Superpowers + humanizer (Dec 2026, Andrew)
- **Superpowers** coding skills (obra/superpowers, MIT, in `.claude/skills/`: brainstorming, writing-plans, executing-plans, test-driven-development, systematic-debugging, verification-before-completion, requesting/receiving-code-review, subagent-driven-development, using-git-worktrees, finishing-a-development-branch …). Use them for coding work. Andrew's rules still win: do the work, only bring him what is risky or truly needs him, no long Q&A before building.
- **humanizer** (blader/humanizer, MIT): every caption, post, title and on-screen line we write goes through it before anyone sees it.
