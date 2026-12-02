// Engine shared by every style family: face-locked camera, footage drawn under the family's grade, the family's captions,
// and the family's scenes from plan.json. AutoEdit hands a plan with {"style": "<family id>"} to <FamilyEdit>.
import { createContext, useContext, type CSSProperties, type ReactNode } from 'react'
import { useTime } from '../time'
import * as M from '../motion'
import { FootageCtx, type FootageInfo } from '../scenes'
import { FamilyCaptions, type Word } from '../components/Captions'
import { familyFonts, type Family } from './index'

export const W = 1080, H = 1920
export type FamilyScene = { id: string; a: number; b: number; props?: Record<string, unknown> }
export type FamilyPlan = {
  style: string; fps?: number; dur: number; videoEnd?: number; frames: { base?: string; count: number }
  words: Word[]; face: (number | null)[][]; emph?: string[]
  /** neutral = ranges with no face to lock to (screen shots): camera stays at 1×. cuts = shot changes (smoothing and push restart there). */
  camera?: { neutral?: number[][]; cuts?: number[]; sizes?: number[]; eyesY?: number }
  hideCaptions?: number[][]; scenes: FamilyScene[]; cues?: unknown
}

/** The family being rendered (palette, fonts) for its scenes. */
export const FamilyCtx = createContext<Family | null>(null)
export const useFamily = () => useContext(FamilyCtx)

type Face = { x: number; y: number; h: number }
/** Face at t from a sampled track [[t, cx, cy, h]] (rows with nulls skipped), never mixing samples across shot cuts. */
export function faceLerp(track: (number | null)[][], t: number, cuts: number[] = []): Face | null {
  const rows = track.filter(r => r[1] != null) as number[][]
  const lo = Math.max(0, ...cuts.filter(c => c <= t)), hi = Math.min(1e9, ...cuts.filter(c => c > t))
  const shot = rows.filter(r => r[0] >= lo - 1e-6 && r[0] < hi)
  if (!shot.length) return null
  let i = shot.findIndex(r => r[0] > t)
  if (i <= 0) { const r = i === 0 ? shot[0] : shot[shot.length - 1]; return { x: r[1], y: r[2], h: r[3] } }
  const A = shot[i - 1], B = shot[i], k = (t - A[0]) / Math.max(1e-6, B[0] - A[0])
  return { x: M.lerp(A[1], B[1], k), y: M.lerp(A[2], B[2], k), h: M.lerp(A[3], B[3], k) }
}

/** Scale + translate that puts the eyes at (cx, eyesY·h) of a w×h box, clamped so the footage always covers the box. */
export function lockXf(face: Face, s: number, box: { w: number; h: number }, eyesY: number, cx = box.w / 2) {
  const sw = W * s, sh = H * s; const ex = face.x, ey = face.y - 0.1 * face.h
  const tx = M.cl(cx - s * ex, box.w - sw, 0), ty = M.cl(eyesY * box.h - s * ey, box.h - sh, 0)
  return { s, tx, ty }
}

/** Camera: framing alternates between sizes on sentence boundaries (hard cut), slow push-in inside a shot. */
export function makeFamilyCamera(fam: Family, plan: FamilyPlan, wide: number[][]) {
  const cfg = fam.camera; const sizes = plan.camera?.sizes ?? cfg.sizes ?? [1.1, 1.25]
  const sent: number[] = []
  plan.words.forEach((w, i) => { const nx = plan.words[i + 1]; if (nx && /[.?!]$/.test(w[0])) sent.push(nx[1] - 0.04) })
  const cuts = plan.camera?.cuts ?? []
  const edges = [...sent, ...cuts, ...wide.flat()].sort((a, b) => a - b)
  return (t: number) => {
    if (cfg.mode === 'static') return 1
    const isWide = wide.some(([a, b]) => t >= a && t < b)
    const n = cfg.alternate === 'none' ? 0 : sent.filter(x => x <= t).length
    const base = isWide ? sizes[0] : sizes[n % sizes.length]
    const k0 = edges.filter(x => x <= t).pop() ?? 0
    return base + Math.min(cfg.pushMax ?? 0.04, (cfg.push ?? 0) * (t - k0))
  }
}

const frameSrc = (base: string, count: number, ft: number, fps = 30) => `${base}/${String(Math.max(1, Math.min(count, Math.floor(ft * fps + 1e-6) + 1))).padStart(4, '0')}.jpg`

/** The speaker's footage inside any box (split screens, framed speaker), eyes locked at eyesY of the box. */
export function SpeakerFrame({ x, y, w, h, eyesY = 0.3, zoom = 1, style, children }: { x: number; y: number; w: number; h: number; eyesY?: number; zoom?: number; style?: CSSProperties; children?: ReactNode }) {
  const F = useContext(FootageCtx); const fam = useFamily(); if (!F) return null
  const s0 = Math.max(w / W, h / H) * zoom * 1.12
  const { s, tx, ty } = lockXf(F.face, s0, { w, h }, eyesY)
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, overflow: 'hidden', ...style }}>
      <img src={frameSrc(F.base, F.count, F.frameT)} style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, maxWidth: 'none', transformOrigin: '0 0', transform: `translate(${tx}px, ${ty}px) scale(${s})`, filter: fam?.grade?.filter }} />
      {children}
    </div>
  )
}

export function FamilyEdit({ plan, fam }: { plan: FamilyPlan; fam: Family }) {
  const t = useTime(); const fps = plan.fps ?? 30
  const BASE = plan.frames.base ?? '/edit/f', COUNT = plan.frames.count, END = plan.videoEnd ?? (COUNT - 1) / fps
  const ft = Math.min(t, END)
  const scenes = plan.scenes.filter(s => fam.C[s.id])
  const wide = scenes.filter(s => fam.scene[s.id].wide).map(s => [s.a, s.b])
  const cam = makeFamilyCamera(fam, plan, wide)
  const neutral = (plan.camera?.neutral ?? []).some(([a, b]) => ft >= a && ft < b)
  const face = faceLerp(plan.face, ft, plan.camera?.cuts) ?? { x: 540, y: 900, h: 480 }
  const eyesY = plan.camera?.eyesY ?? fam.camera.eyesY ?? 0.32
  const xf = neutral ? { s: 1, tx: 0, ty: 0 } : lockXf(face, cam(t), { w: W, h: H }, eyesY)
  const screen = neutral ? { x: 540, y: 560, h: 0 } : { x: xf.s * face.x + xf.tx, y: xf.s * face.y + xf.ty, h: face.h * xf.s }
  const F: FootageInfo = { base: BASE, count: COUNT, face, frameT: ft, screen, xf: { A: xf.s, Bx: xf.tx, By: xf.ty } }
  const kind = (s: { id: string }) => fam.scene[s.id].kind
  const cover = scenes.filter(s => kind(s) !== 'overlay')
  const hide = [...(plan.hideCaptions ?? []), ...cover.filter(s => !fam.scene[s.id].keepCaps).map(s => [s.a, s.b]), ...scenes.filter(s => fam.scene[s.id].hideCaps).map(s => [s.a, s.b])]
  const vig = fam.grade?.vignette ?? 0
  return (
    <FamilyCtx.Provider value={fam}><FootageCtx.Provider value={F}>
      <div style={{ position: 'absolute', inset: 0, background: '#000', overflow: 'hidden' }}>
        <style>{familyFonts(fam)}</style>
        <img src={frameSrc(BASE, COUNT, ft, fps)} style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, maxWidth: 'none', transformOrigin: '0 0', transform: `translate(${xf.tx}px, ${xf.ty}px) scale(${xf.s})`, filter: fam.grade?.filter }} />
        {vig > 0 && <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(ellipse 75% 60% at 50% 42%, transparent 55%, rgba(0,0,0,${vig}) 100%)` }} />}
        {scenes.filter(s => kind(s) === 'overlay').map((s, i) => { const C = fam.C[s.id]; return t >= s.a - 0.01 && t < s.b ? <C key={'o' + i} a={s.a} b={s.b} {...(s.props ?? {})} /> : null })}
        {cover.map((s, i) => { const C = fam.C[s.id]; return t >= s.a - 0.01 && t < s.b ? <C key={'f' + i} a={s.a} b={s.b} {...(s.props ?? {})} /> : null })}
        <FamilyCaptions words={plan.words} cfg={fam.captions} font={fam.fonts[0]?.family} hide={hide} emph={plan.emph} face={neutral ? null : screen} />
      </div>
    </FootageCtx.Provider></FamilyCtx.Provider>
  )
}
