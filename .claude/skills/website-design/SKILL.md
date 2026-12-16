---
name: website-design
description: Design and build a client website from Andrew's component libraries and MCPs (21st.dev, Kokonut UI, Watermelon UI, Motion, GSAP, plus Uizze and Figma for references). Has a "first pass" mode that turns a client's copy, colours and photos into about 10 animated home-page options (/home1 ... /home10) with a shared rest-of-page, working on desktop and phone, to show the client. Use for any new site, redesign, landing page, hero section, or "give me some options/looks for this site".
---

# Website design

Two modes. Say which one you are running.

- **First pass**: no design picked yet. Build about 10 different home-page looks fast so the client can choose. Steps below.
- **Build out**: a look has been picked. Skip to "After the client picks".

Full notes, the section list, and every gotcha we have hit: `docs/website-design.md`. Read it before step 3.

## Prerequisites (check all of these before writing code)

Stop and ask Andrew, in one message, for anything in **A** that is missing. Fix **B** yourself.

**A. From the client (ask if missing)**
1. Business name, what they do, where, and who it is for.
2. The copy: the current site URL (read it and reuse their words) or a doc of copy.
3. Colours (hex) and fonts. If there are none, propose one palette and one font pair and say you chose them.
4. Logo file, and real photos (at least 5; more is better).
5. Where the main button goes (contact page, booking link, form) and social links.
6. Reference sites or screenshots they like (optional; the first pass is better with them).
7. The website's repo, attached to the session. No repo: tell Andrew, and offer a new one.

**B. Tools (check yourself)**
1. Both repos are present: this one (the library) and the site repo.
2. 21st key: env `API_KEY_21ST` or `TWENTYFIRSTDOTDEV_API_KEY` is set (check the name only, never print the value). Missing: use Kokonut, Watermelon and Motion only, and say so.
3. Catalog works: `npm run find -- hero`. Empty or stale Watermelon results: `npm run vendor:sync`.
4. Playwright: `node -e "require('playwright')"` runs.
5. Read the site repo's own rules (`CLAUDE.md`, `AGENTS.md`, `README`), its package manager (lockfile), its router, and whether its shadcn is Radix or Base UI. Follow them over this skill.
6. The site builds before you touch it. If it is already broken, say so first.

**Never invent**: reviews, star ratings, prices, stats, awards, client logos, team bios, or FAQ answers. No real content means no section; list it as a gap. Any line you wrote yourself gets flagged in the report.

## First pass

1. **Collect**: pull the copy and download the photos and logo from the current site into the site repo (`public/images/`). Look at every reference: screenshots plus Uizze `find_ui_references` for the kind of site. Write down what each reference does well in one line. References guide layout and motion; never copy their name, art, photos or copy.
2. **Foundation** (once, shared by every option):
   - brand colours as CSS tokens, mapped onto the shadcn tokens (background, foreground, primary); fonts loaded; page title, description and share image text.
   - one `site.ts` holding all copy, links and image paths, so every option says the same words.
   - a nav with a phone menu, and a small preview bar that jumps between options (preview only; removed after the pick).
3. **Pick components**: for each option, find before you build: `npm run find -- <need>`. Order: Kokonut → Watermelon → 21st (`npm run save:21st -- <demoId>`) → hand-built with Motion. Save new ones into this library first (skills `kokonut-ui`, `watermelon-ui`, `21st-dev`), then copy them into the site repo and restyle them there to the brand.
4. **Build about 10 heroes**, each a different idea (not ten colour swaps). Aim for about half built on library components and half hand-built from the references. Vary: layout (centred, split, full-photo, collage, type-only), mood (light, dark, editorial, playful), and the entrance animation. Each one needs: headline, one supporting line, main button, the nav, and one clear animated moment.
5. **Routes**: `/home1` ... `/homeN`, and an index page listing them with a one-line description each.
6. **Rest of the page**: one shared component used under every hero: intro, services, a moving strip, about, a photo break, a closing call to action, and the footer, with reveal-on-scroll and one or two parallax photos. Only sections with real content.
7. **Phone pass**: every option at 390 and 340 wide. Rules in `docs/website-design.md` ("Phone rules").
8. **Check** (all must pass; fix and re-run):
   - the site's typecheck, build and lint
   - `npm run site:check -- http://127.0.0.1:<port> /home1 /home2 ...` from this repo, with the site's dev server running
   - open the PNGs and look at every one, desktop and phone
9. **Ship**: commit to the session's branch in the site repo and push. Push to `main` only if Andrew said to. No pull request unless he asks. Commit new library components in this repo too (after `npm run typecheck` and `npx vite build`).
10. **Report** to Andrew in plain words: the link to each option with one line on its idea, what was checked and how, what is his client's real copy versus your wording, and the gaps (missing content, guessed fonts or colours, anything not tested).

## After the client picks

1. Make the chosen option the home page; delete the other options, the index list and the preview bar.
2. Build the remaining pages from real content, reusing the shared sections.
3. Wire the form or button to where leads really go (Andrew uses GoHighLevel for email/SMS and Supabase for data; ask which).
4. Run step 8 again on every page.

## Rules

- Install, don't rebuild, when a component exists. Installed components are project code: edit them in place.
- Never print, log or commit the 21st key. Never call 21st owner-write tools unless Andrew asks.
- Don't put the client's private details into search queries or outside services.
- Animations must respect `prefers-reduced-motion` and must not block scrolling on touch.
- Say what you did not verify. Stills prove layout, not that an animation feels right.
