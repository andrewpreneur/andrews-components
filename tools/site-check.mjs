#!/usr/bin/env node
// Check a running website on desktop and phone: screenshots, sideways scroll, console errors.
//
//   npm run site:check -- <baseUrl> <path...> [--out <dir>] [--full] [--wait <ms>]
//   npm run site:check -- http://127.0.0.1:5311 /home1 /home2 /home3 --out out/site-check
//
// For every path it loads the page at 1440x900 (desktop), 390x844 (phone) and 340x700 (small
// phone), saves a PNG of each, and reports:
//   - sideways scroll (page wider than the screen)
//   - console errors and page errors (these include server-render errors)
// Exits 1 if any page has a problem, so it can gate a push.
// Needs: playwright (preinstalled in cloud sessions). Start the site's dev server first.
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')

const args = process.argv.slice(2)
const flag = (name, fallback) => {
  const i = args.indexOf(name)
  if (i === -1) return fallback
  const v = args[i + 1]
  args.splice(i, 2)
  return v
}
const out = resolve(flag('--out', 'out/site-check'))
const wait = Number(flag('--wait', '3000'))
const full = args.includes('--full')
if (full) args.splice(args.indexOf('--full'), 1)

const [base, ...paths] = args
if (!base || paths.length === 0) {
  console.error('Usage: npm run site:check -- <baseUrl> <path...> [--out <dir>] [--full] [--wait <ms>]')
  process.exit(2)
}

const SCREENS = [
  { name: 'desktop', width: 1440, height: 900, phone: false },
  { name: 'phone', width: 390, height: 844, phone: true },
  { name: 'small', width: 340, height: 700, phone: true },
]

mkdirSync(out, { recursive: true })
const browser = await chromium.launch()
let failed = 0

for (const path of paths) {
  const slug = path.replace(/^\/+|\/+$/g, '').replace(/[^a-z0-9]+/gi, '-') || 'index'
  await Promise.all(
    SCREENS.map(async (s) => {
      const page = await browser.newPage({
        viewport: { width: s.width, height: s.height },
        isMobile: s.phone,
        hasTouch: s.phone,
        deviceScaleFactor: 1,
      })
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message.slice(0, 200)))
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)))
      let status = 0
      try {
        const res = await page.goto(base.replace(/\/$/, '') + path, { waitUntil: 'networkidle', timeout: 45000 })
        status = res ? res.status() : 0
      } catch (e) {
        errors.push('did not load: ' + String(e.message).slice(0, 120))
      }
      await page.waitForTimeout(wait) // let entrance animations finish
      const info = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth
        const sticking = [...document.querySelectorAll('body *')].filter((e) => {
          const r = e.getBoundingClientRect()
          if (r.width === 0 || getComputedStyle(e).position === 'fixed') return false
          return r.right > vw + 2 || r.left < -2
        }).length
        return { vw, scrollWidth: document.documentElement.scrollWidth, sticking }
      })
      const file = `${out}/${slug}-${s.name}.png`
      await page.screenshot({ path: file, fullPage: full })
      const sideways = info.scrollWidth > info.vw + 1
      const bad = sideways || errors.length > 0 || status >= 400 || status === 0
      if (bad) failed++
      console.log(
        `${bad ? 'FAIL' : 'ok  '} ${path} ${s.name} ${s.width}px` +
          (status >= 400 || status === 0 ? `  status ${status}` : '') +
          (sideways ? `  SIDEWAYS SCROLL (${info.scrollWidth}px wide, ${info.sticking} elements past the edge)` : '') +
          (errors.length ? `\n     errors: ${[...new Set(errors)].join(' | ')}` : '') +
          `\n     ${file}`,
      )
      await page.close()
    }),
  )
}

await browser.close()
console.log(failed ? `\n${failed} page/screen checks failed.` : '\nAll pages clean on desktop, phone and small phone.')
console.log('Now look at the PNGs: a clean check does not mean it looks right.')
process.exit(failed ? 1 : 0)
