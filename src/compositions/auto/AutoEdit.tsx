// AUTO EDIT: one composition for every real-footage reel. It reads plan.json (written per video by the planner,
// content-hq editplan.ts, or by hand) and assembles scenes from the SCENE LIBRARY (src/video/scenes) over the footage:
// face-anchored camera keys + shakes, her captions (hidden during full-screen scenes), split screens, end card.
// Render: put the plan at src/compositions/auto/plan.json, then tools/shoot_edit.mjs auto-edit <frames> out.mp4
import { useTime } from '@/video/time'
import * as M from '@/video/motion'
import { faceAt, makeCamera, shakeAt, Footage, BrandCaptions, type W, type CamKey } from '@/video/components/edit'
import { SCENE_BY_ID, ThemeCtx, FootageCtx, DEFAULT_THEME, type Theme } from '@/video/scenes'
import plan from './plan.json'

type Scene = { id: string; a: number; b: number; props?: any }
export type Plan = { fps?: number; dur: number; frames: { base?: string; count: number }; videoEnd?: number
  theme?: { colors?: Partial<Theme['colors']>; fontFiles?: Partial<Record<'light' | 'bold' | 'xb' | 'display', string>> }
  caption?: { size?: number; emphSize?: number; upperEmph?: boolean; max?: number; y?: number }
  words: W[]; face: number[][]; emph?: string[]; camera?: CamKey[]; shakes?: number[][]; hideCaptions?: number[][]; scenes: Scene[] }
const P = plan as unknown as Plan
const T: Theme = { ...DEFAULT_THEME, colors: { ...DEFAULT_THEME.colors, ...(P.theme?.colors ?? {}) } }
const FF = { light: '/fonts/Montserrat-Light.ttf', bold: '/fonts/Montserrat-Bold.ttf', xb: '/fonts/Montserrat-ExtraBold.ttf', display: '/fonts/PlayfairDisplay-BlackItalic.ttf', ...(P.theme?.fontFiles ?? {}) }
const FONTS = `@font-face{font-family:${T.fonts.light};src:url(${FF.light})}@font-face{font-family:${T.fonts.bold};src:url(${FF.bold})}@font-face{font-family:${T.fonts.xb};src:url(${FF.xb})}@font-face{font-family:${T.fonts.display};src:url(${FF.display})}`
const BASE = P.frames.base ?? '/edit/f', COUNT = P.frames.count, END = P.videoEnd ?? (COUNT - 1) / (P.fps ?? 30)
const camAt = makeCamera(P.camera?.length ? P.camera : [[0, 1.0]])
const SHAKES = P.shakes ?? []
const scenes = P.scenes.filter(s => SCENE_BY_ID[s.id])
const FULL = scenes.filter(s => SCENE_BY_ID[s.id].kind === 'full'), SPLIT = scenes.filter(s => SCENE_BY_ID[s.id].kind === 'split')
const HIDE = [...(P.hideCaptions ?? []), ...FULL.map(s => [s.a, s.b]), ...scenes.filter(s => s.id === 'headline').map(s => [s.a, s.b + 0.2])]
const EMPH = new Set((P.emph ?? []).map(w => w.toLowerCase()))
const CAP = { base: { fontFamily: T.fonts.xb, fontSize: P.caption?.size ?? 70, color: T.colors.white, lineHeight: 1.12 }, emph: { fontFamily: T.fonts.display, fontSize: P.caption?.emphSize ?? 84, color: T.colors.accent, textTransform: 'uppercase' as const, letterSpacing: '-0.01em', lineHeight: 1.0 }, shadow: T.shadow, upperEmph: P.caption?.upperEmph ?? true }
export const AUTO_DUR = P.dur

function splitK(t: number) {
  for (const s of SPLIT) if (t >= s.a - 0.01 && t < s.b) { const i = M.spring(t - s.a, 22, 0.9); const o = M.ease.inOutCubic(M.cl((t - (s.b - 0.25)) / 0.25)); return M.cl(i) * (1 - o) }
  return 0
}

export default function AutoEdit() {
  const t = useTime(); const ft = Math.min(t, END)
  const face = faceAt(P.face, ft); const k = splitK(t); const full = FULL.some(s => t >= s.a + 0.35 && t < s.b - 0.25)
  const sh = shakeAt(SHAKES, t)
  return (
    <ThemeCtx.Provider value={T}><FootageCtx.Provider value={{ base: BASE, count: COUNT, face, frameT: ft }}>
      <div style={{ position: 'absolute', inset: 0, background: '#000', overflow: 'hidden' }}>
        <style>{FONTS}</style>
        <Footage base={BASE} count={COUNT} frameT={ft} scale={camAt(t) * (1 - 0.06 * k)} face={face} shake={full ? { x: 0, y: 0 } : sh} split={k} />
        {scenes.filter(s => SCENE_BY_ID[s.id].kind === 'overlay' && !full).map((s, i) => { const C = SCENE_BY_ID[s.id].C; return <C key={'o' + i} a={s.a} b={s.b} {...(s.props ?? {})} /> })}
        {SPLIT.map((s, i) => { const C = SCENE_BY_ID[s.id].C; return <C key={'s' + i} a={s.a} b={s.b} {...(s.props ?? {})} /> })}
        <BrandCaptions words={P.words} y={k > 0.5 ? 862 : (P.caption?.y ?? 1236)} emph={EMPH} style={CAP} hide={HIDE} max={P.caption?.max ?? 3} />
        {FULL.map((s, i) => { const C = SCENE_BY_ID[s.id].C; return <div key={'f' + i} style={{ position: 'absolute', inset: 0, transform: `translate(${sh.x}px, ${sh.y}px)` }}><C a={s.a} b={s.b} {...(s.props ?? {})} /></div> })}
      </div>
    </FootageCtx.Provider></ThemeCtx.Provider>
  )
}
