// SHOWREEL SCENES (Dec 2, Andrew: "reels should look like a showreel of crazy-good motion graphics"). Rebuilt frame by frame
// from his own page @aslaniedits: docs/showreel-techniques.md has the measurements (frame counts, blur, scale, layering).
// Same contract as the base library (index.tsx): pure functions of time, swappable words, planner-readable registry.
// Face safety: every overlay reads the ON-SCREEN face box (FootageCtx.screen) and keeps out of it; depth words are cut
// around the head. Every word is fitted (fit) so it stays inside the 1080x1920 frame.
import { useContext, type CSSProperties, type ReactNode } from 'react'
import { useTime } from '../time'
import * as M from '../motion'
import { FaceBubble } from '../components/edit'
import { ThemeCtx, FootageCtx, Icon, type SceneDef, type Timed } from './index'

// ---- shared ---------------------------------------------------------------------------------------------------------
export const SHOW_FONTS = { heavy: 'ShowInter', pixel: 'ShowPixel', script: 'ShowScript' }
const P = 1 / 30 // one frame
const useT = () => useContext(ThemeCtx)
/** Accent for a scene: prop (hex or theme key) → theme accent. Pale theme accents read badly as giant words, so scenes
 *  that need a strong colour fall back to `strong`. */
function accentOf(c: string | undefined, strong = false) {
  const T = useT(); const v = (c && ((T.colors as any)[c] ?? c)) || T.colors.accent
  if (strong && lum(v) > 0.8) return '#E5322D'
  return v
}
function rgb(hex: string) { const h = hex.replace('#', ''); const n = parseInt(h.length === 3 ? h.split('').map(x => x + x).join('') : h.slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] }
function lum(hex: string) { try { const [r, g, b] = rgb(hex); return (0.299 * r + 0.587 * g + 0.114 * b) / 255 } catch { return 0.5 } }
/** Mix a colour toward black (k<1) or white (k>1 → (k-1) of the way to white). */
export function shade(hex: string, k: number) {
  try { const c = rgb(hex).map(v => k <= 1 ? v * k : v + (255 - v) * (k - 1)); return `rgb(${c.map(v => Math.round(Math.max(0, Math.min(255, v)))).join(',')})` } catch { return hex }
}
const alpha = (hex: string, a: number) => { try { return `rgba(${rgb(hex).join(',')},${a})` } catch { return hex } }
/** Font size so `text` fits `maxW` px (em = average glyph width of the face). */
export const fit = (text: string, maxW: number, base: number, em = 0.6) => Math.max(28, Math.min(base, maxW / Math.max(1, String(text).length * em)))
function rng(seed: number) { let r = (seed * 9301 + 49297) % 233280; return () => ((r = (r * 9301 + 49297) % 233280) / 233280) }
const hashS = (s: string) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 100000, 7)

/** On-screen face box (after camera + room shrink). No footage → a typical talking-head box. */
function useFace() { const F = useContext(FootageCtx); return (F?.screen ?? { x: 540, y: 700, h: 380 }) as { x: number; y: number; h: number } }
/** Where a block of height `h` can go without touching the face (+40 px): above the head if it fits under the IG top bar,
 *  else below the chin (inside the 4:5 band when possible). Returns the block's top y. */
export function freeTop(face: { y: number; h: number }, h: number, prefer: 'above' | 'below' = 'above') {
  const headTop = face.y - 0.75 * face.h - 40, chin = face.y + 0.7 * face.h + 40
  const above = headTop - h >= 170 ? Math.max(285, Math.min(headTop - h, 420)) : null
  const below = Math.min(1800 - h, Math.max(chin, 0))
  if (prefer === 'below' && chin + h <= 1800) return below
  return above != null && (above + h <= headTop) ? above : below
}
/** Fade + blur over the last `out` s before b. */
function Win({ a, b, out = 0.2, style, children }: { a: number; b: number; out?: number; style?: CSSProperties; children: ReactNode }) {
  const t = useTime(); if (t < a || t >= b) return null
  const k = M.cl((t - (b - out)) / out); return <div style={{ position: 'absolute', inset: 0, opacity: 1 - k, filter: k > 0.02 ? `blur(${k * 10}px)` : undefined, ...style }}>{children}</div>
}
/** Reusable SVG filters (horizontal / vertical motion blur, grain). Mount once per scene that uses them. */
function Filters({ id, h = 0, v = 0, seed = 1 }: { id: string; h?: number; v?: number; seed?: number }) {
  return <svg width={0} height={0} style={{ position: 'absolute' }}><defs>
    <filter id={`${id}-mb`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={`${Math.max(0.01, h)} ${Math.max(0.01, v)}`} /></filter>
    <filter id={`${id}-grain`} x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={seed} /><feColorMatrix type="saturate" values="0" /></filter>
  </defs></svg>
}
/** Seeded X / + / dot sparkles that pop and keep turning (technique 10). */
function Sparkles({ at, box, color, seed = 3, n = 5 }: { at: number; box: { x: number; y: number; w: number; h: number }; color: string; seed?: number; n?: number }) {
  const t = useTime(); if (t < at) return null; const r = rng(seed)
  return <>{Array.from({ length: n }, (_, i) => {
    const side = i % 2 ? 1 : -1, big = i < 2, ti = at + i * 0.07; const x = box.x + box.w / 2 + side * (box.w / 2 + 30 + r() * 70) - (big ? 34 : 12), y = box.y + r() * box.h - (big ? 34 : 12)
    if (t < ti) return null; const u = (t - ti) * 30; const s = u < 4 ? M.lerp(0, 1.2, u / 4) : 1 + 0.2 * Math.exp(-(u - 4) / 2) - 0.0
    const glyph = i % 3 === 2 ? '+' : '×'; const size = big ? 68 : 24
    return <div key={i} style={{ position: 'absolute', left: Math.max(20, Math.min(1080 - 20 - size, x)), top: y, width: size, height: size, display: 'grid', placeItems: 'center', transform: `scale(${s}) rotate(${(t - ti) * 60 + i * 20}deg)`, color, fontFamily: SHOW_FONTS.heavy, fontWeight: 900, fontSize: size * 1.25, lineHeight: 1, filter: `drop-shadow(0 0 10px ${alpha(color, 0.6)})` }}>{glyph}</div>
  })}</>
}
/** The speaker's face in a circle during full-screen scenes. */
function Bubble({ at, ring, x = 410, y = 1500, size = 260 }: { at: number; ring: string; x?: number; y?: number; size?: number }) {
  const F = useContext(FootageCtx); return F ? <FaceBubble base={F.base} count={F.count} face={F.face} frameT={F.frameT} x={x} y={y} size={size} t0={at} ring={ring} /> : null
}
/** The current footage frame, drawn exactly where the composition draws it (for negative / silhouette effects). */
function FrameImg({ style }: { style?: CSSProperties }) {
  const F = useContext(FootageCtx); if (!F) return null
  const idx = Math.max(1, Math.min(F.count, Math.floor(F.frameT * 30 + 1e-6) + 1)); const X = F.xf ?? { A: 1, Bx: 0, By: 0 }
  return <img src={`${F.base}/${String(idx).padStart(4, '0')}.jpg`} style={{ position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, maxWidth: 'none', transformOrigin: '0 0', transform: `translate(${X.Bx}px, ${X.By}px) scale(${X.A})`, ...style }} />
}
const heavy = (size: number, color: string, extra: CSSProperties = {}): CSSProperties => ({ fontFamily: SHOW_FONTS.heavy, fontWeight: 900, fontSize: size, letterSpacing: '-0.045em', lineHeight: 0.92, color, whiteSpace: 'nowrap', ...extra })
const light = (size: number, color: string, extra: CSSProperties = {}): CSSProperties => ({ fontFamily: SHOW_FONTS.heavy, fontWeight: 500, fontSize: size, letterSpacing: '-0.02em', lineHeight: 1.1, color, whiteSpace: 'nowrap', ...extra })
const SHADOW = '0 2px 14px rgba(0,0,0,.55)'

// ---- 1. comment-card hook -------------------------------------------------------------------------------------------
/** INSTAGRAM COMMENT HOOK (0 s): a viewer's comment card (avatar, 1-2 lines + emoji, grey reply line). */
function CommentHook({ a, b, text, reply, user = 'viewer' }: { a: number; b: number; text: string; reply?: string; user?: string }) {
  const t = useTime(); const face = useFace(); if (t < a || t >= b) return null
  const lines = Math.min(3, Math.ceil(String(text).length / 30)); const H = 96 + lines * 54 + (reply ? 54 : 0); const y = Math.max(150, freeTop(face, H) - 40)
  const s = M.spring(t - a, 22, 0.9); const k = M.cl((t - (b - 0.12)) / 0.12)
  return <div style={{ position: 'absolute', left: 90, top: y, width: 900, padding: '30px 36px 30px 34px', boxSizing: 'border-box', borderRadius: 34, background: '#fff', boxShadow: '0 18px 50px rgba(0,0,0,.22)', display: 'flex', gap: 24, opacity: M.cl((t - a) / (3 * P)) * (1 - k), transform: `scale(${0.92 + 0.08 * s})`, transformOrigin: '50% 0' }}>
    <div style={{ width: 78, height: 78, flex: '0 0 78px', borderRadius: 39, background: '#DADBE0', display: 'grid', placeItems: 'center', overflow: 'hidden' }}><Icon name="user" size={58} color="#9A9CA5" stroke={2.2} fill="#B9BBC3" /></div>
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ fontFamily: SHOW_FONTS.heavy, fontWeight: 700, fontSize: 30, color: '#111', marginBottom: 6 }}>{user} <span style={{ fontWeight: 500, color: '#8E8E93' }}>1h</span></div>
      <div style={{ fontFamily: SHOW_FONTS.heavy, fontWeight: 600, fontSize: 44, lineHeight: 1.18, color: '#111', letterSpacing: '-0.01em' }}>{String(text).slice(0, 90)}</div>
      {reply && <div style={{ marginTop: 14, fontFamily: SHOW_FONTS.heavy, fontWeight: 500, fontSize: 32, color: '#8E8E93', opacity: M.cl((t - a - 0.35) / 0.15) }}>↳ {String(reply).slice(0, 40)}</div>}
    </div>
    <div style={{ alignSelf: 'center' }}><Icon name="heart" size={34} color="#8E8E93" stroke={2} /></div>
  </div>
}

// ---- 2. x-ray / black / grey flash whip -----------------------------------------------------------------------------
/** FLASH WHIP (transition, 13 frames): xray = 2 negative frames, 3 normal, 6 black with the negative silhouette smeared
 *  sideways, 2 sharp negative, cut. black = blur push through black. grey = 2-frame desaturated grain blink. */
function FlashWhip({ a, mode = 'xray' }: { a: number; b: number; mode?: 'xray' | 'black' | 'grey' }) {
  const t = useTime(); const face = useFace(); const f = Math.floor((t - a) * 30 + 1e-6); if (f < 0 || f > 12) return null
  const id = `fw${Math.round(a * 100)}`; const NEG = 'grayscale(1) invert(1) contrast(1.55) brightness(0.95)'
  const grain = (op: number) => <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0, opacity: op, mixBlendMode: 'overlay' }}><rect width="100%" height="100%" filter={`url(#${id}-grain)`} /></svg>
  const body = `radial-gradient(ellipse ${face.h * 1.6}px ${face.h * 2.6}px at ${face.x}px ${face.y + face.h * 1.2}px, #000 55%, transparent 100%)`
  if (mode === 'grey') { if (f > 1) return null; return <><Filters id={id} seed={f + 1} /><div style={{ position: 'absolute', inset: 0, backdropFilter: 'grayscale(1) contrast(1.35) brightness(1.05)' }} />{grain(0.55)}</> }
  if (mode === 'black') {
    const blurIn = [10, 18, 26][f], blurOut = [20, 12, 6, 2][f - 9]
    if (f <= 2) return <div style={{ position: 'absolute', inset: 0, backdropFilter: `blur(${blurIn}px) brightness(${1 - f * 0.25})` }} />
    if (f <= 8) { const u = (f - 3) / 5; return <div style={{ position: 'absolute', inset: 0, background: '#050505', overflow: 'hidden' }}><Filters id={id} h={40} v={2} seed={f} /><FrameImg style={{ filter: `brightness(0.45) url(#${id}-mb)`, translate: `${M.lerp(-70, 90, u)}px 0`, WebkitMaskImage: body, maskImage: body }} /></div> }
    return <div style={{ position: 'absolute', inset: 0, backdropFilter: `blur(${blurOut}px)` }} />
  }
  if (f <= 1) return <><Filters id={id} seed={f + 1} /><div style={{ position: 'absolute', inset: 0, backdropFilter: NEG }} />{grain(0.6)}</>
  if (f <= 4) return null
  const u = M.cl((f - 5) / 5), sharp = f >= 11
  return <div style={{ position: 'absolute', inset: 0, background: '#050505', overflow: 'hidden' }}>
    <Filters id={id} h={sharp ? 0 : 34} v={sharp ? 0 : 3} seed={f + 3} />
    <FrameImg style={{ filter: `${NEG} brightness(${sharp ? 1.1 : 1.25}) ${sharp ? '' : `url(#${id}-mb)`}`, translate: `${sharp ? 0 : M.lerp(-90, 110, M.ease.inOutCubic(u))}px 0`, WebkitMaskImage: body, maskImage: body }} />
    {!sharp && <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 70 + u * 60, background: 'linear-gradient(90deg,#000,transparent)' }} />}
    {grain(0.5)}
  </div>
}

// ---- 3. giant word behind the person ---------------------------------------------------------------------------------
/** DEPTH WORD: small line (last words in the accent, glowing) + one giant heavy word whose lower part sits BEHIND the head
 *  and shoulders (person matte if the plan has one, else a feathered head+shoulders cut from the face track). */
function DepthWord({ a, b, word, pre, preAt, wordAt, accent }: { a: number; b: number; word: string; pre?: string; preAt?: number; wordAt?: number; accent?: string }) {
  const t = useTime(); const face = useFace(); const F = useContext(FootageCtx); if (t < a || t >= b) return null
  const C = accentOf(accent, true); const W = String(word).replace(/[.!?,]$/, ''); const S = fit(W, 1000, 330, 0.6)
  const headTop = face.y - 0.78 * face.h; const base = Math.max(285 + 80 + 0.74 * S, headTop + 0.2 * face.h)
  const wa = wordAt ?? a + 0.27, pa = preAt ?? a
  const out = M.cl((t - (b - 0.27)) / 0.27), id = `dw${Math.round(a * 100)}`
  const settle = M.cl((t - wa) / (4 * P)); const r = rng(hashS(W))
  const head = `radial-gradient(ellipse ${face.h * 0.62}px ${face.h * 0.9}px at ${face.x}px ${face.y - face.h * 0.08}px, transparent 80%, #000 100%)`
  const shoulders = `radial-gradient(ellipse ${face.h * 2.1}px ${face.h * 1.2}px at ${face.x}px ${face.y + face.h * 1.7}px, transparent 80%, #000 100%)`
  const X = F?.xf ?? { A: 1, Bx: 0, By: 0 }
  const mask: CSSProperties = F?.matte
    ? { WebkitMaskImage: `url(${F.matte}/${String(Math.max(1, Math.floor(F.frameT * 30) + 1)).padStart(4, '0')}.png)`, maskImage: `url(${F.matte}/${String(Math.max(1, Math.floor(F.frameT * 30) + 1)).padStart(4, '0')}.png)`, maskMode: 'luminance', WebkitMaskSize: `${1080 * X.A}px ${1920 * X.A}px`, maskSize: `${1080 * X.A}px ${1920 * X.A}px`, WebkitMaskPosition: `${X.Bx}px ${X.By}px`, maskPosition: `${X.Bx}px ${X.By}px`, WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat' } as CSSProperties
    : { WebkitMaskImage: `${head}, ${shoulders}`, maskImage: `${head}, ${shoulders}`, WebkitMaskComposite: 'source-in', maskComposite: 'intersect' } as CSSProperties
  const preWords = String(pre ?? '').split(' ').filter(Boolean); const accentFrom = Math.max(1, preWords.length - 2)
  const preS = fit(String(pre ?? ''), 900, 58, 0.5); const preY = base - 0.74 * S - preS - 26
  return <div style={{ position: 'absolute', inset: 0, opacity: 1 - out }}>
    <Filters id={id} v={out * 30} />
    {/* placeholder bars flicker in before the words (8 frames) */}
    {t < wa && t >= pa - 8 * P && Array.from({ length: 5 }, (_, i) => { const ff = Math.floor((t - pa + 8 * P) * 15); const rr = rng(hashS(W) + i * 7 + ff); return <div key={i} style={{ position: 'absolute', left: 240 + rr() * 560, top: preY + 20 + i * 34 + rr() * 20, width: 40 + rr() * 120, height: 9, borderRadius: 3, background: C, opacity: 0.35 + rr() * 0.65 }} /> })}
    {pre && t >= pa && <div style={{ position: 'absolute', left: 0, right: 0, top: preY, textAlign: 'center', filter: out > 0 ? `url(#${id}-mb)` : undefined, transform: `scaleY(${1 + out * 1.6})` }}>
      {preWords.map((w, i) => { const acc = i >= accentFrom; const small = !acc && i === 1 && preWords.length > 3
        return <span key={i} style={{ ...light(small ? preS * 0.72 : preS, acc ? C : '#fff', { fontWeight: acc ? 700 : 600, textShadow: acc ? `0 0 18px ${alpha(C, 0.75)}, ${SHADOW}` : SHADOW }), display: 'inline-block', marginRight: '0.24em', opacity: M.cl((t - pa - i * 0.04) / (2 * P)) }}>{w}</span> })}
    </div>}
    {t >= wa && <div style={{ position: 'absolute', inset: 0, ...mask }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: base - 0.94 * S, textAlign: 'center', transform: `scale(${M.lerp(1.07, 1, M.ease.outCubic((t - wa) / 0.2))}) scaleY(${1 + out * 1.6})`, transformOrigin: `50% ${0.94 * S}px`, filter: settle < 1 ? `blur(${(1 - settle) * 16}px)` : out > 0 ? `url(#${id}-mb)` : undefined }}>
        <span style={{ ...heavy(S, 'transparent'), backgroundImage: `linear-gradient(180deg, ${shade(C, 0.32)} 8%, ${C} 78%)`, WebkitBackgroundClip: 'text', backgroundClip: 'text', paddingBottom: S * 0.08, display: 'inline-block' }}>{W}</span>
      </div>
    </div>}
    {out > 0.55 && out < 0.9 && <div style={{ position: 'absolute', left: 539, top: 120 + r() * 200, width: 3, height: 1300, background: `linear-gradient(180deg, transparent, ${C}, transparent)`, boxShadow: `0 0 14px ${C}` }} />}
  </div>
}

// ---- 4. mixed type stack (+ pixel squares, sparkles, scribble circle) ------------------------------------------------
/** TYPE STACK: small light line + script accent word + one huge heavy word with an accent full stop. Squares mark where
 *  the big word lands, a swoosh carries the small line in, sparkles pop, optional hand-drawn circle around the big word. */
function TypeStack({ a, b, small, script, big, smallAt, scriptAt, bigAt, circleAt, accent, sparkles = true }: { a: number; b: number; small?: string; script?: string; big: string; smallAt?: number; scriptAt?: number; bigAt?: number; circleAt?: number; accent?: string; sparkles?: boolean }) {
  const t = useTime(); const face = useFace(); if (t < a || t >= b) return null
  const C = accentOf(accent, true); const BIG = String(big).replace(/[.!?]$/, ''); const S = fit(BIG + '.', 940, 230, 0.6)
  const sS = fit(String(small ?? ''), 860, 52, 0.5), cS = fit(String(script ?? ''), 860, 136, 0.36)
  const H = (small ? sS * 1.2 : 0) + (script ? cS * 0.85 : 0) + S * 1.02 + 30; const top = freeTop(face, H)
  const ba = bigAt ?? a + 0.6, sa = smallAt ?? a, ca = scriptAt ?? Math.max(a, ba - 0.2)
  const yS = top, yC = top + (small ? sS * 1.05 : 0), yB = yC + (script ? cS * 0.62 : 0)
  const bigW = Math.min(980, (BIG.length + 0.6) * S * 0.6), id = `ts${Math.round(a * 100)}`
  const bk = M.cl((t - ba) / (5 * P)), wipe = M.cl((t - ca) / (8 * P)), sw = M.cl((t - sa) / (8 * P))
  return <Win a={a} b={b} out={0.18}>
    <Filters id={id} h={(1 - bk) * 70} />
    {/* squares where the big word will land */}
    {t < ba + 4 * P && Array.from({ length: 5 }, (_, i) => t >= Math.max(a, ba - 0.35) + i * 2 * P && <div key={i} style={{ position: 'absolute', left: 540 - 2.5 * 58 + i * 58, top: yB + S * 0.3, width: 46, height: 46, borderRadius: 6, background: C, opacity: (i % 2 ? 0.6 : 1) * (1 - bk) }} />)}
    {small && t >= sa && <div style={{ position: 'absolute', left: 0, right: 0, top: yS, textAlign: 'center', ...light(sS, '#fff', { textShadow: SHADOW }), opacity: M.cl(sw * 1.6), clipPath: `inset(0 0 0 ${(1 - M.ease.outCubic(sw)) * 100}%)` }}>{small}</div>}
    {small && sw > 0 && sw < 1 && <svg width={1080} height={240} style={{ position: 'absolute', left: 0, top: yS - 90, overflow: 'visible' }}><path d={`M ${1000 - sw * 900} ${120 - Math.sin(sw * 3) * 40} q -160 -60 -320 -10`} stroke="#fff" strokeWidth={10} strokeLinecap="round" fill="none" opacity={1 - sw} style={{ filter: 'blur(3px) drop-shadow(0 0 10px #fff)' }} /></svg>}
    {script && t >= ca && <div style={{ position: 'absolute', left: 0, right: 0, top: yC, textAlign: 'center', fontFamily: SHOW_FONTS.script, fontSize: cS, lineHeight: 1, color: C, whiteSpace: 'nowrap', clipPath: `inset(-20% ${(1 - wipe) * 100}% -20% 0)`, textShadow: `0 0 ${8 + 30 * (1 - M.cl((t - ca) / 0.35))}px ${alpha(C, 0.9)}`, zIndex: 2 }}>{script}</div>}
    {t >= ba && <div style={{ position: 'absolute', left: 0, right: 0, top: yB, textAlign: 'center', opacity: M.cl(bk * 2), filter: bk < 1 ? `url(#${id}-mb)` : undefined, transform: `scale(${M.lerp(1.12, 1, M.ease.outCubic((t - ba) / 0.22))})` }}>
      <span style={heavy(S, '#fff', { textShadow: SHADOW })}>{BIG}<span style={{ color: C }}>.</span></span></div>}
    {sparkles && <Sparkles at={ba + 0.05} box={{ x: 540 - bigW / 2, y: yB, w: bigW, h: S }} color={C} seed={hashS(BIG)} />}
    {circleAt != null && t >= circleAt - 3 * P && <Scribble at={circleAt} cx={540} cy={yB + S * 0.5} rx={bigW / 2 + 50} ry={S * 0.72} color={C} seed={hashS(BIG)} />}
  </Win>
}
/** Hand-drawn loop around a word: a flash at the centre (3 frames), then two uneven passes drawn in 10 frames. */
function Scribble({ at, cx, cy, rx, ry, color, seed }: { at: number; cx: number; cy: number; rx: number; ry: number; color: string; seed: number }) {
  const t = useTime(); const r = rng(seed); const pts: string[] = []
  for (let i = 0; i <= 64; i++) { const th = -0.6 - (i / 64) * Math.PI * 3.9; const w = 1 + (r() - 0.5) * 0.1 + Math.sin(i * 0.4) * 0.05; pts.push(`${(cx + Math.cos(th) * rx * w).toFixed(1)},${(cy + Math.sin(th) * ry * w * (i > 32 ? 1.06 : 1)).toFixed(1)}`) }
  const d = M.ease.outCubic((t - at) / (10 * P)); const flash = t < at ? M.cl((t - at + 3 * P) / (3 * P)) : 0
  return <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
    {flash > 0 && <circle cx={cx} cy={cy} r={30 + flash * 30} fill="none" stroke={color} strokeWidth={8} opacity={flash} />}
    {t >= at && <polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - d} opacity={1 - 0.45 * M.cl((t - at - 0.5) / 0.4)} style={{ filter: `drop-shadow(0 0 8px ${alpha(color, 0.7)})` }} />}
  </svg>
}

// ---- 5. pixel / bitmap word ------------------------------------------------------------------------------------------
/** PIXEL WORD: words in a pixel font that swap in place as they are said, framed by 4 corner squares; built from accent
 *  squares + bloom, leaves through a big white square that runs off. */
function PixelWord({ a, b, words, accent }: { a: number; b: number; words: Timed; accent?: string }) {
  const t = useTime(); const face = useFace(); if (t < a || t >= b || !words?.length) return null
  const C = accentOf(accent, true); const longest = words.reduce((m, w) => Math.max(m, String(w[0]).length), 1)
  const S = fit('x'.repeat(longest), 900, 170, 0.78); const H = S * 1.5; const top = freeTop(face, H); const cy = top + H / 2
  let cur = 0; words.forEach((w, i) => { if (t >= w[1]) cur = i }); const w0 = words[0][1]; const curAt = words[cur][1]
  const word = String(words[cur][0]); const r = rng(hashS(word) + cur)
  const build = M.cl((t - w0) / (6 * P)); const glitch = t - curAt < 2 * P && cur > 0 ? (cur % 2 ? 14 : -14) : 0
  const ex = (t - (b - 9 * P)) * 30; const wW = Math.min(1000, word.length * S * 0.78)
  const boxW = Math.min(1000, longest * S * 0.78 + 80)
  return <div style={{ position: 'absolute', inset: 0, filter: ex > 2 ? `blur(${(ex - 2) * 2}px)` : undefined, opacity: ex > 7 ? 1 - (ex - 7) / 2 : 1 }}>
    {/* building squares */}
    {t < w0 + 10 * P && Array.from({ length: 9 }, (_, i) => { const at = w0 - 0.2 + i * P; if (t < at) return null
      return <div key={i} style={{ position: 'absolute', left: 540 - wW / 2 + r() * wW, top: cy - S * 0.5 + r() * S, width: 34, height: 34, background: i % 3 ? C : '#fff', opacity: (i % 2 ? 0.55 : 1) * (1 - M.cl((t - w0 - 4 * P) / (6 * P))) }} /> })}
    {t >= w0 && <div style={{ position: 'absolute', left: 0, right: 0, top: cy - S * 0.62, textAlign: 'center', fontFamily: SHOW_FONTS.pixel, fontSize: S, lineHeight: 1.2, color: '#fff', whiteSpace: 'nowrap', transform: `translateX(${glitch}px)`, filter: build < 1 ? `blur(${(1 - build) * 14}px)` : undefined, textShadow: `0 0 ${6 + (1 - build) * 40}px ${alpha(C, 0.8)}, 0 4px 18px rgba(0,0,0,.5)`, opacity: M.cl(build * 2) }}>{word}</div>}
    {/* corner squares */}
    {t >= w0 && [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy], i) => <div key={i} style={{ position: 'absolute', left: 540 + sx * boxW / 2 - 9, top: cy + sy * S * 0.62 - 9, width: 18, height: 18, background: '#fff', opacity: M.cl((t - w0 - i * P) / P) }} />)}
    {/* exit: white square pops beside, covers the centre, shrinks and runs off */}
    {ex >= 0 && (() => { const k = ex; const sz = k < 2 ? 130 : k < 4 ? 170 : M.lerp(170, 34, M.cl((k - 4) / 3)); const x = k < 2 ? 540 - wW / 2 - 150 : k < 4 ? 540 - 85 : M.lerp(455, 1180, M.ease.inOutCubic((k - 4) / 5)); const y = k < 4 ? cy - sz / 2 : cy + 60
      return <div style={{ position: 'absolute', left: x, top: y, width: sz, height: sz, background: '#fff', boxShadow: '0 0 30px rgba(255,255,255,.6)' }} /> })()}
  </div>
}

// ---- 6. tilted frosted-glass card stack -------------------------------------------------------------------------------
/** GLASS STACK (room: the footage shrinks to the bottom): accent bloom condenses into two tilted cards, a solid accent card
 *  with a big mark (?, !, a number or an icon) behind a frosted glass card with the line (words appear as said). */
function GlassStack({ a, b, words, mark = '?', icon, tag, accent }: { a: number; b: number; words: Timed; mark?: string; icon?: string; tag?: string; accent?: string }) {
  const t = useTime(); if (t < a || t >= b) return null
  const C = accentOf(accent, true); const tau = t - a; const id = `gs${Math.round(a * 100)}`
  const bloom = M.cl(tau / (5 * P)); const land = M.ease.outQuart((tau - 3 * P) / (8 * P)); const sp = M.springOffset(tau - 11 * P, 0.03, 0, 18, 0.5)
  const s = tau < 11 * P ? M.lerp(1.25, 1, land) : 1 + sp; const bl = (1 - land) * 30
  const list = (words ?? []).slice(0, 7); const last = list.length - 1
  const card = (x: number, y: number, w: number, h: number, rot: number, delay: number, style: CSSProperties, kids: ReactNode) => {
    const l = M.ease.outQuart((tau - 3 * P - delay) / (8 * P)); if (tau < 3 * P + delay - 2 * P) return null
    return <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: w * 0.17, transform: `translateY(${(1 - l) * -120}px) rotate(${rot * (0.6 + 0.4 * l)}deg) scale(${s})`, filter: bl > 0.5 ? `blur(${(1 - l) * 30}px)` : undefined, opacity: M.cl(l * 3), ...style }}>{kids}</div>
  }
  return <Win a={a} b={b} out={0.22}>
    <Filters id={id} />
    {/* bloom + rings that stay */}
    <div style={{ position: 'absolute', left: 140, top: 180, width: 800, height: 900, borderRadius: '50%', background: `radial-gradient(circle, ${alpha(C, 0.85)} 0%, ${alpha(C, 0.25)} 45%, transparent 70%)`, filter: 'blur(40px)', opacity: bloom * (1 - 0.6 * land) }} />
    {[340, 460, 580].map((r0, i) => <div key={i} style={{ position: 'absolute', left: 540 - r0, top: 640 - r0, width: r0 * 2, height: r0 * 2, borderRadius: '50%', border: `2px solid ${alpha('#ffffff', 0.18 - i * 0.04)}`, opacity: land }} />)}
    {card(150, 400, 400, 470, -8, 0, { background: `linear-gradient(160deg, ${shade(C, 1.25)}, ${C} 45%, ${shade(C, 0.6)})`, boxShadow: `0 30px 80px ${alpha(C, 0.55)}, inset 0 2px 0 rgba(255,255,255,.35)` },
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>{icon ? <Icon name={icon} size={230} color="#fff" stroke={2.2} /> : <span style={heavy(String(mark).length > 2 ? 170 : 300, '#fff', { textShadow: '0 8px 30px rgba(0,0,0,.3)' })}>{String(mark).slice(0, 4)}</span>}
        <div style={{ position: 'absolute', left: 34, bottom: 34, width: 120, height: 34, borderRadius: 17, background: 'rgba(255,255,255,.9)' }} /></div>)}
    {card(420, 330, 500, 600, 5, 2 * P, { background: `linear-gradient(165deg, rgba(255,255,255,.30), rgba(255,255,255,.08) 40%, ${alpha(shade(C, 0.25), 0.55)})`, backdropFilter: 'blur(26px) saturate(1.5)', WebkitBackdropFilter: 'blur(26px) saturate(1.5)', border: '2px solid rgba(255,255,255,.5)', boxShadow: '0 40px 90px rgba(0,0,0,.35), inset 0 1px 0 rgba(255,255,255,.7)' },
      <>
        <div style={{ position: 'absolute', left: 40, right: 36, top: 120, display: 'flex', flexWrap: 'wrap', alignContent: 'flex-start', columnGap: 16 }}>
          {list.map(([w, at], i) => { const isLast = i === last && last > 0; const k = M.ease.outQuart((t - at) / 0.18)
            return <span key={i} style={{ ...(isLast ? heavy(fit(w, 420, 120, 0.6), '#fff') : light(fit(w, 420, 62, 0.55), '#fff', { fontWeight: 700 })), flexBasis: isLast ? '100%' : undefined, display: 'inline-block', opacity: t < at ? 0 : k, transform: `translateY(${(1 - k) * 18}px)`, filter: k < 0.95 ? `blur(${(1 - k) * 6}px)` : undefined, textShadow: '0 3px 16px rgba(0,0,0,.35)', marginTop: isLast ? 10 : 0 }}>{String(w).replace(/[.!?]$/, '')}{isLast && <span style={{ color: C }}>.</span>}</span> })}
        </div>
      </>)}
    {tag && tau >= 9 * P && <div style={{ position: 'absolute', left: 400, top: 300, transform: `rotate(-4deg) scale(${M.stamp(t, a + 9 * P).s})`, padding: '12px 26px', borderRadius: 999, background: C, color: '#fff', ...light(32, '#fff', { fontWeight: 800 }), boxShadow: `0 10px 30px ${alpha(C, 0.5)}` }}>{String(tag).slice(0, 18)}</div>}
    {tau >= 11 * P && <div style={{ position: 'absolute', left: 868, top: 520, width: 96, height: 96, borderRadius: 26, background: C, display: 'grid', placeItems: 'center', transform: `rotate(12deg) scale(${M.stamp(t, a + 11 * P).s})`, boxShadow: `0 14px 34px ${alpha(C, 0.55)}` }}><div style={{ width: 30, height: 30, borderRadius: 15, border: '6px solid #fff' }} /></div>}
  </Win>
}

// ---- 7. glowing orb streak -------------------------------------------------------------------------------------------
/** ORB STREAK (transition, 15 frames): a glowing orb with a growing comet tail crosses the frame below the face, then the
 *  frame whip-blurs into whatever comes next. */
function OrbStreak({ a, color, y }: { a: number; b: number; color?: string; y?: number }) {
  const t = useTime(); const face = useFace(); const f = (t - a) * 30; if (f < 0 || f > 15) return null
  const C = accentOf(color, true); const Y = y ?? Math.max(1000, Math.min(1450, face.y + 1.3 * face.h))
  const u = M.cl(f / 12); const x = M.lerp(-120, 1220, u * u * (3 - 2 * u)); const tail = M.lerp(80, 760, u)
  const whip = M.cl((f - 10) / 3) * (1 - M.cl((f - 13) / 2))
  return <>
    {whip > 0 && <div style={{ position: 'absolute', inset: 0, backdropFilter: `blur(${whip * 22}px) brightness(${1 + whip * 0.25})` }} />}
    {f <= 13 && <>
      <div style={{ position: 'absolute', left: x - tail, top: Y - 48, width: tail, height: 96, borderRadius: 48, background: `linear-gradient(90deg, transparent, ${alpha(C, 0.45)} 45%, ${C} 85%, #fff)`, filter: 'blur(14px)' }} />
      <div style={{ position: 'absolute', left: x - tail * 0.6, top: Y - 10, width: tail * 0.6, height: 20, borderRadius: 10, background: 'linear-gradient(90deg, transparent, rgba(255,255,255,.9))', filter: 'blur(4px)' }} />
      <div style={{ position: 'absolute', left: x - 120, top: Y - 120, width: 240, height: 240, borderRadius: 120, background: `radial-gradient(circle, #fff 0%, #fff 16%, ${shade(C, 1.4)} 28%, ${C} 40%, ${alpha(C, 0.35)} 60%, transparent 72%)`, boxShadow: `0 0 120px 50px ${alpha(C, 0.5)}`, mixBlendMode: 'screen' }} />
    </>}
  </>
}

// ---- 8. orbit ring with floating glass chips -------------------------------------------------------------------------
/** ORBIT CHIPS (full): a glowing CSS sphere in an orbit ring; glass UI chips (priority pill + label) pop in around it as
 *  they are said; small line on top with the last word in script. Lists of tasks, tools, problems, features. */
function OrbitChips({ a, b, line, chips, accent }: { a: number; b: number; line?: Timed; chips: { text: string; at: number; tag?: string }[]; accent?: string }) {
  const t = useTime(); const T = useT(); if (t < a - 0.01 || t >= b) return null
  const C = accentOf(accent, true); const tau = t - a; const wipe = M.ease.outCubic(tau / 0.3); const out = M.cl((t - (b - 0.25)) / 0.25)
  const ring = M.spring(tau, 14, 0.7); const id = `oc${Math.round(a * 100)}`; const list = (chips ?? []).slice(0, 8)
  const TAG: Record<string, string> = { high: '#F04438', medium: '#F79009', low: '#12B76A' }
  const lw = (line ?? []).slice(0, 7); const cx = 540, cy = 1010
  return <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle at 50% 52%, ${shade(C, 0.62)} 0%, ${shade(C, 0.3)} 55%, ${shade(C, 0.12)} 100%)`, clipPath: `circle(${wipe * 150}% at 50% 52%)`, opacity: 1 - out, filter: out > 0 ? `blur(${out * 14}px)` : undefined }}>
    <Filters id={id} seed={4} />
    <div style={{ position: 'absolute', left: 0, top: 0, width: 1080, height: 700, background: `radial-gradient(ellipse at 30% 0%, ${alpha(shade(C, 1.4), 0.35)}, transparent 60%)`, filter: 'blur(30px)' }} />
    {/* ring + sphere */}
    <div style={{ position: 'absolute', left: cx - 320, top: cy - 320, width: 640, height: 640, borderRadius: '50%', border: '38px solid rgba(255,255,255,.16)', boxShadow: `0 0 60px ${alpha(shade(C, 1.5), 0.35)}, inset 0 0 60px ${alpha(shade(C, 1.5), 0.3)}`, transform: `scale(${0.3 + 0.7 * ring})`, opacity: M.cl(tau / 0.15) }} />
    <div style={{ position: 'absolute', left: cx - 215, top: cy - 215, width: 430, height: 430, borderRadius: '50%', overflow: 'hidden', transform: `scale(${0.6 + 0.4 * M.spring(tau - 0.05, 12, 0.75)}) rotate(${tau * 8}deg)`, background: `radial-gradient(circle at 34% 28%, #fff 0%, ${shade(C, 1.55)} 10%, ${shade(C, 1.1)} 32%, ${C} 52%, ${shade(C, 0.45)} 82%, ${shade(C, 0.2)} 100%)`, boxShadow: `0 0 90px ${alpha(shade(C, 1.4), 0.55)}` }}>
      <svg width={430} height={430} style={{ position: 'absolute', inset: 0, mixBlendMode: 'overlay', opacity: 0.95 }}><filter id={`${id}-n`}><feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves={5} seed={7} /><feColorMatrix type="saturate" values="0" /><feComponentTransfer><feFuncA type="linear" slope="1" /><feFuncR type="gamma" exponent="2.2" amplitude="1.6" /><feFuncG type="gamma" exponent="2.2" amplitude="1.6" /><feFuncB type="gamma" exponent="2.2" amplitude="1.6" /></feComponentTransfer></filter><rect width="430" height="430" filter={`url(#${id}-n)`} /></svg>
      <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', boxShadow: `inset -30px -40px 80px rgba(0,0,0,.55), inset 18px 22px 50px ${alpha(shade(C, 1.8), 0.55)}` }} />
    </div>
    {[0, 1, 2].map(i => { const th = tau * (0.9 + i * 0.35) + i * 2.1; const x = cx + Math.cos(th) * 320, y = cy + Math.sin(th) * 320 * 0.98
      return <div key={i} style={{ position: 'absolute', left: x - 9, top: y - 9, width: 18, height: 18, borderRadius: 9, background: '#fff', boxShadow: `0 0 18px 6px ${alpha(shade(C, 1.6), 0.8)}`, opacity: M.cl((tau - 0.2) / 0.2) }} /> })}
    {/* headline */}
    {lw.length > 0 && <div style={{ position: 'absolute', left: 60, right: 60, top: 330, textAlign: 'center', lineHeight: 1.15 }}>
      {lw.map(([w, at], i) => { const isLast = i === lw.length - 1 && lw.length > 1; const k = M.ease.outQuart((t - at) / 0.2)
        return <span key={i} style={{ display: 'inline-block', marginRight: '0.25em', opacity: t < at ? 0 : k, filter: k < 0.95 ? `blur(${(1 - k) * 8}px)` : undefined, ...(isLast ? { fontFamily: SHOW_FONTS.script, fontSize: 128, color: shade(C, 1.75), textShadow: `0 0 22px ${alpha(shade(C, 1.5), 0.9)}`, verticalAlign: '-0.1em' } : light(58, '#fff', { fontWeight: 600, textShadow: SHADOW })) }}>{w}</span> })}
    </div>}
    {/* chips around the ring (never over the headline) */}
    {list.map((c, i) => { if (t < c.at) return null; const n = list.length; const th = Math.PI * (-0.92 + (1.84 * (i + 0.5)) / n) + (i % 2 ? 0.12 : -0.12) + Math.PI / 2
      const rx = 330 + (i % 3) * 30, ry = 380 + (i % 2) * 40; const x = cx + Math.cos(th) * rx, y = cy + Math.sin(th) * ry
      const k = M.cl((t - c.at) / (5 * P)); const drift = Math.sin((t - c.at) * 1.6 + i) * 8; const tg = String(c.tag ?? '').toLowerCase(); const tc = TAG[tg] ?? C
      return <div key={i} style={{ position: 'absolute', left: Math.max(30, Math.min(1050 - 400, x - 200)), top: Math.max(560, y - 52) + drift, width: 400, padding: '18px 24px', boxSizing: 'border-box', borderRadius: 26, background: 'rgba(255,255,255,.22)', border: '2px solid rgba(255,255,255,.5)', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', boxShadow: '0 16px 40px rgba(0,0,0,.25)', transform: `scale(${M.lerp(0.4, 1, M.ease.outCubic(k)) + M.springOffset(t - c.at - 5 * P, 0.05, 0, 20, 0.45) * (k >= 1 ? 1 : 0)})`, filter: k < 1 ? `blur(${(1 - k) * 8}px)` : undefined, opacity: M.cl(k * 2) }}>
        {c.tag && <span style={{ display: 'inline-block', padding: '4px 14px', borderRadius: 999, background: alpha(tc, 0.25), border: `2px solid ${tc}`, ...light(26, '#fff', { fontWeight: 800, textTransform: 'uppercase', letterSpacing: '.06em' }), marginBottom: 10 }}>{String(c.tag).slice(0, 10)}</span>}
        <div style={light(fit(c.text, 350, 42, 0.52), '#fff', { fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' })}>{String(c.text).slice(0, 26)}</div>
      </div> })}
    <Bubble at={a + 0.3} ring={shade(C, 1.5)} x={60} y={1520} size={240} />
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', boxShadow: `inset 0 0 200px ${alpha(T.colors.dark, 0.5)}` }} />
  </div>
}

// ---- 9. bitmap radial burst ------------------------------------------------------------------------------------------
/** BURST WORD (full, black): white squares fly in and land on a circle, lines draw out from the centre = a burst; words
 *  swap above as they are said; on the last word the centre turns accent and (optional) a white flash card with `flash`. */
function BurstWord({ a, b, words, flash, accent }: { a: number; b: number; words: Timed; flash?: string; accent?: string }) {
  const t = useTime(); if (t < a || t >= b || !words?.length) return null
  const C = accentOf(accent, true); const tau = t - a; const N = 12, R = 290, cx = 540, cy = 1060; const r = rng(17)
  let cur = -1; words.forEach((w, i) => { if (t >= w[1]) cur = i }); const lastAt = words[words.length - 1][1]
  const fa = flash ? Math.min(b - 0.5, lastAt + 0.45) : Infinity; const fk = M.ease.outCubic((t - fa) / (5 * P))
  const lines = M.cl((tau - 8 * P) / (4 * P)); const out = M.cl((t - (b - 0.2)) / 0.2)
  const sq = Array.from({ length: N }, (_, i) => { const th = (i / N) * Math.PI * 2 + (r() - 0.5) * 0.3, rr = R * (0.8 + r() * 0.35); return { x: cx + Math.cos(th) * rr, y: cy + Math.sin(th) * rr, fx: r() * 1600 - 260, fy: r() * 2300 - 190 } })
  return <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(ellipse at 0% 30%, ${alpha(shade(C, 0.5), 0.55)}, transparent 55%), #040203`, opacity: 1 - out }}>
    <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
      {sq.map((s, i) => <line key={i} x1={cx} y1={cy} x2={M.lerp(cx, s.x, lines)} y2={M.lerp(cy, s.y, lines)} stroke="#fff" strokeWidth={2.5} opacity={0.85 * (t < fa ? 1 : 1 - fk)} />)}
    </svg>
    {sq.map((s, i) => { const k = M.ease.outCubic((tau - i * P * 0.5) / (5 * P)); if (tau < i * P * 0.5) return null
      const x = M.lerp(s.fx, s.x, k), y = M.lerp(s.fy, s.y, k); const z = 26 * (t < fa ? 1 : 1 - fk)
      return <div key={i} style={{ position: 'absolute', left: (t < fa ? x : M.lerp(x, cx, fk)) - z / 2, top: (t < fa ? y : M.lerp(y, cy, fk)) - z / 2, width: z, height: z, background: '#fff', filter: k < 1 ? `blur(${(1 - k) * 5}px)` : undefined }} /> })}
    {t < fa && <div style={{ position: 'absolute', left: cx - 30, top: cy - 30, width: 60, height: 60, background: cur === words.length - 1 && t >= lastAt + 0.15 ? C : '#fff', transform: `scale(${M.spring(tau - 0.1, 18, 0.6)})` }} />}
    {cur >= 0 && t < fa && <div style={{ position: 'absolute', left: 0, right: 0, top: 640, textAlign: 'center', ...light(fit(String(words[cur][0]), 900, 104, 0.55), '#fff', { fontWeight: 600 }), filter: t - words[cur][1] < 2 * P ? 'blur(4px)' : undefined }}>{words[cur][0]}</div>}
    {t >= fa && <div style={{ position: 'absolute', left: cx - 540 * fk - 60 * (1 - fk), top: cy - 960 * fk - 60 * (1 - fk), width: 120 + 960 * fk, height: 120 + 1800 * fk, background: '#fff', display: 'grid', placeItems: 'center' }}>
      {fk > 0.6 && <div style={{ textAlign: 'center' }}><div style={heavy(fit(String(flash), 880, 150, 0.6), '#111')}>{flash}</div><div style={{ marginTop: 40, display: 'inline-block', width: 90, height: 90, background: C, transform: `rotate(${tau * 40}deg)` }} /></div>}
    </div>}
  </div>
}

// ---- registry --------------------------------------------------------------------------------------------------------
export const SHOWREEL_SCENES: SceneDef[] = [
  { id: 'comment_hook', kind: 'overlay', hideCaps: true, use: 'HOOK at a=0 when the video answers a question, doubt or complaint: a viewer comment card (text = the comment in a viewer\'s words, ≤70 chars, may end with one emoji; reply = his short answer). Lasts until the first flash_whip.', props: '{text, reply?, user?}', min: 1.2, max: 2.4, sfx: 'pop on a, tick under the reply', C: CommentHook },
  { id: 'flash_whip', kind: 'overlay', fx: true, use: 'TRANSITION (0.43 s): x-ray negative flash + blurred whip through black. Use right after comment_hook, before a big reveal or between two ideas; mode black = blur push, grey = 2-frame grain blink.', props: '{mode?: xray|black|grey}', min: 0.43, max: 0.45, sfx: 'glitch on a, quick woosh at a+0.17', C: FlashWhip },
  { id: 'depth_word', kind: 'overlay', room: 760, hideCaps: true, use: 'THE key word of a line as a giant word BEHIND his head (depth). pre = the words before it (2-5), word = the payoff word. At least once per reel.', props: '{pre?, preAt?, word, wordAt, accent?}', min: 1.2, max: 2.6, sfx: 'riser into wordAt, soft heavy impact on wordAt', C: DepthWord },
  { id: 'type_stack', kind: 'overlay', hideCaps: true, use: 'A punchline as mixed type: small light line + script accent word + one huge heavy word (e.g. "You\'re not" / "competing on" / "price"). circleAt draws a hand-drawn circle round the big word (contrast, the real answer).', props: '{small?, smallAt?, script?, scriptAt?, big, bigAt, circleAt?, accent?}', min: 1.4, max: 3, sfx: 'swoosh on smallAt, impact on bigAt, swipe on circleAt', C: TypeStack },
  { id: 'pixel_word', kind: 'overlay', hideCaps: true, use: 'Fast list of 2-5 single words said in a row (Why · hours · on · work): pixel font, each swaps in place as said. Techy / numbers / AI topics.', props: '{words:[[word, at]], accent?}', min: 1, max: 3, sfx: 'glitch on the first word, tick on each swap, quick woosh at the exit', C: PixelWord },
  { id: 'glass_stack', kind: 'overlay', room: 1000, hideCaps: true, use: 'A short answer or reframe (≤7 words, e.g. "they care what it fixes") on tilted frosted-glass cards with an accent bloom; mark = ?, !, a number or emoji-free symbol on the back card (or icon). The footage shrinks to the bottom. At least once per reel.', props: '{words:[[word, at]], mark?, icon?, tag?, accent?}', min: 1.8, max: 3.5, sfx: 'swoosh on a, drop pop when the front card lands (a+0.3)', C: GlassStack },
  { id: 'orb_streak', kind: 'overlay', fx: true, use: 'TRANSITION (0.5 s): a glowing orb with a comet tail crosses below his face and whips into the next scene. Use before a full-screen scene or the end card.', props: '{color?}', min: 0.5, max: 0.55, sfx: 'whoosh on a', C: OrbStreak },
  { id: 'orbit_chips', kind: 'full', use: 'A list of 3-8 things (tasks, tools, problems, features) as glass chips orbiting a glowing sphere; line = the sentence that introduces them. tag = high|medium|low or a 1-word label.', props: '{line?:[[w,at]], chips:[{text, at, tag?}], accent?}', min: 2.5, max: 5, sfx: 'swoosh on a, tick per chip', C: OrbitChips },
  { id: 'burst_word', kind: 'full', use: 'A short line said slowly for weight (Focus on what matters): squares burst on black, words swap one at a time; flash = a 1-3 word white card after the last word.', props: '{words:[[word, at]], flash?, accent?}', min: 1.8, max: 3.5, sfx: 'ticks as squares land, impact on the flash card', C: BurstWord },
]
