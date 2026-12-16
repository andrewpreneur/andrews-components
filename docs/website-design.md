# Website design: notes for the `website-design` skill

How we take a client from "here's our old site" to about 10 animated home-page options, then to a finished site. The short steps are in `.claude/skills/website-design/SKILL.md`. This file holds the detail.

First used on Foxtrot Collective (wedding DJ + MC): 11 options, shared rest-of-page, phone pass.

## What Andrew sends, and what to do with it

| He sends | You do |
| --- | --- |
| Current site URL or screenshot | Read every page. Reuse their words. Download their photos and logo. |
| Palette (hex) | Turn into CSS tokens. Map to shadcn tokens so installed components pick them up. |
| Photos | Put in `public/images/` with plain names (`venue.jpg`, `dancing.jpg`). |
| Reference sites | Screenshot each. Note one thing each does well. Borrow layout and motion ideas only. |
| A mockup image | Build one option that follows it closely. Say what you could not match (fonts, artwork). |

Missing palette or fonts: propose one and say so. Missing photos: ask; don't use stock without saying it is stock.

## Where components come from

1. `npm run find -- <need>` searches everything we have (ours, GSAP, Kokonut, Watermelon, saved 21st).
2. Kokonut UI: text effects, buttons, backgrounds. `npx shadcn@latest add @kokonutui/<name>`.
3. Watermelon UI: whole page blocks (heroes, CTAs, FAQs, pricing). Read the source in `vendor/` first.
4. 21st.dev: the widest pool. MCP `search`, then `npm run save:21st -- <demoId>`.
5. Motion (`motion/react`) for hand-built heroes; GSAP when text splitting or SVG drawing is needed.
6. References: Uizze `find_ui_references` (real sites of the same kind), Figma MCP if the client has a Figma file.

Save into this library first, then copy into the site repo. The site copy gets restyled to the brand; the library copy stays generic.

## Structure in the site repo

```
src/components/heroes/site.ts          all copy, links, image paths
src/components/heroes/site-nav.tsx     nav + phone menu
src/components/heroes/option-bar.tsx   preview-only switcher + the OPTIONS list
src/components/heroes/hero-<idea>.tsx  one file per option
src/components/home/home-rest.tsx      everything under the hero, shared
src/components/{21st,kokonutui,watermelon}/  copied library components, restyled
src/routes/home1.tsx ... homeN.tsx     <Hero /> <HomeRest /> <OptionBar current={n} />
src/routes/index.tsx                   list of options
```

Adapt the paths to the site's router (TanStack Start, Next, React Router, plain Vite).

## Ten hero ideas that are really different

Pick about ten; change them to suit the client.

1. Full-bleed photo with a text reveal
2. Editorial split: big serif headline, one tall photo, a marked-up word
3. Interactive headline (pluck, drag, hover) on a plain background
4. Tilted or scrolling photo grid behind the headline
5. Fanned photo cards with a small live element
6. Dark, moody, one spinning or pulsing object tied to the business
7. Loud oversized type, almost no photo
8. Framed photo (viewfinder, window, arch) that opens on load
9. Quiet luxury: lots of space, small type, slow fade
10. Giant wordmark filling the screen, photo showing through or under it
11. Scrapbook: polaroids dropping in, hand-drawn marks

Each needs one clear animated moment in the first two seconds. More than two competing animations reads as noise.

## The shared rest-of-page

Intro (who they are) → services (three or four parts) → moving strip of words → about/meet → wide photo break → closing call to action → footer with links, social and a big faded wordmark.

Motion: reveal on scroll with a small stagger; one or two photos with a wipe-in and slow parallax; smooth scrolling for in-page links. Skip reviews, pricing, FAQ and stats unless the client gave real ones.

## Phone rules

- Check at 390 and 340 wide. No sideways scroll at either.
- Nav links collapse into a menu. Render the open menu with `createPortal` to `document.body`, or a parent with a transform or filter will trap it.
- Dragging, plucking and other pointer effects must not steal scrolling: mouse-only, or `touch-action: pan-y`.
- Heroes sized with `h-screen` leave gaps or crop on phones: use `min-h-[100svh]` and let content set the height.
- Decorative layers that stick out get `overflow-x-clip` on the section.
- Tap targets at least 44px. Body text at least 16px.
- Preview bar scrolls sideways inside itself instead of widening the page.

## Gotchas we have already paid for

- **`bun run dev` / `vite` fails with EAFNOSUPPORT** in the cloud container: run `npx vite dev --port 5311 --host 127.0.0.1`.
- **`shadcn add` of a Watermelon block hangs** asking to overwrite `button.tsx`: answer no (never overwrite it). If it still hangs, write the block's files from its registry JSON into `src/components/watermelon/`. Kokonut always goes through the CLI. If it installed a stray `cn` package, remove it.
- **21st `get_component` leaves out helper files**: `npm run save:21st` fetches the full registry item when the key is set.
- **Radix vs Base UI**: `asChild` (Radix) becomes `render={...}` plus `nativeButton={false}` (Base UI). Check which the site uses.
- **`ref` before `{...props}`** gets overwritten and the component measures nothing: put `ref` after the spread.
- **`react-wrap-balancer`** must be the named import `{ Balancer }` or server rendering throws "Element type is invalid".
- **SVG paths drawn from a measured width** print NaN when the element is hidden or zero-wide: guard on length, and render one copy per screen size instead of hiding a duplicate.
- **Strict TypeScript sites**: third-party component files get `// @ts-nocheck` at the top rather than a rewrite. Your own files stay strict.
- **Server-rendered sites**: anything touching `window` runs in an effect, not at import time.
- **Stills can't show motion**: wait about 3 seconds before a screenshot so entrance animations have finished, and say that animations were checked by still, not watched.

## Checking

```bash
# in the site repo
npx vite dev --port 5311 --host 127.0.0.1
```

```bash
# in this repo
npm run site:check -- http://127.0.0.1:5311 /home1 /home2 /home3 --out out/site-check
```

It saves desktop, phone and small-phone PNGs per page and fails on sideways scroll, console errors, or a page that doesn't load. Add `--full` for whole-page screenshots. Then look at the pictures; a clean run does not mean it looks right.

Also run the site's own typecheck, build and lint.

## The report to Andrew

Plain words, short:

1. Links: one line per option saying what the idea is.
2. Checked: what ran and passed (typecheck, build, site check at three sizes), and what was only checked by still.
3. Real vs mine: any headline, button label or line that is not the client's own words.
4. Gaps: content we don't have, things matched by eye, anything not tested (for example a real phone).
5. Where it is: branch, and whether it is on `main`.
