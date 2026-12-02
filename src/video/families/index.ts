// STYLE FAMILIES (Dec 2, Andrew: "our motion graphics look TERRIBLE" next to his reference reels). A family is ONE visual
// system for a whole video: its scenes, its caption look, its camera rules and the text the planner reads. Each family is a
// self-contained folder, discovered automatically:
//   src/video/families/<id>/family.json   id, name, about, palette, fonts, captions, camera, grade, planner, scenes[] (props, min/max s)
//   src/video/families/<id>/scenes.tsx    export const SCENES: Record<sceneId, Component<{a, b, ...props}>>
//   src/video/families/<id>/reference/    optional stills from the reference reel
// Drop a new folder in, rebuild, and plan.json can say {"style": "<id>"}. Nothing else needs editing.
// How to make one from a reel: docs/style-from-reference.md.
import type { ComponentType } from 'react'

export type FamilySceneMeta = { id: string; kind: 'overlay' | 'full' | 'split'; use: string; props: string; min: number; max: number
  /** captions hide while this scene is up (full scenes hide them unless keepCaps) */ hideCaps?: boolean; keepCaps?: boolean
  /** camera holds its wider framing while this scene is up (keeps the face small next to a panel) */ wide?: boolean; sfx?: string
  /** props for a sample render (times relative to the scene start; the sampler shifts them) */ example?: Record<string, unknown> }
export type CaptionCfg = { look: 'tight-build' | 'gradient-word'; size?: number; weight?: number; tracking?: string; max?: number; y?: number; color?: string; gradient?: string }
export type CameraCfg = { mode: 'face-lock' | 'static'; eyesY?: number; sizes?: number[]; alternate?: 'sentence' | 'none'; push?: number; pushMax?: number; smooth?: number }
export type FamilyMeta = {
  id: string; name: string; about: string; reference?: string
  palette: Record<string, string>
  fonts: { family: string; file: string; format?: string; weights?: string }[]
  captions: CaptionCfg; camera: CameraCfg
  /** CSS filter on the footage + vignette strength 0..1 (the family's grade) */ grade?: { filter?: string; vignette?: number }
  density: { secondsPerGraphic: number; maxFull: number; maxFullShare: number }
  planner: string
  scenes: FamilySceneMeta[]
}
export type Family = FamilyMeta & { C: Record<string, ComponentType<any>>; scene: Record<string, FamilySceneMeta> }

const metas = import.meta.glob<FamilyMeta>('./*/family.json', { eager: true, import: 'default' })
const mods = import.meta.glob<{ SCENES: Record<string, ComponentType<any>> }>('./*/scenes.tsx', { eager: true })

export const FAMILIES: Record<string, Family> = {}
for (const [path, meta] of Object.entries(metas)) {
  const dir = path.split('/')[1]; const mod = mods[`./${dir}/scenes.tsx`]
  if (!mod) { console.warn(`family ${dir}: no scenes.tsx`); continue }
  const C: Record<string, ComponentType<any>> = {}
  for (const s of meta.scenes) { if (mod.SCENES[s.id]) C[s.id] = mod.SCENES[s.id]; else console.warn(`family ${dir}: scene ${s.id} has no component`) }
  FAMILIES[meta.id] = { ...meta, C, scene: Object.fromEntries(meta.scenes.map(s => [s.id, s])) }
}
export const familyFonts = (f: FamilyMeta) => f.fonts.map(x => `@font-face{font-family:${x.family};src:url(${x.file})${x.format ? ` format('${x.format}')` : ''};font-weight:${x.weights ?? '100 900'}}`).join('')
