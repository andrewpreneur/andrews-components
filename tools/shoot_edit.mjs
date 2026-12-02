#!/usr/bin/env node
// Render a composition that edits REAL footage: frames from a folder are served at /edit/f, every frame waits for its
// images + fonts, and JPEG screenshots stream straight into ffmpeg (no frames on disk). Silent MP4; mix audio after.
//   node tools/shoot_edit.mjs <compId> <framesDir> <out.mp4> [--fmt 9:16] [--fps 30] [--workers 4] [--from s] [--to s] [--stills t1,t2]
import { spawn, execSync } from 'node:child_process'
import { mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url); const { chromium } = require('playwright')
const args = process.argv.slice(2); const flag = (k, d) => { const i = args.indexOf(k); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v }
const fmt = flag('--fmt', '9:16'), fps = +flag('--fps', 30), workers = +flag('--workers', 4), from = flag('--from', null), to = flag('--to', null), stills = flag('--stills', null), port = +flag('--port', 4181 + Math.floor(Math.random() * 400)), slice = flag('--slice', null), nobuild = args.includes('--nobuild'), rangeOnly = args.includes('--range')
const [id, frames, out] = args.filter(a => !a.startsWith('--'))
const SIZE = { '16:9': [1920, 1080], '9:16': [1080, 1920], '4:5': [1080, 1350], '1:1': [1080, 1080] }[fmt]
if (!nobuild) execSync('npx vite build --logLevel error', { stdio: 'inherit' })
mkdirSync('dist/edit', { recursive: true }); rmSync('dist/edit/f', { force: true, recursive: true }); symlinkSync(frames, 'dist/edit/f')
const srv = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort'], { stdio: 'ignore' })
const stop = () => { srv.kill(); try { execSync(`pkill -f "vite preview --port ${port} "`) } catch {} }   // npx AND its vite child (else the port stays taken)
for (let i = 0; i < 120; i++) { try { const r = await fetch(`http://localhost:${port}/`); if (r.ok) break } catch {} await new Promise(r => setTimeout(r, 250)) }   // wait until it answers (≤30 s)
const url = `http://localhost:${port}/?comp=${id}&fmt=${encodeURIComponent(fmt)}`
const settle = async (p, t) => p.evaluate(async t => { window.render(t); await new Promise(r => requestAnimationFrame(() => r())); await Promise.all([...document.images].map(i => i.complete ? (i.naturalWidth ? i.decode().catch(() => {}) : null) : new Promise(r => { i.onload = i.onerror = r; setTimeout(r, 15000) }))); await document.fonts.ready }, t)
const open = async b => { const p = await b.newPage({ viewport: { width: SIZE[0], height: SIZE[1] } }); await p.goto(url); await p.waitForFunction(() => window.READY); await p.evaluate(() => Promise.all(['46px MontL', '46px MontB', '46px MontXB', '46px PlayBI'].map(f => document.fonts.load(f)))); await p.evaluate(() => Promise.all([...document.fonts].map(f => f.load().catch(() => {})))); return p }
try {
  const b = await chromium.launch(); const probe = await open(b); const dur = await probe.evaluate(() => window.DUR)
  if (stills) { for (const s of stills.split(',')) { await settle(probe, +s); await probe.screenshot({ path: `${out}_${s}.jpg`, type: 'jpeg', quality: 85 }) } console.log('stills done'); await b.close(); stop(); process.exit(0) }
  await probe.close()
  let f0 = Math.round((from ? +from : 0) * fps), f1 = Math.round((to ? +to : dur) * fps)
  if (slice) { const [k, n] = slice.split('/').map(Number); const tot = f1 - f0, per = Math.ceil(tot / n); const a = f0 + (k - 1) * per; f1 = Math.min(f1, a + per); f0 = a }   // --slice K/N (1-based): this machine's share
  if (rangeOnly) { console.log(`RANGE ${f0} ${f1}`); await b.close(); stop(); process.exit(0) }
  const N = f1 - f0, q = Math.ceil(N / workers)
  const parts = []; const tmp = `${out}.parts`; mkdirSync(tmp, { recursive: true }); const t0 = Date.now()
  await Promise.all([...Array(workers)].map(async (_, k) => {
    const a = f0 + k * q, z = Math.min(f1, a + q); if (a >= z) return
    const part = `${tmp}/p${k}.mp4`; parts[k] = part
    const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-pix_fmt', 'yuv420p', part], { stdio: ['pipe', 'inherit', 'inherit'] })
    const p = await open(b)
    for (let i = a; i < z; i++) { await settle(p, i / fps); const buf = await p.screenshot({ type: 'jpeg', quality: 92 }); if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r)); if (k === 0 && (i - a) % 150 === 0) console.log(`frame ${i - a}/${z - a} (${((Date.now() - t0) / 1000).toFixed(0)} s)`) }
    ff.stdin.end(); await new Promise(r => ff.on('close', r)); await p.close()
  }))
  await b.close()
  writeFileSync(`${tmp}/list.txt`, parts.filter(Boolean).map(p => `file '${p.split('/').pop()}'`).join('\n'))
  execSync(`ffmpeg -loglevel error -y -f concat -safe 0 -i ${tmp}/list.txt -c copy ${out}`)
  rmSync(tmp, { recursive: true, force: true }); console.log(`wrote ${out} (${N} frames in ${((Date.now() - t0) / 1000).toFixed(0)} s)`)
} finally { stop() }
