// Pieces for editing REAL footage frame by frame (talking-head reels): footage drawn from extracted frames with a
// face-anchored camera (punch-ins, jump-cut zooms, slow push, shake), split screen, face bubble, brand captions,
// headline, crack, rays, sticky note. All pure functions of time (useTime) so a shoot is deterministic.
// Used by src/compositions/gifter/ (McKinlee "worship the gifter"). Catalog: catalog/ours.json ("edit-*").
import type { CSSProperties, ReactNode } from 'react'
import { useTime } from '../time'
import * as M from '../motion'

/** Face track [[t, cx, cy, h]] (frame_map) → smoothed centre at any t. */
export function faceAt(track: number[][], t: number, win = 0.75) {
  const near = track.filter(r => Math.abs(r[0] - t) <= win)
  const use = near.length ? near : [track.reduce((a, b) => (Math.abs(b[0] - t) < Math.abs(a[0] - t) ? b : a))]
  const n = use.length
  return { x: use.reduce((s, r) => s + r[1], 0) / n, y: use.reduce((s, r) => s + r[2], 0) / n, h: use.reduce((s, r) => s + r[3], 0) / n }
}

/** Camera keys [t, scale, kind]: 'ease' = quick spring punch (≈0.15 s), 'cut' = jump cut (instant). Slow push after each key. */
export type CamKey = [number, number, ('ease' | 'cut')?]
export function makeCamera(keys: CamKey[], push = 0.010, pushMax = 0.05) {
  const K = [...keys].sort((a, b) => a[0] - b[0])
  const start: number[] = []
  const val = (i: number, t: number) => {
    const [tk, s, kind] = K[i]; const from = i === 0 ? s : start[i]
    const p = kind === 'cut' ? 1 : M.spring(t - tk, 28, 0.85)
    return M.lerp(from, s, p) + Math.min(pushMax, push * Math.max(0, t - tk))
  }
  for (let i = 0; i < K.length; i++) start[i] = i === 0 ? K[0][1] : val(i - 1, K[i][0])
  return (t: number) => { let i = 0; for (let j = 0; j < K.length; j++) if (K[j][0] <= t) i = j; return t < K[0][0] ? K[0][1] : val(i, t) }
}

/** Decaying shake from hits [t, dur, amp px]. */
export function shakeAt(hits: number[][], t: number) {
  let x = 0, y = 0
  for (const [t0, d, a] of hits) { const u = t - t0; if (u < 0 || u > d) continue; const k = a * Math.exp(-u / (d / 3.5)); x += k * Math.sin(u * 63); y += k * Math.cos(u * 47) }
  return { x, y }
}

/** Real footage from numbered frames (`${base}/0001.jpg` …). split 0..1 moves it into the lower panel (top = splitTop px). */
export function Footage({ base, fps = 30, count, scale, face, shake, split = 0, splitTop = 840, splitFaceY = 1240, frameT }: { base: string; fps?: number; count: number; scale: number; face: { x: number; y: number }; shake: { x: number; y: number }; split?: number; splitTop?: number; splitFaceY?: number; frameT?: number }) {
  const t = useTime(); const ft = frameT ?? t
  const idx = Math.max(1, Math.min(count, Math.floor(ft * fps + 1e-6) + 1))
  const dy = (splitFaceY - face.y) * split
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', clipPath: split > 0 ? `inset(${splitTop * split}px 0 0 0)` : undefined, background: '#000' }}>
      <img src={`${base}/${String(idx).padStart(4, '0')}.jpg`} style={{ position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, transformOrigin: `${face.x}px ${face.y}px`, transform: `translate(${shake.x}px, ${shake.y + dy}px) scale(${scale})` }} />
    </div>
  )
}

/** Circle of the speaker's face (keeps the person on screen during full-screen graphics). */
export function FaceBubble({ base, fps = 30, count, face, x, y, size = 300, t0, ring = '#F9F6AF', frameT }: { base: string; fps?: number; count: number; face: { x: number; y: number; h: number }; x: number; y: number; size?: number; t0: number; ring?: string; frameT?: number }) {
  const t = useTime(); const s = M.stamp(t, t0); if (t < t0) return null
  const idx = Math.max(1, Math.min(count, Math.floor((frameT ?? t) * fps + 1e-6) + 1))
  const k = (size * 0.62) / face.h
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: size, height: size, borderRadius: '50%', overflow: 'hidden', border: `8px solid ${ring}`, boxShadow: '0 18px 50px rgba(0,0,0,.35)', transform: `scale(${s.s})`, opacity: s.op }}>
      <img src={`${base}/${String(idx).padStart(4, '0')}.jpg`} style={{ position: 'absolute', width: 1080 * k, height: 1920 * k, left: size / 2 - 8 - face.x * k, top: size / 2 - 8 - face.y * k, maxWidth: 'none' }} />
    </div>
  )
}

export type W = [string, number, number]
export type CapStyle = { base: CSSProperties; emph: CSSProperties; shadow: string; upperEmph?: boolean }
/** Brand captions: phrases of ≤3 words, each word pops in at its spoken time; emphasis words in the brand's display face. */
export function BrandCaptions({ words, y, emph, style, hide = [], max = 3 }: { words: W[]; y: number; emph: Set<string>; style: CapStyle; hide?: number[][]; max?: number }) {
  const t = useTime()
  if (hide.some(([a, b]) => t >= a && t < b)) return null
  const ph: W[][] = []; let cur: W[] = []
  for (const w of words) { const last = cur[cur.length - 1]; if (cur.length && (cur.length >= max || w[1] - last[2] > 0.35 || /[,.?!]$/.test(last[0]))) { ph.push(cur); cur = [] } cur.push(w) }
  if (cur.length) ph.push(cur)
  const i = ph.findIndex((p, k) => p[0][1] - 0.02 <= t && t < (ph[k + 1] ? Math.min(ph[k + 1][0][1] - 0.02, p[p.length - 1][2] + 0.6) : p[p.length - 1][2] + 0.6))
  if (i < 0) return null
  const P = ph[i]
  return (
    <div style={{ position: 'absolute', left: 40, right: 40, top: y, textAlign: 'center', lineHeight: 1.05 }}>
      {P.map((w, k) => {
        const clean = w[0].replace(/[,.!]$/, ''); const key = clean.toLowerCase().replace(/[^a-z']/g, '')
        const isE = emph.has(key); const u = M.ease.outQuart((t - w[1] + 0.02) / 0.09)
        if (t < w[1] - 0.02) return <span key={k} style={{ display: 'inline-block', margin: '0 .13em', opacity: 0, ...(isE ? style.emph : style.base) }}>{isE && style.upperEmph ? clean.toUpperCase() : clean}</span>
        return <span key={k} style={{ display: 'inline-block', margin: '0 .13em', opacity: u, transform: `translateY(${(1 - u) * 10}px) scale(${0.94 + 0.06 * u})`, textShadow: style.shadow, ...(isE ? style.emph : style.base) }}>{isE && style.upperEmph ? clean.toUpperCase() : clean}</span>
      })}
    </div>
  )
}

/** Hairline cracks radiating from a point, drawn over `draw` seconds, fading out at `out`. */
export function Crack({ t0, x, y, out, color = '#fff', seed = 3 }: { t0: number; x: number; y: number; out: number; color?: string; seed?: number }) {
  const t = useTime(); if (t < t0 || t > out + 0.3) return null
  const draw = M.ease.outCubic((t - t0) / 0.16), op = 1 - M.cl((t - out) / 0.3)
  let r = seed; const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280)
  const lines: string[] = []
  for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2 + rnd() * 0.4; let px = x, py = y, d = `M${px},${py}`; for (let s = 0; s < 5; s++) { const L = 60 + rnd() * 120; px += Math.cos(a + (rnd() - 0.5) * 0.7) * L; py += Math.sin(a + (rnd() - 0.5) * 0.7) * L; d += ` L${px.toFixed(0)},${py.toFixed(0)}` } lines.push(d) }
  return <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0, opacity: op }}>{lines.map((d, i) => <path key={i} d={d} fill="none" stroke={color} strokeWidth={i % 3 ? 3 : 5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} style={{ filter: 'drop-shadow(0 0 4px rgba(0,0,0,.6))' }} />)}</svg>
}

/** Slowly turning light rays behind a hero element. */
export function Rays({ t0, x, y, r = 420, color = '#F9F6AF', out }: { t0: number; x: number; y: number; r?: number; color?: string; out?: number }) {
  const t = useTime(); if (t < t0) return null
  const op = M.ease.outCubic((t - t0) / 0.5) * (out != null ? 1 - M.cl((t - out) / 0.3) : 1); if (op <= 0) return null
  return <div style={{ position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: '50%', opacity: op * 0.9, transform: `rotate(${(t - t0) * 14}deg) scale(${0.8 + 0.2 * op})`, background: `repeating-conic-gradient(from 0deg, ${color}66 0deg 9deg, transparent 9deg 22deg)`, WebkitMaskImage: 'radial-gradient(circle, #000 15%, transparent 70%)', maskImage: 'radial-gradient(circle, #000 15%, transparent 70%)' }} />
}

/** Full-screen panel that slides in (from the right, motion blur) at `a` and lifts away during the last 0.22 s before `b`. */
export function Panel({ a, b, bg, children, from = 'right' }: { a: number; b: number; bg: string; children: ReactNode; from?: 'right' | 'top' }) {
  const t = useTime(); if (t < a - 0.001 || t >= b) return null
  const s = M.cardSlide(t, a, from === 'right' ? 1080 : 900, 26, 0.86)
  const out = M.ease.outCubic(M.cl((t - (b - 0.22)) / 0.22) ** 1.6)
  const tx = from === 'right' ? s.x : 0, ty = (from === 'top' ? -s.x : 0) - out * 1920
  return <div style={{ position: 'absolute', inset: 0, background: bg, transform: `translate(${tx}px, ${ty}px)`, filter: s.blurX > 0.6 ? `blur(${Math.min(10, s.blurX / 2)}px)` : undefined, overflow: 'hidden' }}>{children}</div>
}

/** A word that appears exactly when it is spoken (opacity + rise). */
export function Said({ at, children, style, dy = 26 }: { at: number; children: ReactNode; style?: CSSProperties; dy?: number }) {
  const t = useTime(); const u = M.ease.outQuart((t - at) / 0.22)
  return <span style={{ display: 'inline-block', opacity: t < at ? 0 : u, transform: `translateY(${(1 - u) * dy}px)`, filter: u < 0.95 ? `blur(${(1 - u) * 6}px)` : undefined, ...style }}>{children}</span>
}

/** Marker underline / strike drawn at t0 (width of its parent). */
export function Marker({ t0, color, top = '78%', h = 18, dur = 0.3 }: { t0: number; color: string; top?: string; h?: number; dur?: number }) {
  const t = useTime(); const k = M.ease.outCubic((t - t0) / dur); if (t < t0) return null
  return <span style={{ position: 'absolute', left: -6, right: -6, top, height: h, background: color, transformOrigin: '0 50%', transform: `scaleX(${k}) rotate(-1.2deg)`, borderRadius: h / 2, zIndex: -1 }} />
}
