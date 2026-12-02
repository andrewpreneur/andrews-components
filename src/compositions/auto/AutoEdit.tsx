// AUTO EDIT: one composition for every real-footage reel. It reads plan.json (written per video by the planner,
// content-hq editplan.ts, or by hand) and assembles scenes from the SCENE LIBRARY (src/video/scenes) over the footage:
// face-anchored camera keys + shakes, her captions (hidden during full-screen scenes), split screens, end card.
// Render: put the plan at src/compositions/auto/plan.json, then tools/shoot_edit.mjs auto-edit <frames> out.mp4
// plan.style = a style family id (src/video/families/<id>): the whole video then uses ONLY that family's scenes, captions
// and camera (FamilyEdit). No style = the original scene library below.
import { useTime } from '@/video/time'
import * as M from '@/video/motion'
import { faceAt, makeCamera, shakeAt, Footage, BrandCaptions, type W, type CamKey } from '@/video/components/edit'
import { SCENE_BY_ID, ThemeCtx, FootageCtx, DEFAULT_THEME, type Theme } from '@/video/scenes'
import { SHOW_FONTS } from '@/video/scenes/showreel'
import plan from './plan.json'
import { FAMILIES } from '@/video/families'
import { FamilyEdit, type FamilyPlan } from '@/video/families/engine'

type Scene = { id: string; a: number; b: number; props?: any }
export type Plan = { style?: string; fps?: number; dur: number; frames: { base?: string; count: number }; videoEnd?: number
  theme?: { colors?: Partial<Theme['colors']>; fontFiles?: Partial<Record<'light' | 'bold' | 'xb' | 'display', string>> }
  caption?: { size?: number; emphSize?: number; upperEmph?: boolean; max?: number; y?: number }
  words: W[]; face: number[][]; emph?: string[]; camera?: CamKey[]; shakes?: number[][]; hideCaptions?: number[][]; scenes: Scene[]
  /** optional person matte frames (person black, background white) for depth words */ matte?: { base: string } }
const P = plan as unknown as Plan
const T: Theme = { ...DEFAULT_THEME, colors: { ...DEFAULT_THEME.colors, ...(P.theme?.colors ?? {}) } }
const FF = { light: '/fonts/Montserrat-Light.ttf', bold: '/fonts/Montserrat-Bold.ttf', xb: '/fonts/Montserrat-ExtraBold.ttf', display: '/fonts/PlayfairDisplay-BlackItalic.ttf', ...(P.theme?.fontFiles ?? {}) }
const FONTS = `@font-face{font-family:${T.fonts.light};src:url(${FF.light})}@font-face{font-family:${T.fonts.bold};src:url(${FF.bold})}@font-face{font-family:${T.fonts.xb};src:url(${FF.xb})}@font-face{font-family:${T.fonts.display};src:url(${FF.display})}` +
  `@font-face{font-family:${SHOW_FONTS.heavy};src:url(/fonts/InterVariable-opsz-wght-latin.woff2) format('woff2');font-weight:100 900}@font-face{font-family:${SHOW_FONTS.pixel};src:url(/fonts/Silkscreen-Regular.ttf)}@font-face{font-family:${SHOW_FONTS.script};src:url(/fonts/GreatVibes-Regular.ttf)}`
const BASE = P.frames.base ?? '/edit/f', COUNT = P.frames.count, END = P.videoEnd ?? (COUNT - 1) / (P.fps ?? 30)
const camAt = makeCamera(P.camera?.length ? P.camera : [[0, 1.0]])
const SHAKES = P.shakes ?? []
const scenes = P.scenes.filter(s => SCENE_BY_ID[s.id])
const FULL = scenes.filter(s => SCENE_BY_ID[s.id].kind === 'full'), SPLIT = scenes.filter(s => SCENE_BY_ID[s.id].kind === 'split')
const ROOM = scenes.filter(s => SCENE_BY_ID[s.id].room != null), FX = scenes.filter(s => SCENE_BY_ID[s.id].fx)
const HIDE = [...(P.hideCaptions ?? []), ...FULL.map(s => [s.a, s.b]), ...scenes.filter(s => s.id === 'headline').map(s => [s.a, s.b + 0.2]), ...scenes.filter(s => SCENE_BY_ID[s.id].hideCaps).map(s => [s.a - 0.05, s.b + 0.1])]
const EMPH = new Set((P.emph ?? []).map(w => w.toLowerCase()))
const CAP = { base: { fontFamily: T.fonts.xb, fontSize: P.caption?.size ?? 70, color: T.colors.white, lineHeight: 1.12 }, emph: { fontFamily: T.fonts.display, fontSize: P.caption?.emphSize ?? 84, color: T.colors.accent, textTransform: 'uppercase' as const, letterSpacing: '-0.01em', lineHeight: 1.0 }, shadow: T.shadow, upperEmph: P.caption?.upperEmph ?? true }
export const AUTO_DUR = P.dur

function splitK(t: number) {
  for (const s of SPLIT) if (t >= s.a - 0.01 && t < s.b) { const i = M.spring(t - s.a, 22, 0.9); const o = M.ease.inOutCubic(M.cl((t - (s.b - 0.25)) / 0.25)); return M.cl(i) * (1 - o) }
  return 0
}

/** Room shrink: while a `room` scene runs the footage scales down about (540, 1800) until the head top is at the scene's
 *  room y (8-frame spring in, like the @aslaniedits pull-out; 0.25 s back). 1 = no shrink. */
const RO = { x: 540, y: 1800 }
function roomR(t: number, headTop: number) {
  for (const s of ROOM) if (t >= s.a - 0.01 && t < s.b) {
    const want = SCENE_BY_ID[s.id].room!; if (headTop >= want) return 1
    const r = Math.max(0.5, (RO.y - want) / Math.max(1, RO.y - headTop))
    const i = M.spring(t - s.a, 26, 0.9), o = M.ease.inOutCubic(M.cl((t - (s.b - 0.25)) / 0.25)); return M.lerp(1, r, M.cl(i) * (1 - o))
  }
  return 1
}

const FAM = P.style ? FAMILIES[P.style] : undefined
if (P.style && !FAM) console.warn(`plan.style ${P.style}: no such family (have ${Object.keys(FAMILIES).join(', ')})`)

export default function AutoEdit() {
  if (FAM) return <FamilyEdit plan={P as unknown as FamilyPlan} fam={FAM} />
  return <LibraryEdit />
}

function LibraryEdit() {
  const t = useTime(); const ft = Math.min(t, END)
  const face = faceAt(P.face, ft); const k = splitK(t); const full = FULL.some(s => t >= s.a + 0.35 && t < s.b - 0.25)
  const sh = shakeAt(SHAKES, t); const cs = camAt(t) * (1 - 0.06 * k); const shk = full ? { x: 0, y: 0 } : sh
  // footage pixel p → screen: camera (scale cs about the face, + shake), then room shrink r about RO
  const r = roomR(t, face.y - 0.78 * face.h * cs)
  const A = cs * r, Bx = RO.x + (face.x - face.x * cs + shk.x - RO.x) * r, By = RO.y + (face.y - face.y * cs + shk.y - RO.y) * r
  const screen = { x: A * face.x + Bx, y: A * face.y + By, h: face.h * A }
  const shrunk = r < 0.999
  return (
    <ThemeCtx.Provider value={T}><FootageCtx.Provider value={{ base: BASE, count: COUNT, face, frameT: ft, screen, xf: { A, Bx, By }, matte: P.matte?.base }}>
      <div style={{ position: 'absolute', inset: 0, background: '#000', overflow: 'hidden' }}>
        <style>{FONTS}</style>
        {shrunk && <div style={{ position: 'absolute', inset: -60, filter: 'blur(38px) brightness(0.62) saturate(1.1)' }}><Footage base={BASE} count={COUNT} frameT={ft} scale={1.25} face={face} shake={{ x: 0, y: 0 }} /></div>}
        <div style={{ position: 'absolute', inset: 0, transformOrigin: `${RO.x}px ${RO.y}px`, transform: shrunk ? `scale(${r})` : undefined, borderRadius: shrunk ? 40 * (1 - r) / 0.5 : undefined, overflow: 'hidden', boxShadow: shrunk ? '0 30px 80px rgba(0,0,0,.45)' : undefined }}>
          <Footage base={BASE} count={COUNT} frameT={ft} scale={cs} face={face} shake={shk} split={k} />
        </div>
        {scenes.filter(s => SCENE_BY_ID[s.id].kind === 'overlay' && !SCENE_BY_ID[s.id].fx && !full).map((s, i) => { const C = SCENE_BY_ID[s.id].C; return <C key={'o' + i} a={s.a} b={s.b} {...(s.props ?? {})} /> })}
        {SPLIT.map((s, i) => { const C = SCENE_BY_ID[s.id].C; return <C key={'s' + i} a={s.a} b={s.b} {...(s.props ?? {})} /> })}
        <BrandCaptions words={P.words} y={k > 0.5 ? 862 : shrunk ? 1560 : (P.caption?.y ?? 1236)} emph={EMPH} style={CAP} hide={HIDE} max={P.caption?.max ?? 3} />
        {FULL.map((s, i) => { const C = SCENE_BY_ID[s.id].C; return <div key={'f' + i} style={{ position: 'absolute', inset: 0, transform: `translate(${sh.x}px, ${sh.y}px)` }}><C a={s.a} b={s.b} {...(s.props ?? {})} /></div> })}
        {FX.map((s, i) => { const C = SCENE_BY_ID[s.id].C; return <C key={'x' + i} a={s.a} b={s.b} {...(s.props ?? {})} /> })}
      </div>
    </FootageCtx.Provider></ThemeCtx.Provider>
  )
}
