// Engine shared by every style family: face-locked camera, footage drawn under the family's grade, the family's captions,
// and the family's scenes from plan.json. AutoEdit hands a plan with {"style": "<family id>"} to <FamilyEdit>.
import { createContext, useContext, type CSSProperties, type ReactNode } from 'react'
import { useTime } from '../time'
import * as M from '../motion'
import { FootageCtx, type FootageInfo } from '../scenes'
import { FamilyCaptions, type Word } from '../components/Captions'
import { familyFonts, type Family } from './index'
import { type Box, type Regions, type RPoint, fullSpans, outside, pointFor, faceTrack, framesIn, screensAt, freeAt, frameAt, gesturing, toScreen, ptScreen, grow, covered } from './regions'

export const W = 1080, H = 1920
export type FamilyScene = { id: string; a: number; b: number; props?: Record<string, unknown> }
export type FamilyPlan = {
  style: string; fps?: number; dur: number; videoEnd?: number; frames: { base?: string; count: number }
  words: Word[]; face: (number | null)[][]; emph?: string[]
  /** neutral = ranges with no face to lock to (screen shots): camera stays at 1×. cuts = shot changes (smoothing and push restart there). */
  camera?: { neutral?: number[][]; cuts?: number[]; sizes?: number[]; eyesY?: number }
  hideCaptions?: number[][]; scenes: FamilyScene[]; cues?: unknown
  /** what is where (tools/frame_regions.py): faces, hands, pointing, screen footage, free space */ regions?: Regions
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

/** Where a scene's panel goes (set per scene by FamilyEdit). place(w, h, prefer) → a spot that keeps off the face, screen
 *  footage and gesturing hands for the scene's whole window (so it never jumps), or null = hide it. Order: the pointing
 *  target (anchor), the scene's preferred spot, the largest free rectangle; each tried from scale 1 down to 0.6. */
export type Spot = { left: number; top: number; scale: number; from?: [number, number]; anchored?: boolean
  /** the scene ends early here when the spot stops being clear (he leans into it) */ b?: number }
export type Placer = { place: (w: number, h: number, prefer?: { left: number; top: number }) => Spot | null; anchor: RPoint | null
  /** the on-screen face box at the scene's start: base a preferred spot on this, not on the moving face, so the spot is stable */ face: { x: number; y: number; h: number }
  /** y of the bottom of the head (chin, on screen) that holds for ~88 % of the scene's window, or null without regions */ below: number | null; anchorAt: (t: number) => { target: [number, number]; from: [number, number] } | null }
export const PlaceCtx = createContext<Placer | null>(null)
export const usePlacer = () => useContext(PlaceCtx)

export function FamilyEdit({ plan, fam }: { plan: FamilyPlan; fam: Family }) {
  const t = useTime(); const fps = plan.fps ?? 30
  const BASE = plan.frames.base ?? '/edit/f', COUNT = plan.frames.count, END = plan.videoEnd ?? (COUNT - 1) / fps
  const ft = Math.min(t, END); const R = plan.regions
  const proof = fullSpans(R)
  const faceRows = plan.face?.length ? plan.face : R ? faceTrack(R) : []
  // screen footage is PROOF: every scene is cut back to the longest piece outside the full-screen spans (dropped if too short);
  // a scene that starts within ±0.5 s of a point (or says anchor: "point") lands on the point time
  const scenes = plan.scenes.filter(s => fam.C[s.id]).flatMap(s0 => {
    const meta = fam.scene[s0.id]; const piece = outside(s0.a, s0.b, proof); if (!piece) return []
    const [a, b] = piece; if (b - a < Math.min(1.2, meta.min * 0.6)) return []
    const pt = R ? pointFor(R, a, b, s0.props?.anchor === 'point') : null
    const a2 = pt && s0.props?.anchor !== 'none' ? Math.max(a - 0.6, Math.min(pt.t, b - 1)) : a
    return [{ ...s0, a: a2, b, point: pt && s0.props?.anchor !== 'none' ? pt : null }]
  })
  const wide = scenes.filter(s => fam.scene[s.id].wide).map(s => [s.a, s.b])
  const cam = makeFamilyCamera(fam, plan, wide)
  const neutralAt = (x: number) => (plan.camera?.neutral ?? []).some(([a, b]) => x >= a && x < b) || proof.some(p => x >= p.a && x < p.b)
  const eyesY = plan.camera?.eyesY ?? fam.camera.eyesY ?? 0.32
  const faceAtT = (x: number) => faceLerp(faceRows, Math.min(x, END), plan.camera?.cuts) ?? { x: 540, y: 900, h: 480 }
  const xfAt = (x: number) => (neutralAt(Math.min(x, END)) ? { s: 1, tx: 0, ty: 0 } : lockXf(faceAtT(x), cam(x), { w: W, h: H }, eyesY))
  const neutral = neutralAt(ft); const face = faceAtT(t); const xf = xfAt(t)
  const screen = neutral ? { x: 540, y: 560, h: 0 } : { x: xf.s * face.x + xf.tx, y: xf.s * face.y + xf.ty, h: face.h * xf.s }
  const F: FootageInfo = { base: BASE, count: COUNT, face, frameT: ft, screen, xf: { A: xf.s, Bx: xf.tx, By: xf.ty } }
  const kind = (s: { id: string }) => fam.scene[s.id].kind
  const cover = scenes.filter(s => kind(s) !== 'overlay')
  const hide = [...(plan.hideCaptions ?? []), ...cover.filter(s => !fam.scene[s.id].keepCaps).map(s => [s.a, s.b]), ...scenes.filter(s => fam.scene[s.id].hideCaps).map(s => [s.a, s.b])]
  const vig = fam.grade?.vignette ?? 0

  /** Boxes (on screen) to keep off during [a, b]: face (+ hat/chin), screens, gesturing hands (first 1.2 s + every pointing hand). */
  // one list per sample: a spot must be clear in ≥ 88 % of the samples of the scene's window (a lean-in or a passing hand
  // for a moment doesn't push the panel off the screen) and always clear of screens and pointing hands
  const avoidIn = (a: number, b: number): { soft: Box[]; hard: Box[] }[] => {
    const fs = R ? framesIn(R, a, b) : []
    const out = fs.map(f => {
      const x = xfAt(f.t), soft: Box[] = [], hard: Box[] = []
      if (f.face && !neutralAt(f.t)) soft.push(grow(toScreen(f.face.box, x), 16))
      for (const s of screensAt(R!, f.t)) hard.push(grow(toScreen(s.box, neutralAt(f.t) ? { s: 1, tx: 0, ty: 0 } : x), 12))
      for (const h of gesturing(f)) (h.gesture === 'point' ? hard : soft).push(grow(toScreen(h.box, x), 10))
      return { soft, hard }
    })
    if (!fs.length && !neutralAt(a)) { const fc = faceAtT(a), x = xfAt(a); out.push({ soft: [], hard: [[x.s * fc.x + x.tx - 0.8 * fc.h * x.s, x.s * fc.y + x.ty - 1.0 * fc.h * x.s, 1.6 * fc.h * x.s, 1.7 * fc.h * x.s]] }) }
    return out
  }
  const SAFE = { x0: 24, y0: 0.07 * H, x1: W - 24, y1: 0.86 * H }
  const clear = (b: Box, vs: Box[]) => vs.every(v => covered(b, v) < 0.03 && covered(v, b) < 0.08)
  const fits = (b: Box, avoid: { soft: Box[]; hard: Box[] }[]) => b[0] >= SAFE.x0 - 1 && b[1] >= SAFE.y0 - 1 && b[0] + b[2] <= SAFE.x1 + 1 && b[1] + b[3] <= SAFE.y1 + 1
    && avoid.every(v => clear(b, v.hard)) && avoid.filter(v => !clear(b, v.soft)).length <= Math.floor(avoid.length * 0.12)
  const clampBox = (cx: number, cy: number, w: number, h: number): Box => [Math.min(Math.max(cx - w / 2, SAFE.x0), SAFE.x1 - w), Math.min(Math.max(cy - h / 2, SAFE.y0), SAFE.y1 - h), w, h]
  // spots taken by the overlays drawn this frame (scenes render before the captions, so captions can keep off them)
  const placed: Box[] = []
  const placerFor = (s: { a: number; b: number; point: RPoint | null }): Placer => {
    const anchorAt = (x: number) => { if (!s.point) return null; const v = xfAt(x); return { target: ptScreen(s.point.target, v), from: ptScreen(s.point.from, v) } }
    const fa = faceAtT(s.a), xa = xfAt(s.a)
    const face0 = neutralAt(s.a) ? { x: 540, y: 560, h: 0 } : { x: xa.s * fa.x + xa.tx, y: xa.s * fa.y + xa.ty, h: fa.h * xa.s }
    const bottoms = R ? framesIn(R, s.a, s.b).filter(f => f.face && !neutralAt(f.t)).map(f => { const v = xfAt(f.t); return toScreen(f.face!.box, v)[1] + toScreen(f.face!.box, v)[3] + 16 }).sort((p, q) => p - q) : []
    const below = bottoms.length ? bottoms[Math.min(bottoms.length - 1, Math.floor(bottoms.length * 0.88))] : null
    return {
      anchor: s.point, anchorAt, face: face0, below,
      place: (w, h, prefer) => {
        const an = anchorAt(s.a)
        // the whole window first; if nothing is clear for all of it, end the scene early (0.4 s steps, ≥ 1.2 s on screen)
        for (let end = s.b; end >= Math.min(s.b, s.a + 1.2) - 1e-6; end -= 0.4) {
        const avoid = R ? avoidIn(s.a, end) : []
        for (let k = 1; k >= 0.6 - 1e-6; k -= 0.05) {
          const sw = w * k, sh = h * k
          const cands: { b: Box; anchored?: boolean }[] = []
          if (an) { // centre on the target, pushed past it along the pointing direction so the finger points INTO the panel
            const d = s.point!.dir
            for (const m of [0.35, 0.8, 1.3]) cands.push({ b: clampBox(an.target[0] + d[0] * (sw / 2) * m, an.target[1] + d[1] * (sh / 2) * m, sw, sh), anchored: true })
          }
          if (prefer) cands.push({ b: [prefer.left + (w - sw) / 2, prefer.top, sw, sh] })
          const fr = R ? freeAt(R, s.a) : null
          if (fr) { const fb = toScreen(fr.box, xfAt(s.a)); cands.push({ b: clampBox(fb[0] + fb[2] / 2, fb[1] + fb[3] / 2, sw, sh) }) }
          if (!R && prefer) return { left: prefer.left, top: prefer.top, scale: 1 }
          for (const c of cands) if (fits(c.b, avoid)) { if (t >= s.a && t < end) placed.push(grow(c.b, 14)); return { left: c.b[0] - (w - sw) / 2, top: c.b[1], scale: k, from: an?.from, anchored: c.anchored, b: end < s.b ? end : undefined } }
        }
        }
        return null
      },
    }
  }
  /** Captions: keep off screens and gesturing hands; move into the free band, or hide when there is none. */
  const capRegion = (x: number) => {
    if (!R) return null
    const f = frameAt(R, x); const v = xfAt(x); const nt = neutralAt(x)
    const avoid: Box[] = [...screensAt(R, x).map(s => toScreen(s.box, nt ? { s: 1, tx: 0, ty: 0 } : v)), ...gesturing(f).map(h => grow(toScreen(h.box, v), 8)), ...placed]
    const fr = freeAt(R, x); return { avoid, free: fr ? toScreen(fr.box, nt ? { s: 1, tx: 0, ty: 0 } : v) : null }
  }
  const draw = (s: (typeof scenes)[number], i: number, key: string) => {
    const C = fam.C[s.id]; if (!(t >= s.a - 0.01 && t < s.b)) return null
    return <PlaceCtx.Provider key={key + i} value={placerFor(s)}><C a={s.a} b={s.b} {...(s.props ?? {})} /></PlaceCtx.Provider>
  }
  return (
    <FamilyCtx.Provider value={fam}><FootageCtx.Provider value={F}>
      <div style={{ position: 'absolute', inset: 0, background: '#000', overflow: 'hidden' }}>
        <style>{familyFonts(fam)}</style>
        <img src={frameSrc(BASE, COUNT, ft, fps)} style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, maxWidth: 'none', transformOrigin: '0 0', transform: `translate(${xf.tx}px, ${xf.ty}px) scale(${xf.s})`, filter: neutral ? undefined : fam.grade?.filter }} />
        {vig > 0 && !neutral && <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(ellipse 75% 60% at 50% 42%, transparent 55%, rgba(0,0,0,${vig}) 100%)` }} />}
        {scenes.filter(s => kind(s) === 'overlay').map((s, i) => draw(s, i, 'o'))}
        {cover.map((s, i) => draw(s, i, 'f'))}
        <FamilyCaptions words={plan.words} cfg={fam.captions} font={fam.fonts[0]?.family} hide={hide} emph={plan.emph} face={neutral ? null : screen} region={capRegion} />
      </div>
    </FootageCtx.Provider></FamilyCtx.Provider>
  )
}
