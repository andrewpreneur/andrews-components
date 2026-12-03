// Karaoke captions from word timings [[word, start, end], ...] (ElevenLabs Scribe / TTS alignment / faster-whisper).
// Phrases of 2–4 words, break on >0.3s pause or punctuation; active word in the accent colour.
import type { CSSProperties } from 'react'
import { useTime } from '../time'
import { ease } from '../motion'

export type Word = [string, number, number]
export function phrases(words: Word[], max = 4, gap = 0.3) {
  const ph: Word[][] = []; let cur: Word[] = []
  for (const w of words) { const last = cur[cur.length - 1]; if (cur.length && (cur.length >= max || w[1] - last[2] > gap || /[,.?!:]$/.test(last[0]))) { ph.push(cur); cur = [] } cur.push(w) }
  if (cur.length) ph.push(cur)
  return ph.map((p, i) => { const nx = ph[i + 1]; const end = nx ? Math.min(p[p.length - 1][2] + 0.35, nx[0][1] - 0.03) : p[p.length - 1][2] + 0.5; return { words: p, start: p[0][1], end } })
}

export function Captions({ words, y, max = 4, size = 64, color = '#fff', accent = '#9B83FF', boxed = false, style }: { words: Word[]; y: number; max?: number; size?: number; color?: string; accent?: string; boxed?: boolean; style?: CSSProperties }) {
  const t = useTime(); const P = phrases(words, max).find(p => p.start - 0.05 <= t && t <= p.end)
  if (!P) return null
  let ai = -1; P.words.forEach((w, i) => { if (w[1] <= t) ai = i })
  const u = ease.outQuart((t - P.start + 0.05) / 0.18)
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: y, textAlign: 'center', opacity: u, transform: `translateY(${(1 - u) * 14}px)`, fontWeight: 800, fontSize: size, letterSpacing: '-0.02em', ...style }}>
      <span style={boxed ? { display: 'inline-block', padding: '10px 24px', borderRadius: 16, background: 'rgba(20,20,24,.88)' } : undefined}>
        {P.words.map((w, i) => <span key={i} style={{ display: 'inline-block', margin: '0 .14em', color: i === ai ? accent : color, textShadow: boxed ? undefined : '4px 4px 0 rgba(0,0,0,.55)' }}>{w[0].replace(/[,.:]$/, '')}</span>)}
      </span>
    </div>
  )
}

// ---- family caption looks (src/video/families/*/family.json → "captions": {"look": …}) -------------------------------
export type CaptionLook = { look: 'tight-build' | 'gradient-word'; size?: number; weight?: number; tracking?: string; max?: number; y?: number; color?: string; gradient?: string }
type FaceBox = { x: number; y: number; h: number } | null
const clean = (w: string) => w.replace(/[,.!?:;]+$/, '')
type CapRegion = ((t: number) => { avoid: number[][]; free: number[] | null } | null) | undefined
const ov = (a: number[], b: number[]) => { const w = Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]), h = Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]); return w > 0 && h > 0 ? (w * h) / Math.max(1, a[2] * a[3]) : 0 }
/** Keep a caption box off screen footage and gesturing hands (checked at the phrase start and now): same spot if clear, else
 *  the free band (centred), else null = hide. */
function settle(box: number[], region: CapRegion, t0: number, t: number): number[] | null {
  if (!region) return box
  const r0 = region(t0), r1 = region(t); if (!r0 && !r1) return box
  const avoid = [...(r0?.avoid ?? []), ...(r1?.avoid ?? [])]
  if (avoid.every(v => ov(box, v) < 0.02)) return box
  const f = r0?.free ?? r1?.free
  if (f && f[2] >= box[2] + 20 && f[3] >= box[3] + 10) { const nb = [f[0] + (f[2] - box[2]) / 2, f[1] + (f[3] - box[3]) / 2, box[2], box[3]]; if (avoid.every(v => ov(nb, v) < 0.02)) return nb }
  return null
}
const inHide = (hide: number[][], t: number) => hide.some(([a, b]) => t >= a - 0.02 && t < b + 0.05)
/** Phrases for a family look: ≤ max words, break on a pause or punctuation, shown until the next phrase starts. */
function famPhrases(words: Word[], max: number, gap = 0.3) {
  const ph = phrases(words, max, gap)
  return ph.map((p, i) => ({ ...p, end: ph[i + 1] ? Math.min(ph[i + 1].start, p.words[p.words.length - 1][2] + 0.6) : p.words[p.words.length - 1][2] + 0.6 }))
}

/** TIGHT BUILD (concept-panels): small medium-weight white words, each one HARD CUTS in when said, the line grows to the right,
 *  then the next phrase (≤5 words) replaces it. Sits in open space at chest height, under the chin, never over the face. */
export function TightBuildCaptions({ words, cfg, font, hide = [], face, region }: { words: Word[]; cfg: CaptionLook; font?: string; hide?: number[][]; face: FaceBox; region?: CapRegion }) {
  const t = useTime(); if (inHide(hide, t)) return null
  const P = famPhrases(words, cfg.max ?? 5).find(p => p.start <= t && t < p.end); if (!P) return null
  const size = cfg.size ?? 40
  const top = face ? Math.max(face.y + 0.62 * face.h + 30, (cfg.y ?? 0.47) * 1920) : (cfg.y ?? 0.5) * 1920
  const cx0 = face ? Math.min(760, Math.max(320, face.x - 40)) : 540
  const tw = P.words.reduce((n, w) => n + clean(w[0]).length + 1, 0) * size * 0.47, th = size * 1.15
  const bx = settle([cx0 - tw / 2, top, tw, th], region, P.start, t); if (!bx) return null
  const cx = bx[0] + tw / 2
  return (
    <div style={{ position: 'absolute', left: 0, width: 1080, top: bx[1], display: 'flex', justifyContent: 'center', transform: `translateX(${cx - 540}px)` }}>
      <div style={{ whiteSpace: 'nowrap', fontFamily: font, fontWeight: cfg.weight ?? 500, fontSize: size, letterSpacing: cfg.tracking ?? '-0.04em', color: cfg.color ?? '#fff', textShadow: '0 1px 8px rgba(0,0,0,.35)', lineHeight: 1.1 }}>
        {P.words.map((w, i) => <span key={i} style={{ visibility: w[1] <= t ? 'visible' : 'hidden' }}>{clean(w[0])}{i < P.words.length - 1 ? ' ' : ''}</span>)}
      </div>
    </div>
  )
}

/** GRADIENT WORD (neon-ad): big semibold white words on the chest, 1-3 at a time, the stressed word in the brand gradient.
 *  Each word: blur-to-sharp + 8 px rise over ~5 frames (ease 0.16,1,0.3,1), no bounce. */
export function GradientWordCaptions({ words, cfg, font, hide = [], face, emph = [], region }: { words: Word[]; cfg: CaptionLook; font?: string; hide?: number[][]; face: FaceBox; emph?: string[]; region?: CapRegion }) {
  const t = useTime(); if (inHide(hide, t)) return null
  const P = famPhrases(words, cfg.max ?? 3).find(p => p.start - 0.03 <= t && t < p.end); if (!P) return null
  const E = new Set(emph.map(e => e.toLowerCase().replace(/[^a-z0-9$']/g, '')))
  const longest = Math.max(...P.words.map(w => clean(w[0]).length))
  const size = Math.min(cfg.size ?? 130, 960 / Math.max(1, longest * 0.56))
  const chin = face ? face.y + 0.6 * face.h : 0
  const top0 = Math.max((cfg.y ?? 0.5) * 1920, chin + 20)
  const tw = Math.min(960, P.words.reduce((n, w) => n + clean(w[0]).length + 1, 0) * size * 0.52), lines = Math.ceil(P.words.reduce((n, w) => n + clean(w[0]).length + 1, 0) * size * 0.52 / 960)
  const bx = settle([540 - tw / 2, top0, tw, lines * size * 1.05], region, P.start, t); if (!bx) return null
  const top = bx[1], left = Math.max(30, bx[0] + tw / 2 - 480)
  const grad = cfg.gradient ?? 'linear-gradient(90deg,#7B5CFF 0%,#E255C8 55%,#FF8A4C 100%)'
  const ez = ease.bezier(0.16, 1, 0.3, 1)
  return (
    <div style={{ position: 'absolute', left, width: 960, top, textAlign: 'center', fontFamily: font, fontWeight: cfg.weight ?? 600, fontSize: size, letterSpacing: cfg.tracking ?? '-0.03em', lineHeight: 1.02, color: cfg.color ?? '#fff' }}>
      {P.words.map((w, i) => {
        const p = ez((t - w[1] + 0.03) / 0.16); const isE = E.has(clean(w[0]).toLowerCase().replace(/[^a-z0-9$']/g, ''))
        const st: CSSProperties = { display: 'inline-block', margin: '0 .12em', opacity: t < w[1] - 0.03 ? 0 : p, transform: `translateY(${(1 - p) * 8}px)` }
        return isE
          ? <span key={i} style={{ ...st, filter: `blur(${(1 - p) * 10}px) drop-shadow(0 4px 18px rgba(0,0,0,.45))` }}><span style={{ background: grad, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', paddingBottom: '0.08em' }}>{clean(w[0])}</span></span>
          : <span key={i} style={{ ...st, filter: p < 0.98 ? `blur(${(1 - p) * 10}px)` : undefined, textShadow: '0 4px 22px rgba(0,0,0,.5)' }}>{clean(w[0])}</span>
      })}
    </div>
  )
}

/** The caption look a family names in family.json. */
export function FamilyCaptions({ cfg, ...p }: { words: Word[]; cfg: CaptionLook; font?: string; hide?: number[][]; face: FaceBox; emph?: string[]; region?: CapRegion }) {
  if (cfg.look === 'gradient-word') return <GradientWordCaptions cfg={cfg} {...p} />
  return <TightBuildCaptions cfg={cfg} {...p} />
}
