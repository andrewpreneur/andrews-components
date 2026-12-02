// SCENE LIBRARY for real-footage reels (Dec 1, Andrew: "the more we use reusable elements that we can just swap out graphics,
// elements or text for, the easier it gets"). Every scene is a pure function of time with swappable text, icons, colours and
// word timings, so a planner (one cheap AI call, content-hq editplan.ts) can build a new video from these pieces without code.
// Each entry in SCENES documents itself (kind, what it's for, props) → catalog/scenes.json is generated from it for the planner.
// kind: overlay = drawn over her footage · full = covers the footage (her face stays in a bubble) · split = graphic top, her below.
import { createContext, useContext, type CSSProperties, type ReactNode } from 'react'
import { icons } from 'lucide-react'
import { useTime } from '../time'
import * as M from '../motion'
import { LetterRise, WordRise, Stamp, CardSlide, Strike, Rise } from '../components/primitives'
import { Crack, Rays, Panel, Said, Marker, FaceBubble } from '../components/edit'
import { SHOWREEL_SCENES } from './showreel'

// ---- theme ---------------------------------------------------------------------------------------------------------
export type Theme = {
  colors: { base: string; paper: string; ink: string; accent: string; accent2: string; dark: string; line: string; white: string }
  fonts: { light: string; bold: string; xb: string; display: string }  // CSS family names (loaded by the composition)
  shadow: string
}
export const DEFAULT_THEME: Theme = {
  colors: { base: '#D8B48F', paper: '#F4EDE3', ink: '#1E1A17', accent: '#F9F6AF', accent2: '#C9A26B', dark: '#0E0C0B', line: '#E6DACB', white: '#FFFFFF' },
  fonts: { light: 'BrandLight', bold: 'BrandBold', xb: 'BrandXB', display: 'BrandDisplay' },
  shadow: '0 3px 10px rgba(0,0,0,.55), 0 1px 2px rgba(0,0,0,.35)',
}
export const ThemeCtx = createContext<Theme>(DEFAULT_THEME)
const useTheme = () => useContext(ThemeCtx)
/** Footage frames + face for scenes that show the speaker (face bubble). Set by the composition. */
export type FootageInfo = { base: string; count: number; face: { x: number; y: number; h: number }; frameT: number
  /** face box as it is ON SCREEN now (after camera + room shrink) */ screen?: { x: number; y: number; h: number }
  /** footage pixel p is drawn at A·p + B (so effects can redraw the frame or a matte exactly over it) */ xf?: { A: number; Bx: number; By: number }
  /** optional person matte frames (`${matte}/0001.png`…): person BLACK, background WHITE */ matte?: string }
export const FootageCtx = createContext<FootageInfo | null>(null)

const display = (T: Theme, size: number, color: string, extra: CSSProperties = {}): CSSProperties => ({ fontFamily: T.fonts.display, fontSize: size, color, textTransform: 'uppercase', letterSpacing: '-0.01em', lineHeight: 1.0, ...extra })
const sans = (fam: string, size: number, color: string, extra: CSSProperties = {}): CSSProperties => ({ fontFamily: fam, fontSize: size, color, lineHeight: 1.12, ...extra })
/** Any lucide icon by name ("gift", "Gift", "trophy", "house" …). Unknown → Sparkles. */
export function Icon({ name, size, color, stroke = 1.8, fill }: { name: string; size: number; color: string; stroke?: number; fill?: string }) {
  const key = String(name || '').split(/[-_ ]/).map(s => s.charAt(0).toUpperCase() + s.slice(1)).join('') as keyof typeof icons
  const I = (icons as any)[key] ?? icons.Sparkles
  return <I size={size} color={color} strokeWidth={stroke} fill={fill ?? 'none'} />
}
const Abs = ({ y, children, style }: { y: number; children: ReactNode; style?: CSSProperties }) => <div style={{ position: 'absolute', left: 40, right: 40, top: y, textAlign: 'center', ...style }}>{children}</div>
/** Words that appear as spoken: [[text, at], …]. */
export type Timed = [string, number][]
const Words = ({ w, style }: { w: Timed; style?: CSSProperties }) => <span style={style}>{w.map(([x, at], i) => <span key={i}><Said at={at}>{x}</Said>{i < w.length - 1 ? ' ' : ''}</span>)}</span>
function Win({ a, b, out = 0.25, children }: { a: number; b: number; out?: number; children: ReactNode }) {
  const t = useTime(); if (t < a || t >= b) return null
  const k = M.cl((t - (b - out)) / out); return <div style={{ position: 'absolute', inset: 0, opacity: 1 - k, filter: k > 0.02 ? `blur(${k * 8}px)` : undefined }}>{children}</div>
}
const Pill = ({ children, bg, color, size = 44 }: { children: ReactNode; bg: string; color: string; size?: number }) => { const T = useTheme()
  return <div style={{ display: 'inline-flex', alignItems: 'center', gap: 16, padding: '18px 34px', borderRadius: 999, background: bg, color, fontFamily: T.fonts.xb, fontSize: size, letterSpacing: '0.02em', textTransform: 'uppercase', boxShadow: '0 14px 40px rgba(0,0,0,.25)' }}>{children}</div> }
const Tile = ({ children, size = 220, bg, style }: { children: ReactNode; size?: number; bg: string; style?: CSSProperties }) =>
  <div style={{ width: size, height: size, borderRadius: size * 0.22, background: bg, display: 'grid', placeItems: 'center', boxShadow: '0 20px 50px rgba(0,0,0,.18)', ...style }}>{children}</div>
const Bubble = ({ at, ring }: { at: number; ring: string }) => { const F = useContext(FootageCtx); return F ? <FaceBubble base={F.base} count={F.count} face={F.face} frameT={F.frameT} x={52} y={1140} size={290} t0={at} ring={ring} /> : null }
const pick = (T: Theme, c?: string) => (c && (T.colors as any)[c]) || c

/** Split-screen top panel (slides down at a, up before b). Her footage moves to the lower part (composition does that). */
function SplitTop({ a, b, bg, children }: { a: number; b: number; bg: string; children: ReactNode }) {
  const t = useTime(); if (t < a - 0.01 || t >= b) return null
  return <div style={{ position: 'absolute', left: 0, top: 0, width: 1080, height: 840, background: bg, overflow: 'hidden', transform: `translateY(${-(1 - M.spring(t - a, 20, 0.85)) * 840 - M.ease.inOutCubic(M.cl((t - (b - 0.25)) / 0.25)) * 840}px)` }}>{children}</div>
}

// ---- scenes --------------------------------------------------------------------------------------------------------
type P<X> = X & { a: number; b: number }

/** HOOK HEADLINE (her style): light pre-line, big display line (letters spring up), bold post-line, optional strike + icon. */
function Headline({ a, b, pre, main, post, postAt, strikeAt, icon }: P<{ pre?: string; main: string; post?: string; postAt?: number; strikeAt?: number; icon?: string }>) {
  const t = useTime(); const T = useTheme(); if (t < a - 0.05 || t > b + 0.3) return null
  const o = 1 - M.cl((t - b) / 0.3), C = T.colors
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 250, textAlign: 'center', opacity: o, filter: o < 0.98 ? `blur(${(1 - o) * 8}px)` : undefined }}>
      {pre && <WordRise text={pre} t0={a} stagger={0.06} style={sans(T.fonts.light, 46, C.white, { textShadow: T.shadow })} />}
      <div style={{ marginTop: 6, display: 'flex', justifyContent: 'center' }}><LetterRise text={main.toUpperCase()} t0={a + 0.06} size={main.length > 20 ? 80 : 98} color={C.accent} font={400} style={{ fontFamily: T.fonts.display, letterSpacing: '-0.01em', textShadow: T.shadow }} /></div>
      {post && <div style={{ marginTop: 10, display: 'inline-flex', alignItems: 'center', gap: 14 }}>
        <Rise t0={postAt ?? a + 0.6} dy={20}><span style={sans(T.fonts.bold, 52, C.white, { textShadow: T.shadow })}>{strikeAt != null ? <Strike tStrike={strikeAt} color={C.accent}>{post}</Strike> : post}</span></Rise>
        {icon && <Stamp t0={(postAt ?? a + 0.6) + 0.1}><span style={{ filter: 'drop-shadow(0 3px 6px rgba(0,0,0,.5))', display: 'inline-flex' }}><Icon name={icon} size={58} color={C.accent} stroke={2.4} /></span></Stamp>}
      </div>}
    </div>
  )
}

/** PILLS: one or two stamped pills at the top ("your identity" / "≠ what you do"). */
function Pills({ a, b, items }: P<{ items: { text: string; at: number; dark?: boolean; icon?: string }[] }>) {
  const T = useTheme(), C = T.colors
  return <Win a={a} b={b}>{items.slice(0, 3).map((it, i) => <Abs key={i} y={290 + i * 110}><Stamp t0={it.at}><Pill bg={it.dark ? C.ink : C.base} color={it.dark ? C.accent : C.ink}>{it.icon && <Icon name={it.icon} size={42} color={it.dark ? C.accent : C.ink} stroke={2.4} />}{it.text}</Pill></Stamp></Abs>)}</Win>
}

/** LABEL SLIDE: one pill card that slides in from the right (a title, a role, a place). */
function LabelSlide({ a, b, text, icon }: P<{ text: string; icon?: string }>) {
  const T = useTheme(), C = T.colors
  return <Win a={a} b={b}><Abs y={290}><CardSlide t0={a} style={{ display: 'inline-flex', alignItems: 'center', gap: 16, padding: '20px 34px', background: C.base, border: 'none', borderRadius: 999 }}>{icon && <Icon name={icon} size={44} color={C.ink} stroke={2.4} />}<span style={sans(T.fonts.xb, text.length > 26 ? 40 : 48, C.ink, { letterSpacing: '.04em', textTransform: 'uppercase' })}>{text}</span></CardSlide></Abs></Win>
}

/** BIG WORD: one key word stamped at the top, optional pre-line and light rays behind. */
function BigWord({ a, b, word, pre, preAt, rays }: P<{ word: string; pre?: string; preAt?: number; rays?: boolean }>) {
  const T = useTheme(), C = T.colors
  return <Win a={Math.min(a, preAt ?? a)} b={b}>
    {rays && <Rays t0={a} x={540} y={380} r={300} color={C.accent} />}
    {pre && <Abs y={262}><span style={sans(T.fonts.light, 46, C.white, { textShadow: T.shadow })}><Said at={preAt ?? a - 0.4}>{pre}</Said></span></Abs>}
    <Abs y={pre ? 322 : 300}><Stamp t0={a}><span style={display(T, word.length > 9 ? 120 : 150, C.accent, { textShadow: T.shadow })}>{word}</span></Stamp></Abs>
  </Win>
}

/** STICKY NOTE: a note that pins at the top ("top of my mind"), kicker + one line. */
function StickyNote({ a, b, kicker, text }: P<{ kicker?: string; text: string }>) {
  const t = useTime(); const T = useTheme(), C = T.colors; const s = M.stamp(t, a)
  return <Win a={a} b={b} out={0.12}><div style={{ position: 'absolute', left: 290, top: 250, width: 500, padding: '30px 34px', background: C.accent, transform: `rotate(${-4 + s.rot / 3}deg) scale(${s.s})`, opacity: s.op, boxShadow: '0 22px 40px rgba(0,0,0,.35)' }}>
    {kicker && <div style={sans(T.fonts.xb, 28, C.ink, { letterSpacing: '.16em', marginBottom: 10, textTransform: 'uppercase' })}>{kicker}</div>}<div style={display(T, 56, C.ink, { textTransform: 'none' })}>{text}</div></div></Win>
}

/** ICON POP: 2–5 icons pop in one by one at the top, then fly up and away (accomplishments → taken away). */
function IconPop({ a, b, icons: list, ats, awayAt }: P<{ icons: string[]; ats?: number[]; awayAt?: number }>) {
  const t = useTime(); const T = useTheme(), C = T.colors; const n = Math.min(5, list.length); const gap = 1080 / n
  return <Win a={a} b={b} out={0.1}>{list.slice(0, n).map((ic, i) => { const at = ats?.[i] ?? a + i * 0.12; if (t < at) return null; const s = M.stamp(t, at); const k = awayAt != null ? M.ease.outCubic(M.cl((t - awayAt - i * 0.06) / 0.4) ** 1.5) : 0
    return <div key={i} style={{ position: 'absolute', left: gap * i + gap / 2 - 85, top: 280 + (i % 2) * 70 - k * 700, transform: `scale(${s.s}) rotate(${s.rot}deg)`, opacity: s.op * (1 - k), filter: k > 0.02 ? `blur(${k * 10}px)` : undefined }}><Tile size={170} bg={C.accent}><Icon name={ic} size={100} color={C.ink} /></Tile></div> })}</Win>
}

/** CRACK: hairline cracks across the top + (composition adds a shake). For "wreck", "break", "shatter". */
function CrackFx({ a, b, x = 880, y = 300, dark }: P<{ x?: number; y?: number; dark?: boolean }>) { const T = useTheme(); return <Crack t0={a} x={x} y={y} out={b} color={dark ? T.colors.ink : '#fff'} /> }

/** STACK WORDS: the same word stamped again and again, bigger each time ("constantly, constantly, constantly"). */
function StackWords({ a, b, word, ats }: P<{ word: string; ats: number[] }>) {
  const t = useTime(); const T = useTheme()
  return <Win a={a} b={b} out={0.12}>{ats.slice(0, 4).map((at, i) => t >= at && <Abs key={i} y={250 + i * 88}><Stamp t0={at}><span style={display(T, 76 + i * 16, T.colors.accent, { textShadow: T.shadow })}>{word}</span></Stamp></Abs>)}</Win>
}

/** GLOW: warm light from the top corner + optional icon with rays (a hopeful answer, faith, "yes"). */
function Glow({ a, b, icon, iconAt }: P<{ icon?: string; iconAt?: number }>) {
  const t = useTime(); const T = useTheme()
  return <>
    <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 80% 10%, rgba(255,214,150,.35), transparent 55%)', opacity: t < a || t > b ? 0 : M.cl((t - a) / 0.8) * (1 - M.cl((t - (b - 0.3)) / 0.3)), mixBlendMode: 'screen' }} />
    {icon && <Win a={iconAt ?? a} b={Math.min(b, (iconAt ?? a) + 1.2)}><Rays t0={iconAt ?? a} x={540} y={400} r={260} color={T.colors.accent} /><Abs y={330}><Stamp t0={iconAt ?? a}><span style={{ filter: 'drop-shadow(0 4px 10px rgba(0,0,0,.5))', display: 'inline-flex' }}><Icon name={icon} size={140} color={T.colors.accent} stroke={2.2} /></span></Stamp></Abs></Win>}
  </>
}

/** WORD CARD (full screen): lines of words that appear exactly as spoken, on dark or paper; optional strike on the last line. */
function WordCard({ a, b, lines, dark = true, strikeAt }: P<{ lines: { words: Timed; big?: boolean }[]; dark?: boolean; strikeAt?: number }>) {
  const t = useTime(); const T = useTheme(), C = T.colors; const fg = dark ? C.accent : C.ink, sub = dark ? C.white : C.ink
  let y = 1000 - lines.reduce((s, l) => s + (l.big ? 190 : 90), 0) / 2 - 80
  return <Panel a={a} b={b} bg={dark ? C.dark : C.paper}>
    {dark && <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 50% 45%, rgba(249,246,175,.10), transparent 60%)' }} />}
    {lines.map((l, i) => { const top = y; y += l.big ? 190 : 90; const last = i === lines.length - 1
      return <Abs key={i} y={top}><span style={{ position: 'relative', display: 'inline-block' }}><Words w={l.words} style={l.big ? display(T, l.words.map(w => w[0]).join(' ').length > 9 ? 150 : 190, fg) : sans(T.fonts.light, 66, sub)} />
        {last && strikeAt != null && t >= strikeAt && <span style={{ position: 'absolute', left: -8, right: -8, top: '54%', height: 6, background: C.accent, transformOrigin: '0 50%', transform: `scaleX(${M.ease.outCubic((t - strikeAt) / 0.25)})`, borderRadius: 3 }} />}</span></Abs> })}
  </Panel>
}

/** OBJECT ON A PEDESTAL (full): kicker words, an icon in a tile drops onto a pedestal, a big word stamps with rays, optional
 *  crack + shake, then the object is yanked away and the big word becomes `awayWord`. ("turn it into an idol … taken away") */
function ObjectDrop({ a, b, kicker, sub, icon, label, word, wordAt, crackAt, awayAt, awayWord }: P<{ kicker?: Timed; sub?: Timed; icon: string; label?: string; word: string; wordAt: number; crackAt?: number; awayAt?: number; awayWord?: string }>) {
  const t = useTime(); const T = useTheme(), C = T.colors
  const dropAt = (sub?.[0]?.[1] ?? a + 1.2); const drop = M.springOffset(t - dropAt, -520, 0, 14, 0.55)
  const yank = awayAt != null ? M.ease.outCubic(M.cl((t - awayAt) / 0.45) ** 1.5) * -1400 : 0; const ped = 1 - M.spring(t - (dropAt - 0.24), 16, 0.8)
  const away = awayAt != null && t >= awayAt - 0.06
  return <Panel a={a} b={b} bg={`linear-gradient(180deg, ${C.paper} 0%, #EADFCF 100%)`}>
    {kicker && <Abs y={252}><Words w={kicker} style={sans(T.fonts.bold, 64, C.ink)} /></Abs>}
    {sub && <Abs y={340}><Words w={sub} style={sans(T.fonts.light, 56, C.ink)} /></Abs>}
    <Abs y={410}><div style={{ position: 'relative', display: 'inline-block', isolation: 'isolate' }}>
      {!away ? <Stamp t0={wordAt}><span style={display(T, word.length > 8 ? 150 : 200, C.ink)}>{word}</span></Stamp> : <Stamp t0={awayAt!}><span style={display(T, 130, C.ink)}>{awayWord ?? 'gone'}</span></Stamp>}
      {!away && <Marker t0={wordAt + 0.14} color={C.accent} top="62%" h={40} />}</div></Abs>
    <Rays t0={wordAt} x={540} y={810} r={500} color={C.accent2} out={awayAt} />
    {t >= dropAt && <div style={{ position: 'absolute', left: 370, top: 640 + drop + yank, width: 340, height: 340, display: 'grid', placeItems: 'center', filter: awayAt != null && t > awayAt ? `blur(${M.cl((t - awayAt) * 20)}px)` : undefined }}>
      <Tile size={340} bg={C.base}><Icon name={icon} size={210} color={C.ink} /></Tile>
      {label && <div style={{ position: 'absolute', top: -58, width: 420, textAlign: 'center', ...sans(T.fonts.xb, 42, C.ink, { letterSpacing: '.12em', textTransform: 'uppercase' }) }}>{label}</div>}</div>}
    <div style={{ position: 'absolute', left: 300, top: 980 + ped * 500, width: 480, height: 110, borderRadius: 14, background: C.ink, boxShadow: '0 30px 60px rgba(0,0,0,.25)' }} />
    <div style={{ position: 'absolute', left: 340, top: 1090 + ped * 500, width: 400, height: 40, borderRadius: 10, background: '#3A302A' }} />
    {crackAt != null && <Crack t0={crackAt} x={560} y={820} out={(awayAt ?? b) - 0.15} color={C.ink} />}
    <Bubble at={a + 0.35} ring={C.base} />
  </Panel>
}

/** SWAP OBJECT (full): two lines; an icon tile slides in on the first and flies out on the second ("he can give & take away"). */
function SwapObject({ a, b, line1, line2, icon, inAt, outAt }: P<{ line1: Timed; line2: Timed; icon: string; inAt: number; outAt: number }>) {
  const t = useTime(); const T = useTheme(), C = T.colors; const s = M.cardSlide(t, inAt, 900); const out = M.ease.outCubic(M.cl((t - outAt) / 0.35) ** 1.4) * -1500
  return <Panel a={a} b={b} bg={`linear-gradient(180deg, ${C.base}, ${C.accent2})`}>
    <Abs y={280}><Words w={line1} style={display(T, 120, C.ink)} /></Abs>
    <Abs y={420}><Words w={line2} style={display(T, 104, C.paper)} /></Abs>
    {t >= inAt && <div style={{ position: 'absolute', left: 330, top: 640, transform: `translateX(${s.x + out}px) rotate(${(s.x + out) / 60}deg)`, filter: Math.abs(out) > 20 || s.blurX > 1 ? `blur(${Math.min(12, Math.abs(out) / 60 + s.blurX / 3)}px)` : undefined }}>
      <Tile size={420} bg={C.paper}><Icon name={icon} size={260} color={C.ink} stroke={1.6} /></Tile></div>}
    <Bubble at={a + 0.25} ring={C.paper} />
  </Panel>
}

/** PEEL GRID (full, dark): a grid of icons (what you have) peels away one by one, then a big word and a question. */
function PeelGrid({ a, b, kicker, icons: list, popAt, peelAt, word, wordAt, sub, question }: P<{ kicker?: Timed; icons: string[]; popAt: number; peelAt: number; word?: string; wordAt?: number; sub?: Timed; question?: Timed }>) {
  const t = useTime(); const T = useTheme(), C = T.colors
  return <Panel a={a} b={b} bg={C.dark}>
    {kicker && <Abs y={252}><Words w={kicker} style={sans(T.fonts.bold, 62, C.paper)} /></Abs>}
    {list.slice(0, 6).map((ic, i) => { const at = popAt + i * 0.06, go = peelAt + i * 0.12; if (t < at) return null
      const s = M.stamp(t, at); const k = M.ease.outCubic(M.cl((t - go) / 0.35) ** 1.3); const dir = i % 2 ? 1 : -1
      return <div key={i} style={{ position: 'absolute', left: 135 + (i % 3) * 290, top: 420 + Math.floor(i / 3) * 290, opacity: 1 - k, transform: `translate(${dir * k * 900}px, ${-k * 300}px) rotate(${dir * k * 40}deg) scale(${s.s})`, filter: k > 0.02 ? `blur(${k * 14}px)` : undefined }}>
        <Tile size={230} bg="#211C19" style={{ border: `3px solid ${C.base}` }}><Icon name={ic} size={120} color={C.paper} stroke={1.6} /></Tile></div> })}
    {word && <Abs y={560}><span style={display(T, word.length > 8 ? 150 : 190, C.accent)}><Said at={wordAt ?? peelAt + 0.8}>{word}</Said></span></Abs>}
    {sub && <Abs y={790}><Words w={sub} style={sans(T.fonts.bold, 56, C.paper)} /></Abs>}
    {question && <Abs y={920}><Words w={question} style={sans(T.fonts.xb, 80, C.white)} /></Abs>}
    <Bubble at={a + 0.2} ring={C.accent} />
  </Panel>
}

/** BLOCKS BUILD (split): blocks stack into a foundation, an icon lands on top with rays, a kicker + title, up to 2 check pills. */
function BlocksBuild({ a, b, kicker, title, titleAt, icon, blockAts, pills }: P<{ kicker?: string; title?: string; titleAt?: number; icon?: string; blockAts: number[]; pills?: { text: string; at: number }[] }>) {
  const t = useTime(); const T = useTheme(), C = T.colors
  const block = (i: number, at: number) => { const w = [480, 360, 240][i] ?? 200, x = 540 - w / 2, y = 690 - i * 70; const d = M.springOffset(t - at, -260, 0, 18, 0.6)
    return t < at ? null : <div key={i} style={{ position: 'absolute', left: x, top: y + d, width: w, height: 70, borderRadius: 12, background: i % 2 ? C.base : C.accent2, boxShadow: 'inset 0 -6px 0 rgba(0,0,0,.12)', opacity: M.cl((t - at) / 0.06) }} /> }
  const ia = titleAt ?? blockAts[blockAts.length - 1] + 0.6
  return <SplitTop a={a} b={b} bg={C.paper}>
    {kicker && <Abs y={250}><span style={sans(T.fonts.bold, 44, C.accent2, { letterSpacing: '.14em', textTransform: 'uppercase' })}><Said at={blockAts[0] ?? a}>{kicker}</Said></span></Abs>}
    {title && <Abs y={312}><span style={display(T, 108, C.ink)}><Said at={ia}>{title}</Said></span></Abs>}
    {icon && <Rays t0={ia} x={540} y={540} r={300} color={C.accent} />}
    {icon && t >= ia && <div style={{ position: 'absolute', left: 455, top: 440, opacity: M.cl((t - ia) / 0.15), transform: `scale(${0.6 + 0.4 * M.spring(t - ia, 14, 0.6)})` }}><Icon name={icon} size={170} color={C.ink} stroke={1.6} fill={C.accent} /></div>}
    {blockAts.slice(0, 3).map((at, i) => block(i, at))}
    {(pills ?? []).slice(0, 2).map((p, i) => t >= p.at && <div key={i} style={{ position: 'absolute', [i ? 'right' : 'left']: 36, top: 410 + i * 130 }}><Stamp t0={p.at}><Pill bg={C.ink} color={C.paper} size={42}><Icon name="check" size={42} stroke={3} color={C.accent} />{p.text}</Pill></Stamp></div>)}
  </SplitTop>
}

/** RING FILL (split): kicker words, a dial that fills (time, money, energy) with a turning hand, then a check box + title. */
function RingFill({ a, b, kicker, heartAt, label, ringAt, fill = 0.72, checkTitle, checkAt }: P<{ kicker?: Timed; heartAt?: number; label?: string; ringAt: number; fill?: number; checkTitle?: Timed; checkAt?: number }>) {
  const t = useTime(); const T = useTheme(), C = T.colors; const R = 150, Cc = 2 * Math.PI * R
  const f = fill * (1 - Math.exp(-2.2 * Math.max(0, t - ringAt))); const ringOut = checkAt != null ? M.cl((t - (checkAt - 0.45)) / 0.35) : 0; const chk = checkAt != null ? M.ease.outCubic((t - checkAt - 0.4) / 0.3) : 0
  return <SplitTop a={a} b={b} bg={C.paper}>
    {kicker && <Abs y={250}><Words w={kicker} style={sans(T.fonts.bold, 60, C.ink)} />{heartAt != null && t >= heartAt && <span style={{ position: 'absolute', right: 30, top: -10 }}><Stamp t0={heartAt}><Icon name="heart" size={70} color="#C2410C" fill="#C2410C" /></Stamp></span>}</Abs>}
    <div style={{ position: 'absolute', left: 540 - R - 30, top: 340, opacity: (t < ringAt - 0.15 ? 0 : M.cl((t - ringAt + 0.15) / 0.2)) * (1 - ringOut), transform: `scale(${1 - 0.3 * ringOut})` }}>
      <svg width={2 * R + 60} height={2 * R + 60}><circle cx={R + 30} cy={R + 30} r={R} fill="none" stroke={C.line} strokeWidth={34} />
        <circle cx={R + 30} cy={R + 30} r={R} fill="none" stroke={C.base} strokeWidth={34} strokeLinecap="round" strokeDasharray={`${Cc * f} ${Cc}`} transform={`rotate(-90 ${R + 30} ${R + 30})`} />
        <line x1={R + 30} y1={R + 30} x2={R + 30 + Math.cos((t - ringAt) * 9 - Math.PI / 2) * (R - 50)} y2={R + 30 + Math.sin((t - ringAt) * 9 - Math.PI / 2) * (R - 50)} stroke={C.ink} strokeWidth={10} strokeLinecap="round" /><circle cx={R + 30} cy={R + 30} r={12} fill={C.ink} /></svg>
      {label && <div style={sans(T.fonts.xb, 34, C.ink, { letterSpacing: '.12em', textAlign: 'center', marginTop: 8, textTransform: 'uppercase' })}>{label}</div>}
    </div>
    {checkAt != null && t >= checkAt - 0.05 && <div style={{ position: 'absolute', left: 0, right: 0, top: 360, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24 }}>
      <Stamp t0={checkAt}><div style={{ width: 200, height: 200, borderRadius: 40, border: `10px solid ${C.ink}`, display: 'grid', placeItems: 'center', background: C.base }}>
        <svg width={150} height={150} viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7" fill="none" stroke={C.ink} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - chk} /></svg></div></Stamp>
      {checkTitle && <Words w={checkTitle} style={display(T, 96, C.ink)} />}</div>}
  </SplitTop>
}

/** CHECK CARDS (split): up to 3 cards slide in (check = do this, break = don't: a chain that snaps), then a question. */
function CheckCards({ a, b, cards, question }: P<{ cards: { text: string; at: number; kind?: 'check' | 'break' | 'x'; breakAt?: number }[]; question?: Timed }>) {
  const t = useTime(); const T = useTheme(), C = T.colors
  return <SplitTop a={a} b={b} bg={C.paper}>
    {cards.slice(0, 3).map((c, i) => { if (t < c.at) return null; const dark = c.kind !== 'check'; const broken = c.kind === 'break' && t >= (c.breakAt ?? c.at + 0.6)
      return <div key={i} style={{ position: 'absolute', left: 90 + i * 60, top: 250 + i * 180 }}><CardSlide t0={c.at} style={{ padding: '26px 34px', display: 'flex', alignItems: 'center', gap: 24, background: dark ? C.ink : '#fff', border: dark ? 'none' : `1px solid ${C.line}` }}>
        <div style={{ width: 84, height: 84, borderRadius: 42, background: c.kind === 'check' ? C.base : broken ? C.accent : '#3A302A', display: 'grid', placeItems: 'center', transform: `rotate(${broken ? M.springOffset(t - (c.breakAt ?? c.at + 0.6), 18, 0, 20, 0.4) : 0}deg)` }}>
          <Icon name={c.kind === 'check' ? 'check' : c.kind === 'x' ? 'x' : broken ? 'unlink' : 'link'} size={50} stroke={3} color={c.kind === 'check' || broken ? C.ink : C.paper} /></div>
        <span style={sans(T.fonts.xb, 48, dark ? C.paper : C.ink, { textTransform: 'uppercase' })}>{c.text}</span></CardSlide></div> })}
    {question && <Abs y={640}><Words w={question} style={display(T, 96, C.ink)} /></Abs>}
  </SplitTop>
}

/** END CARD (full): the core line, a light second line, CTA pill ("follow for more" or the video's own CTA), handle. */
function EndCard({ a, b, line1, line2, cta = 'follow for more', handle }: P<{ line1: string; line2?: string; cta?: string; handle?: string }>) {
  const T = useTheme(), C = T.colors
  return <Panel a={a} b={b + 0.1} bg={`linear-gradient(180deg, ${C.paper}, ${C.base})`} from="top">
    <Abs y={560}><span style={display(T, line1.length > 22 ? 96 : 118, C.ink)}><Said at={a + 0.15}>{line1}</Said></span></Abs>
    {line2 && <Abs y={820}><span style={sans(T.fonts.light, 62, C.ink)}><Said at={a + 0.45}>{line2}</Said></span></Abs>}
    <Abs y={990}><Stamp t0={a + 0.75}><Pill bg={C.ink} color={C.paper} size={50}>{cta}</Pill></Stamp></Abs>
    {handle && <Abs y={1120}><span style={sans(T.fonts.bold, 48, C.ink)}><Said at={a + 1.0}>{handle}</Said></span></Abs>}
  </Panel>
}

// ---- registry (read by the composition, and exported to catalog/scenes.json for the planner) -------------------------
// room = the scene needs empty space above the head: the composition shrinks the footage toward the bottom until the head
// top is at this y (blurred copy behind). fx = transition drawn above everything (may overlap any scene).
// hideCaps = the scene shows the spoken words itself, so captions hide while it runs. sfx = the sound the planner puts on it.
export type SceneDef = { id: string; kind: 'overlay' | 'full' | 'split'; use: string; props: string; min?: number; max?: number; room?: number; fx?: boolean; hideCaps?: boolean; sfx?: string; C: (p: any) => ReactNode }
export const SCENES: SceneDef[] = [
  { id: 'headline', kind: 'overlay', use: 'Hook at 0 s (and a callback near the end): her headline style.', props: '{pre?, main, post?, postAt?, strikeAt?, icon?}', min: 1.5, max: 4, C: Headline },
  { id: 'pills', kind: 'overlay', use: 'Two short contrasting phrases stamped at the top (A ≠ B, this not that).', props: '{items:[{text, at, dark?, icon?}]}', min: 1, max: 3, C: Pills },
  { id: 'label_slide', kind: 'overlay', use: 'Who/what label: a role, place, product, step name.', props: '{text, icon?}', min: 1, max: 2.5, C: LabelSlide },
  { id: 'big_word', kind: 'overlay', use: 'One key word she stresses, stamped at the top (optionally with a pre-line and rays).', props: '{word, pre?, preAt?, rays?}', min: 0.8, max: 2, C: BigWord },
  { id: 'sticky_note', kind: 'overlay', use: 'A reminder / rule / quote she tells herself.', props: '{kicker?, text}', min: 0.8, max: 2, C: StickyNote },
  { id: 'icon_pop', kind: 'overlay', use: 'A list of things (wins, tools, items) popping in; optional fly away when they are lost.', props: '{icons:[lucide names], ats?:[s], awayAt?}', min: 1, max: 3, C: IconPop },
  { id: 'crack', kind: 'overlay', use: 'Wreck / break / shatter moment (add a shake in camera.shakes at the same time).', props: '{x?, y?}', min: 0.5, max: 1, C: CrackFx },
  { id: 'stack_words', kind: 'overlay', use: 'A word she repeats (3 times): stamped bigger each time. Pair with jump-cut zooms.', props: '{word, ats:[s,s,s]}', min: 1, max: 2.5, C: StackWords },
  { id: 'glow', kind: 'overlay', use: 'Warm hopeful light for the answer/resolution, optional icon with rays (faith, success).', props: '{icon?, iconAt?}', min: 1, max: 3.5, C: Glow },
  { id: 'word_card', kind: 'full', use: 'Her core line, word by word, full screen (dark or paper). Max ~2.5 s.', props: '{lines:[{words:[[word, at]], big?}], dark?, strikeAt?}', min: 1.5, max: 3, C: WordCard },
  { id: 'object_drop', kind: 'full', use: 'Something put on a pedestal / made too important, optionally cracked and taken away.', props: '{kicker?:[[w,at]], sub?:[[w,at]], icon, label?, word, wordAt, crackAt?, awayAt?, awayWord?}', min: 3, max: 6, C: ObjectDrop },
  { id: 'swap_object', kind: 'full', use: 'Give vs take, before vs after, in vs out: an object slides in then flies out.', props: '{line1:[[w,at]], line2:[[w,at]], icon, inAt, outAt}', min: 1.5, max: 3, C: SwapObject },
  { id: 'peel_grid', kind: 'full', use: 'Losing everything / stripping away: icons peel off, then a big word and a question.', props: '{kicker?:[[w,at]], icons:[≤6], popAt, peelAt, word?, wordAt?, sub?:[[w,at]], question?:[[w,at]]}', min: 3, max: 5, C: PeelGrid },
  { id: 'blocks_build', kind: 'split', use: 'Building a foundation / steps stacking, an icon on top, up to 2 check pills.', props: '{kicker?, title?, titleAt?, icon?, blockAts:[3 s], pills?:[{text, at}]}', min: 3, max: 5, C: BlocksBuild },
  { id: 'ring_fill', kind: 'split', use: 'Time / money / energy filling up (a dial), then a check box with a title.', props: '{kicker?:[[w,at]], heartAt?, label?, ringAt, fill?, checkTitle?:[[w,at]], checkAt?}', min: 3, max: 6.5, C: RingFill },
  { id: 'check_cards', kind: 'split', use: 'Do / don\'t list: check cards and a breaking chain, then a question.', props: '{cards:[{text, at, kind: check|break|x, breakAt?}], question?:[[w,at]]}', min: 2.5, max: 4, C: CheckCards },
  ...SHOWREEL_SCENES,
  { id: 'end_card', kind: 'full', use: 'Always last (≈2.5 s after she stops): core line, CTA (her own CTA if she said one, else "follow for more"), handle.', props: '{line1, line2?, cta?, handle?}', min: 2, max: 3, C: EndCard },
]
export const SCENE_BY_ID = Object.fromEntries(SCENES.map(s => [s.id, s])) as Record<string, SceneDef>
export { pick }
