// FAMILY SAMPLER: every scene of a style family in a row (5 s each) over the footage served at /edit/f, using each scene's
// `example` props from family.json. For QA stills and the gallery:  tools/shoot_edit.mjs family-<id> <frames> out --stills …
import autoPlan from '../auto/plan.json'
import { FAMILIES, type Family } from '@/video/families'
import { FamilyEdit, type FamilyPlan } from '@/video/families/engine'

export const SAMPLE_SECONDS = 5
/** Shift every time in example props by t0: keys `at` / `…At`, arrays `ats`, `picks` [[t, i]], `ticks` [[row, col, t]]. */
export function shiftTimes(v: unknown, t0: number, key = ''): unknown {
  if (typeof v === 'number') return key === 'at' || /At$/.test(key) ? v + t0 : v
  if (Array.isArray(v)) {
    if (key === 'ats') return v.map(x => (typeof x === 'number' ? x + t0 : x))
    if (key === 'picks') return v.map(r => (Array.isArray(r) ? [r[0] + t0, ...r.slice(1)] : r))
    if (key === 'ticks') return v.map(r => (Array.isArray(r) ? [r[0], r[1], r[2] + t0] : r))
    return v.map(x => shiftTimes(x, t0))
  }
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, shiftTimes(x, t0, k)]))
  return v
}
export function samplePlan(fam: Family): FamilyPlan {
  const A = autoPlan as unknown as Partial<FamilyPlan>
  const scenes = fam.scenes.map((s, i) => ({ id: s.id, a: i * SAMPLE_SECONDS + 0.2, b: (i + 1) * SAMPLE_SECONDS - 0.1, props: shiftTimes(s.example ?? {}, i * SAMPLE_SECONDS + 0.2) as Record<string, unknown> }))
  return { style: fam.id, fps: 30, dur: fam.scenes.length * SAMPLE_SECONDS, frames: A.frames ?? { count: 1 }, videoEnd: A.videoEnd, words: A.words ?? [], face: A.face ?? [], camera: A.camera, regions: A.regions, scenes }
}
export function makeSampler(fam: Family) {
  const plan = samplePlan(fam)
  return function FamilySampler() { return <FamilyEdit plan={plan} fam={fam} /> }
}
export const familySamplers = () => Object.values(FAMILIES).map(f => ({ fam: f, dur: f.scenes.length * SAMPLE_SECONDS, Component: makeSampler(f) }))
