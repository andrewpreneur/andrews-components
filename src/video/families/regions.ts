// REGIONS: what is where in the footage (tools/frame_regions.py → regions.json → plan.json "regions"). The engine uses it so
// graphics land where he points, never cover screen footage (a screen span is PROOF), and captions/panels never sit on a
// gesturing hand. Pure functions; boxes are [x, y, w, h].
export type Box = [number, number, number, number]
export type RHand = { box: Box; tip: [number, number]; wrist: [number, number]; gesture: 'point' | 'open' | 'fist' | 'thumb' | 'other'; dir: [number, number] }
export type RFrame = { t: number; face: { box: Box; eyes: [number, number] } | null; hands: RHand[]; held: { box: Box; label: string; score: number }[]; text: number; edges: number }
export type RPoint = { t: number; a: number; b: number; from: [number, number]; dir: [number, number]; target: [number, number]; on: 'space' | 'edge' | 'screen' }
export type RScreen = { a: number; b: number; box: Box; kind: 'full' | 'held' }
export type RFree = { a: number; b: number; box: Box }
export type Regions = { version: number; w: number; h: number; fps?: number; step: number; dur: number; frames: RFrame[]; points: RPoint[]; screens: RScreen[]; free: RFree[] }

export const area = (b: Box) => Math.max(0, b[2]) * Math.max(0, b[3])
export function inter(a: Box, b: Box) { const x0 = Math.max(a[0], b[0]), y0 = Math.max(a[1], b[1]), x1 = Math.min(a[0] + a[2], b[0] + b[2]), y1 = Math.min(a[1] + a[3], b[1] + b[3]); return Math.max(0, x1 - x0) * Math.max(0, y1 - y0) }
/** Share of `a` covered by `b`. */
export const covered = (a: Box, b: Box) => inter(a, b) / Math.max(1, area(a))
export const grow = (b: Box, px: number): Box => [b[0] - px, b[1] - px, b[2] + 2 * px, b[3] + 2 * px]
export type Xf = { s: number; tx: number; ty: number }
export const toScreen = (b: Box, x: Xf): Box => [b[0] * x.s + x.tx, b[1] * x.s + x.ty, b[2] * x.s, b[3] * x.s]
export const ptScreen = (p: [number, number], x: Xf): [number, number] => [p[0] * x.s + x.tx, p[1] * x.s + x.ty]

export function frameAt(R: Regions, t: number) {
  const F = R.frames; if (!F.length) return null
  let lo = 0, hi = F.length - 1
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (F[m].t <= t) lo = m; else hi = m }
  return Math.abs(F[hi].t - t) < Math.abs(F[lo].t - t) ? F[hi] : F[lo]
}
export const framesIn = (R: Regions, a: number, b: number) => R.frames.filter(f => f.t >= a - 1e-6 && f.t < b)
/** Full-frame screen spans (the footage IS a screen): proof, nothing goes over them. */
export const fullSpans = (R?: Regions) => (R?.screens ?? []).filter(s => s.kind === 'full' || area(s.box) > 0.5 * R!.w * R!.h)
export const screensAt = (R: Regions, t: number) => R.screens.filter(s => s.a <= t && t < s.b)
export const freeAt = (R: Regions, t: number) => R.free.find(f => f.a <= t && t < f.b) ?? null
/** Hands gesturing AT something (pointing): captions and panels keep off them. Talking hands (open, fist) may pass under a
 *  panel, as in the references. */
export const gesturing = (f: RFrame | null) => (f?.hands ?? []).filter(h => h.gesture === 'point')

/** [a, b] minus the spans → the longest piece left (or null). */
export function outside(a: number, b: number, spans: { a: number; b: number }[]) {
  let pieces: [number, number][] = [[a, b]]
  for (const s of spans) pieces = pieces.flatMap(([x, y]) => (s.b <= x || s.a >= y ? [[x, y]] : [[x, Math.min(y, s.a)], [Math.max(x, s.b), y]]).filter(([p, q]) => q - p > 1e-3) as [number, number][])
  return pieces.sort((p, q) => q[1] - q[0] - (p[1] - p[0]))[0] ?? null
}
/** Face track rows [t, cx, cy, h] from regions (eyes + head width), for plans that carry no face track. */
export const faceTrack = (R: Regions) => R.frames.map(f => (f.face ? [f.t, f.face.eyes[0], f.face.eyes[1] + 0.1 * f.face.box[2] / 1.16, f.face.box[2] / 1.16] : [f.t, null, null, null]))
/** The point event a scene should anchor to: explicit anchor "point" → the event nearest its start inside its window; else
 *  automatic when an event starts within ±0.5 s of the scene. Points at screen footage never anchor. */
export function pointFor(R: Regions | undefined, a: number, b: number, explicit: boolean) {
  const P = (R?.points ?? []).filter(p => p.on !== 'screen')
  const near = P.filter(p => Math.abs(p.t - a) <= 0.5).sort((x, y) => Math.abs(x.t - a) - Math.abs(y.t - a))[0]
  if (near) return near
  if (explicit) return P.filter(p => p.t >= a - 0.5 && p.t < b).sort((x, y) => x.t - y.t)[0] ?? null
  return null
}
