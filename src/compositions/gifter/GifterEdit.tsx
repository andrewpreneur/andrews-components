// McKinlee (LeadGetter) — "Worship the gifter, not the gift". One fully edited 9:16 reel, 62.3 s.
// Real footage (frames in /edit/f) + face-anchored camera + her caption style + motion-graphic scenes timed to her words.
// Shoot: node tools/shoot_edit.mjs gifter-edit /dev/shm/edit/f out.mp4   (then tools/gifter_mix.py adds voice, music, SFX)
import type { CSSProperties, ReactNode } from 'react'
import { Gift, Briefcase, Cross, Heart, Check, Trophy, Medal, Star, Crown, House, Car, Banknote, Smartphone, Gem, Link, Unlink } from 'lucide-react'
import { useTime } from '@/video/time'
import * as M from '@/video/motion'
import { Rise, LetterRise, WordRise, Stamp, CardSlide, Strike } from '@/video/components/primitives'
import { faceAt, makeCamera, shakeAt, Footage, FaceBubble, BrandCaptions, Crack, Rays, Panel, Said, Marker, type W, type CamKey } from '@/video/components/edit'
import data from './data.json'

const WORDS = data.words as W[]; const FACE = data.face as number[][]
const FR = { base: '/edit/f', count: 1794 }
const C = { tan: '#D8B48F', cream: '#F4EDE3', ink: '#1E1A17', yellow: '#F9F6AF', gold: '#C9A26B', white: '#FFFFFF', black: '#0E0C0B', line: '#E6DACB' }
const F = { light: 'MontL', bold: 'MontB', xb: 'MontXB', serif: 'PlayBI' }
const FONTS = `@font-face{font-family:MontL;src:url(/fonts/Montserrat-Light.ttf)}@font-face{font-family:MontB;src:url(/fonts/Montserrat-Bold.ttf)}@font-face{font-family:MontXB;src:url(/fonts/Montserrat-ExtraBold.ttf)}@font-face{font-family:PlayBI;src:url(/fonts/PlayfairDisplay-BlackItalic.ttf)}`
const SH = '0 3px 10px rgba(0,0,0,.55), 0 1px 2px rgba(0,0,0,.35)'
const serif = (size: number, color = C.yellow, extra: CSSProperties = {}): CSSProperties => ({ fontFamily: F.serif, fontSize: size, color, textTransform: 'uppercase', letterSpacing: '-0.01em', lineHeight: 1.0, ...extra })
const sans = (size: number, fam = F.bold, color = C.white, extra: CSSProperties = {}): CSSProperties => ({ fontFamily: fam, fontSize: size, color, lineHeight: 1.12, ...extra })

// ---- edit plan ---------------------------------------------------------------------------------------------------
type Seg = { a: number; b: number; mode: 'cam' | 'full' | 'split' }
export const SEGS: Seg[] = [
  { a: 0, b: 4.0, mode: 'cam' }, { a: 4.0, b: 9.3, mode: 'full' }, { a: 9.3, b: 10.6, mode: 'cam' }, { a: 10.6, b: 15.2, mode: 'split' },
  { a: 15.2, b: 19.8, mode: 'cam' }, { a: 19.8, b: 22.3, mode: 'full' }, { a: 22.3, b: 25.4, mode: 'cam' }, { a: 25.4, b: 31.45, mode: 'split' },
  { a: 31.45, b: 33.45, mode: 'full' }, { a: 33.45, b: 49.1, mode: 'cam' }, { a: 49.1, b: 52.7, mode: 'split' }, { a: 52.7, b: 56.7, mode: 'full' },
  { a: 56.7, b: 59.8, mode: 'cam' }, { a: 59.8, b: 62.3, mode: 'full' },
]
export const DUR = 62.3
const CAM: CamKey[] = [[0, 1.17], [0.06, 1.07], [1.84, 1.0], [2.36, 1.08], [3.4, 1.02], [9.3, 1.06], [15.2, 1.0], [18.8, 1.08], [22.3, 1.03], [24.44, 1.15],
  [25.4, 1.0], [31.45, 1.02], [33.45, 1.03], [35.18, 1.13], [36.6, 1.03], [38.26, 1.0], [40.98, 1.1], [41.72, 1.0], [44.14, 1.12, 'cut'], [44.98, 1.22, 'cut'],
  [45.48, 1.32, 'cut'], [45.88, 1.0, 'cut'], [47.08, 1.08], [49.1, 1.0], [56.7, 1.03], [58.48, 1.14], [59.2, 1.1]]
const camAt = makeCamera(CAM)
const SHAKES = [[0, 0.3, 10], [6.46, 0.3, 10], [7.26, 0.5, 24], [24.44, 0.25, 8], [40.98, 0.55, 26], [44.14, 0.2, 8], [44.98, 0.2, 10], [45.48, 0.2, 12], [54.26, 0.3, 12]]
const EMPH = new Set(['gifter', 'gift', 'identity', 'idol', 'wreck', 'christ', 'never', 'foundation', 'constantly', 'ambitious', 'priorities', 'give', 'idolize', 'accomplishments', 'steward', 'attached', 'okay', 'god', 'everything', 'yes', 'fine'])
const CAP = { base: sans(70, F.xb), emph: serif(84, C.yellow), shadow: SH, upperEmph: true }
const HIDE_CAPS = [[0, 1.84], [44.1, 49.1], ...SEGS.filter(s => s.mode === 'full').map(s => [s.a, s.b])]

function splitK(t: number) {
  for (const s of SEGS) if (s.mode === 'split' && t >= s.a - 0.01 && t < s.b) { const i = M.spring(t - s.a, 22, 0.9); const o = M.ease.inOutCubic(M.cl((t - (s.b - 0.25)) / 0.25)); return M.cl(i) * (1 - o) }
  return 0
}

// ---- scene helpers -----------------------------------------------------------------------------------------------
const Abs = ({ x = 0, y, w = 1080, center = true, children, style }: { x?: number; y: number; w?: number; center?: boolean; children: ReactNode; style?: CSSProperties }) =>
  <div style={{ position: 'absolute', left: x, top: y, width: w, textAlign: center ? 'center' : 'left', ...style }}>{children}</div>
function Win({ a, b, children, out = 0.25 }: { a: number; b: number; children: ReactNode; out?: number }) {
  const t = useTime(); if (t < a || t >= b) return null
  const k = M.cl((t - (b - out)) / out); return <div style={{ position: 'absolute', inset: 0, opacity: 1 - k, filter: k > 0.02 ? `blur(${k * 8}px)` : undefined }}>{children}</div>
}
const Pill = ({ children, bg = C.tan, color = C.ink, style }: { children: ReactNode; bg?: string; color?: string; style?: CSSProperties }) =>
  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 16, padding: '18px 34px', borderRadius: 999, background: bg, color, fontFamily: F.xb, fontSize: 44, letterSpacing: '0.02em', textTransform: 'uppercase', boxShadow: '0 14px 40px rgba(0,0,0,.25)', ...style }}>{children}</div>
const Tile = ({ children, size = 220, bg = C.cream, style }: { children: ReactNode; size?: number; bg?: string; style?: CSSProperties }) =>
  <div style={{ width: size, height: size, borderRadius: size * 0.22, background: bg, display: 'grid', placeItems: 'center', boxShadow: '0 20px 50px rgba(0,0,0,.18)', ...style }}>{children}</div>

/** Her headline: light pre-line, big yellow serif, bold post-line (measured from her posted reels). */
function Headline({ t0, pre, main, post, postAt, strikeAt, out }: { t0: number; pre: string; main: string; post: string; postAt: number; strikeAt?: number; out: number }) {
  const t = useTime(); if (t < t0 - 0.05 || t > out + 0.3) return null
  const o = 1 - M.cl((t - out) / 0.3)
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 250, textAlign: 'center', opacity: o, filter: o < 0.98 ? `blur(${(1 - o) * 8}px)` : undefined }}>
      <WordRise text={pre} t0={t0} stagger={0.06} style={sans(46, F.light, C.white, { textShadow: SH })} />
      <div style={{ marginTop: 6, display: 'flex', justifyContent: 'center' }}><LetterRise text={main.toUpperCase()} t0={t0 + 0.06} size={98} color={C.yellow} font={400} style={{ fontFamily: F.serif, letterSpacing: '-0.01em', textShadow: SH }} /></div>
      <div style={{ marginTop: 10, display: 'inline-flex', alignItems: 'center', gap: 14 }}>
        <Rise t0={postAt} dy={20}><span style={sans(52, F.bold, C.white, { textShadow: SH })}>{strikeAt != null ? <Strike tStrike={strikeAt} color={C.yellow}>{post}</Strike> : post}</span></Rise>
        {strikeAt != null && <Stamp t0={postAt + 0.1}><Gift size={58} color={C.yellow} strokeWidth={2.4} style={{ filter: 'drop-shadow(0 3px 6px rgba(0,0,0,.5))' }} /></Stamp>}
      </div>
    </div>
  )
}

// ---- scenes ------------------------------------------------------------------------------------------------------
function SceneIdol({ face }: { face: { x: number; y: number; h: number } }) {
  const t = useTime(); const sh = shakeAt(SHAKES, t)
  const drop = M.springOffset(t - 5.54, -520, 0, 14, 0.55); const yank = M.ease.outCubic(M.cl((t - 8.66) / 0.45) ** 1.5) * -1400
  const ped = 1 - M.spring(t - 5.3, 16, 0.8)
  return (
    <Panel a={4.0} b={9.3} bg={`linear-gradient(180deg, ${C.cream} 0%, #EADFCF 100%)`}>
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${sh.x}px, ${sh.y}px)` }}>
        <Abs y={252}><span style={sans(64, F.bold, C.ink)}><Said at={4.10}>because</Said> <Said at={4.38}>if</Said> <Said at={4.66}>you</Said> <Said at={4.86}>do…</Said></span></Abs>
        <Abs y={340}><span style={sans(56, F.light, C.ink)}><Said at={5.54}>and turn that into</Said></span></Abs>
        <Abs y={410}>
          <div style={{ position: 'relative', display: 'inline-block', isolation: 'isolate' }}>
            {t < 8.6 ? <Stamp t0={6.46}><span style={serif(200, C.ink)}>an idol</span></Stamp> : <Stamp t0={8.66}><span style={serif(130, C.ink)}>taken away</span></Stamp>}
            {t < 8.6 && <Marker t0={6.6} color={C.yellow} top="62%" h={40} />}
          </div>
        </Abs>
        <Rays t0={6.46} x={540} y={810} r={500} color={C.gold} out={8.66} />
        {t >= 5.54 && <div style={{ position: 'absolute', left: 540 - 170, top: 640 + drop + yank, width: 340, height: 340, display: 'grid', placeItems: 'center', filter: t > 8.66 ? `blur(${M.cl((t - 8.66) * 20)}px)` : undefined }}>
          <Tile size={340} bg={C.tan}><Briefcase size={210} color={C.ink} strokeWidth={1.8} /></Tile>
          <div style={{ position: 'absolute', top: -58, width: 420, textAlign: 'center', ...sans(42, F.xb, C.ink, { letterSpacing: '.12em' }) }}>WHAT YOU DO</div>
        </div>}
        <div style={{ position: 'absolute', left: 300, top: 980 + ped * 500, width: 480, height: 110, borderRadius: 14, background: C.ink, boxShadow: '0 30px 60px rgba(0,0,0,.25)' }} />
        <div style={{ position: 'absolute', left: 340, top: 1090 + ped * 500, width: 400, height: 40, borderRadius: 10, background: '#3A302A' }} />
        <Crack t0={7.26} x={560} y={820} out={8.5} color={C.ink} />
        <FaceBubble {...FR} face={face} x={52} y={1140} size={290} t0={4.35} ring={C.tan} />
      </div>
    </Panel>
  )
}

function SceneFoundation() {
  const t = useTime()
  const block = (i: number, x: number, y: number, w: number, at: number) => { const d = M.springOffset(t - at, -260, 0, 18, 0.6); return t < at ? null : <div key={i} style={{ position: 'absolute', left: x, top: y + d, width: w, height: 70, borderRadius: 12, background: i % 2 ? C.tan : C.gold, boxShadow: 'inset 0 -6px 0 rgba(0,0,0,.12)', opacity: M.cl((t - at) / 0.06) }} /> }
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: 1080, height: 840, background: C.cream, transform: `translateY(${-(1 - M.spring(t - 10.6, 20, 0.85)) * 840 - M.ease.inOutCubic(M.cl((t - 14.95) / 0.25)) * 840}px)`, overflow: 'hidden' }}>
      <Abs y={250}><span style={sans(44, F.bold, C.gold, { letterSpacing: '.14em', textTransform: 'uppercase' })}><Said at={10.80}>a firm foundation</Said></span></Abs>
      <Abs y={312}><span style={serif(108, C.ink)}><Said at={12.08}>Christ</Said></span></Abs>
      <Rays t0={12.08} x={540} y={540} r={300} color={C.yellow} />
      {t >= 12.08 && <div style={{ position: 'absolute', left: 540 - 85, top: 440, opacity: M.cl((t - 12.08) / 0.15), transform: `scale(${0.6 + 0.4 * M.spring(t - 12.08, 14, 0.6)})` }}><Cross size={170} color={C.ink} strokeWidth={1.6} fill={C.yellow} /></div>}
      {block(0, 300, 690, 480, 10.80)}{block(1, 360, 620, 360, 11.04)}{block(2, 420, 550, 240, 11.30)}
      {t >= 12.88 && <div style={{ position: 'absolute', left: 36, top: 410 }}><Stamp t0={12.88}><Pill bg={C.ink} color={C.cream} style={{ fontSize: 42 }}><Check size={42} strokeWidth={3} color={C.yellow} />never changes</Pill></Stamp></div>}
      {t >= 14.26 && <div style={{ position: 'absolute', right: 36, top: 540 }}><Stamp t0={14.26}><Pill bg={C.ink} color={C.cream} style={{ fontSize: 42 }}><Check size={42} strokeWidth={3} color={C.yellow} />never goes away</Pill></Stamp></div>}
    </div>
  )
}

function SceneWords() {
  return (
    <Panel a={19.8} b={22.3} bg={C.black}>
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 50% 45%, rgba(249,246,175,.10), transparent 60%)' }} />
      <Abs y={560}><span style={serif(190, C.yellow)}><Said at={19.92}>worship</Said></span></Abs>
      <Abs y={770}><span style={{ position: 'relative', display: 'inline-block', isolation: 'isolate' }}><span style={serif(150, C.yellow)}><Said at={20.30}>the</Said> <Said at={20.56}>gifter</Said></span></span></Abs>
      <Abs y={960}><span style={sans(66, F.light, C.white)}><Said at={21.04}>and</Said> <Said at={21.32}>not</Said> <span style={{ position: 'relative', display: 'inline-block' }}><Said at={21.52}>the</Said> <Said at={21.74}>gift.</Said><StrikeAt t0={21.95} /></span></span></Abs>
    </Panel>
  )
}
function StrikeAt({ t0 }: { t0: number }) { const t = useTime(); const k = M.ease.outCubic((t - t0) / 0.25); return t < t0 ? null : <span style={{ position: 'absolute', left: -8, right: -8, top: '54%', height: 6, background: C.yellow, transformOrigin: '0 50%', transform: `scaleX(${k})`, borderRadius: 3 }} /> }

function SceneTime() {
  const t = useTime(); const fill = 0.72 * (1 - Math.exp(-2.2 * Math.max(0, t - 27.96))); const R = 150, Cc = 2 * Math.PI * R
  const ringOut = M.cl((t - 29.9) / 0.35); const chk = M.ease.outCubic((t - 30.76) / 0.3)
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: 1080, height: 840, background: C.cream, transform: `translateY(${-(1 - M.spring(t - 25.4, 20, 0.85)) * 840 - M.ease.inOutCubic(M.cl((t - 31.2) / 0.25)) * 840}px)`, overflow: 'hidden' }}>
      <Abs y={250}><span style={sans(60, F.bold, C.ink)}><Said at={25.68}>obviously</Said> <Said at={26.22}>love</Said> <Said at={26.56}><span style={{ position: 'relative', display: 'inline-block', isolation: 'isolate' }}>business<Marker t0={26.7} color={C.yellow} top="58%" h={22} /></span></Said></span>
        {t >= 26.22 && <span style={{ position: 'absolute', left: 930, top: -10 }}><Stamp t0={26.22}><Heart size={70} color="#C2410C" fill="#C2410C" /></Stamp></span>}</Abs>
      <div style={{ position: 'absolute', left: 540 - R - 30, top: 340, opacity: (t < 27.8 ? 0 : M.cl((t - 27.8) / 0.2)) * (1 - ringOut), transform: `scale(${1 - 0.3 * ringOut})` }}>
        <svg width={2 * R + 60} height={2 * R + 60}>
          <circle cx={R + 30} cy={R + 30} r={R} fill="none" stroke={C.line} strokeWidth={34} />
          <circle cx={R + 30} cy={R + 30} r={R} fill="none" stroke={C.tan} strokeWidth={34} strokeLinecap="round" strokeDasharray={`${Cc * fill} ${Cc}`} transform={`rotate(-90 ${R + 30} ${R + 30})`} />
          <line x1={R + 30} y1={R + 30} x2={R + 30 + Math.cos((t - 27.96) * 9 - Math.PI / 2) * (R - 50)} y2={R + 30 + Math.sin((t - 27.96) * 9 - Math.PI / 2) * (R - 50)} stroke={C.ink} strokeWidth={10} strokeLinecap="round" />
          <circle cx={R + 30} cy={R + 30} r={12} fill={C.ink} />
        </svg>
        <div style={{ ...sans(34, F.xb, C.ink, { letterSpacing: '.12em', textAlign: 'center', marginTop: 8 }) }}>MY DAY</div>
      </div>
      {t >= 30.3 && <div style={{ position: 'absolute', left: 0, right: 0, top: 360, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24 }}>
        <Stamp t0={30.34}><div style={{ width: 200, height: 200, borderRadius: 40, border: `10px solid ${C.ink}`, display: 'grid', placeItems: 'center', background: C.tan }}>
          <svg width={150} height={150} viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7" fill="none" stroke={C.ink} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - chk} /></svg></div></Stamp>
        <span style={serif(96, C.ink)}><Said at={30.34}>priorities</Said> <Said at={30.76}>in check</Said></span>
      </div>}
    </div>
  )
}

function SceneGive({ face }: { face: { x: number; y: number; h: number } }) {
  const t = useTime(); const s = M.cardSlide(t, 31.64, 900); const out = M.ease.outCubic(M.cl((t - 32.24) / 0.35) ** 1.4) * -1500
  return (
    <Panel a={31.45} b={33.45} bg={`linear-gradient(180deg, ${C.tan}, #C9A47E)`}>
      <Abs y={280}><span style={serif(130, C.ink)}><Said at={31.50}>he can</Said> <Said at={31.64}><span style={{ color: C.cream }}>give</span></Said></span></Abs>
      <Abs y={430}><span style={serif(110, C.ink)}><Said at={31.84}>&amp;</Said> <Said at={32.24}><span style={{ color: C.cream }}>take away</span></Said></span></Abs>
      {t >= 31.64 && <div style={{ position: 'absolute', left: 540 - 210, top: 640, transform: `translateX(${s.x + out}px) rotate(${(s.x + out) / 60}deg)`, filter: Math.abs(out) > 20 || s.blurX > 1 ? `blur(${Math.min(12, (Math.abs(out) / 60) + s.blurX / 3)}px)` : undefined }}>
        <Tile size={420} bg={C.cream}><Gift size={260} color={C.ink} strokeWidth={1.6} /></Tile></div>}
      <FaceBubble {...FR} face={face} x={52} y={1140} size={290} t0={31.7} ring={C.cream} />
    </Panel>
  )
}

function SceneSteward() {
  const t = useTime(); const broken = t >= 50.6
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: 1080, height: 840, background: C.cream, transform: `translateY(${-(1 - M.spring(t - 49.1, 20, 0.85)) * 840 - M.ease.inOutCubic(M.cl((t - 52.45) / 0.25)) * 840}px)`, overflow: 'hidden' }}>
      {t >= 49.16 && <div style={{ position: 'absolute', left: 90, top: 250 }}><CardSlide t0={49.16} style={{ padding: '26px 34px', display: 'flex', alignItems: 'center', gap: 24, background: '#fff', border: `1px solid ${C.line}` }}>
        <div style={{ width: 84, height: 84, borderRadius: 42, background: C.tan, display: 'grid', placeItems: 'center' }}><Check size={52} strokeWidth={3.2} color={C.ink} /></div>
        <span style={sans(48, F.xb, C.ink)}>STEWARD THEM WELL</span></CardSlide></div>}
      {t >= 50.0 && <div style={{ position: 'absolute', left: 150, top: 430 }}><CardSlide t0={50.0} style={{ padding: '26px 34px', display: 'flex', alignItems: 'center', gap: 24, background: C.ink, border: 'none' }}>
        <div style={{ width: 84, height: 84, borderRadius: 42, background: broken ? C.yellow : '#3A302A', display: 'grid', placeItems: 'center', transform: `rotate(${broken ? M.springOffset(t - 50.6, 18, 0, 20, 0.4) : 0}deg)` }}>{broken ? <Unlink size={50} strokeWidth={2.6} color={C.ink} /> : <Link size={50} strokeWidth={2.6} color={C.cream} />}</div>
        <span style={sans(48, F.xb, C.cream)}>DON'T GET ATTACHED</span></CardSlide></div>}
      <Abs y={640}><span style={serif(96, C.ink)}><Said at={51.54}>will</Said> <Said at={52.14}>you</Said> <Said at={52.28}>be</Said> <Said at={52.42}><span style={{ color: C.gold }}>okay?</span></Said></span></Abs>
    </div>
  )
}

const THINGS = [House, Car, Briefcase, Banknote, Smartphone, Gem]
function SceneStripped({ face }: { face: { x: number; y: number; h: number } }) {
  const t = useTime(); const sh = shakeAt(SHAKES, t)
  return (
    <Panel a={52.7} b={56.7} bg={C.black}>
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${sh.x}px, ${sh.y}px)` }}>
        <Abs y={252}><span style={sans(62, F.bold, C.cream)}><Said at={52.74}>if</Said> <Said at={53.28}>God</Said> <Said at={53.54}>stripped</Said> <Said at={53.80}>you</Said> <Said at={53.98}>of</Said></span></Abs>
        {THINGS.map((I, i) => {
          const at = 53.28 + i * 0.06, go = 53.62 + i * 0.12; if (t < at) return null
          const s = M.stamp(t, at); const k = M.ease.outCubic(M.cl((t - go) / 0.35) ** 1.3); const dir = i % 2 ? 1 : -1
          const x = 135 + (i % 3) * 290, y = 420 + Math.floor(i / 3) * 290
          return <div key={i} style={{ position: 'absolute', left: x, top: y, opacity: 1 - k, transform: `translate(${dir * k * 900}px, ${-k * 300}px) rotate(${dir * k * 40}deg) scale(${s.s})`, filter: k > 0.02 ? `blur(${k * 14}px)` : undefined }}>
            <Tile size={230} bg="#211C19" style={{ border: `3px solid ${C.tan}` }}><I size={120} color={C.cream} strokeWidth={1.6} /></Tile></div>
        })}
        <Abs y={560}><span style={serif(150, C.yellow)}><Said at={54.26}>everything</Said></span></Abs>
        <Abs y={790}><span style={sans(56, F.bold, C.cream)}><Said at={54.76}>you</Said> <Said at={55.24}>have.</Said></span></Abs>
        <Abs y={920}><span style={sans(80, F.xb, C.white)}><Said at={55.76}>would</Said> <Said at={56.00}>you</Said> <Said at={56.18}>be</Said> <Said at={56.32}><span style={serif(96, C.yellow)}>okay?</span></Said></span></Abs>
        <FaceBubble {...FR} face={face} x={52} y={1140} size={290} t0={52.9} ring={C.yellow} />
      </div>
    </Panel>
  )
}

function SceneEnd() {
  return (
    <Panel a={59.8} b={62.4} bg={`linear-gradient(180deg, ${C.cream}, ${C.tan})`} from="top">
      <Abs y={560}><span style={serif(118, C.ink)}><Said at={59.95}>worship</Said> <Said at={60.05}>the gifter,</Said></span></Abs>
      <Abs y={820}><span style={sans(62, F.light, C.ink)}><Said at={60.25}>not the gift.</Said></span></Abs>
      <Abs y={990}><Stamp t0={60.55}><Pill bg={C.ink} color={C.cream} style={{ fontSize: 50 }}>follow for more</Pill></Stamp></Abs>
      <Abs y={1120}><span style={sans(48, F.bold, C.ink)}><Said at={60.8}>@mckinlee.suitors</Said></span></Abs>
    </Panel>
  )
}

// ---- overlays on her footage -------------------------------------------------------------------------------------
function Overlays() {
  const t = useTime()
  return <>
    <Headline t0={0} pre="a reminder for the ambitious ones" main="worship the gifter" post="not the gift" postAt={1.14} strikeAt={1.46} out={1.75} />
    <Win a={2.36} b={3.95}><Abs y={300}><Stamp t0={2.36}><Pill>your identity</Pill></Stamp></Abs><Abs y={410}><Stamp t0={2.94}><Pill bg={C.ink} color={C.yellow}>≠ what you do</Pill></Stamp></Abs></Win>
    <Win a={15.40} b={16.9}><Abs y={290}><CardSlide t0={15.40} style={{ display: 'inline-flex', alignItems: 'center', gap: 16, padding: '20px 34px', background: C.tan, border: 'none', borderRadius: 999 }}><Cross size={44} color={C.ink} strokeWidth={2.4} /><span style={sans(48, F.xb, C.ink, { letterSpacing: '.04em' })}>CHRISTIAN BUSINESS OWNER</span></CardSlide></Abs></Win>
    <Win a={18.80} b={19.85} out={0.12}>{(() => { const s = M.stamp(t, 18.8); return <div style={{ position: 'absolute', left: 290, top: 250, width: 500, padding: '30px 34px', background: C.yellow, transform: `rotate(${-4 + s.rot / 3}deg) scale(${s.s})`, opacity: s.op, boxShadow: '0 22px 40px rgba(0,0,0,.35)' }}>
      <div style={sans(28, F.xb, C.ink, { letterSpacing: '.16em', marginBottom: 10 })}>TOP OF MY MIND</div><div style={serif(56, C.ink, { textTransform: 'none' })}>Worship the gifter, not the gift.</div></div> })()}</Win>
    <Win a={23.8} b={25.35}><Abs y={262}><span style={sans(46, F.light, C.white, { textShadow: SH })}><Said at={23.80}>naturally</Said></span></Abs><Abs y={322}><Stamp t0={24.44}><span style={serif(140, C.yellow, { textShadow: SH })}>ambitious</span></Stamp></Abs></Win>
    <Win a={35.18} b={36.7}><Rays t0={35.18} x={540} y={380} r={300} color={C.yellow} /><Abs y={300}><Stamp t0={35.18}><span style={serif(150, C.yellow, { textShadow: SH })}>idolize</span></Stamp></Abs></Win>
    <Win a={38.2} b={40.6} out={0.1}>{[Trophy, Medal, Star, Crown].map((I, i) => { const at = 38.26 + i * 0.12, go = 39.82 + i * 0.06; if (t < at) return null; const s = M.stamp(t, at); const k = M.ease.outCubic(M.cl((t - go) / 0.4) ** 1.5)
      return <div key={i} style={{ position: 'absolute', left: 95 + i * 235, top: 280 + (i % 2) * 70 - k * 700, transform: `scale(${s.s}) rotate(${s.rot}deg)`, opacity: s.op * (1 - k), filter: k > 0.02 ? `blur(${k * 10}px)` : undefined }}><Tile size={170} bg={C.yellow}><I size={100} color={C.ink} strokeWidth={1.8} /></Tile></div> })}</Win>
    <Crack t0={40.98} x={880} y={300} out={41.6} />
    <Win a={44.14} b={45.9} out={0.12}>{[[44.14, 76, 250], [44.98, 92, 335], [45.48, 108, 430]].map(([at, sz, y], i) => t >= at && <Abs key={i} y={y}><Stamp t0={at}><span style={serif(sz, C.yellow, { textShadow: SH })}>constantly</span></Stamp></Abs>)}</Win>
    <Headline t0={45.88} pre="constantly telling myself" main="worship the gifter" post="not the gift" postAt={48.42} strikeAt={48.7} out={48.95} />
    <Win a={57.3} b={58.4}><Rays t0={57.44} x={540} y={400} r={260} color={C.yellow} /><Abs y={330}><Stamp t0={57.44}><Cross size={140} color={C.yellow} strokeWidth={2.2} style={{ filter: 'drop-shadow(0 4px 10px rgba(0,0,0,.5))' }} /></Stamp></Abs></Win>
    <Win a={58.48} b={59.85} out={0.1}><Abs y={300}><Stamp t0={58.48}><span style={serif(220, C.yellow, { textShadow: SH })}>yes.</span></Stamp></Abs></Win>
    {/* warm light at the answer */}
    {t > 56.7 && t < 59.8 && <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 80% 10%, rgba(255,214,150,.35), transparent 55%)', opacity: M.cl((t - 57.3) / 0.8), mixBlendMode: 'screen' }} />}
  </>
}

// ---- the edit ----------------------------------------------------------------------------------------------------
export default function GifterEdit() {
  const t = useTime(); const ft = Math.min(t, 59.85)
  const face = faceAt(FACE, ft); const k = splitK(t); const seg = SEGS.find(s => t >= s.a && t < s.b) ?? SEGS[SEGS.length - 1]
  const scale = camAt(t) * (1 - 0.06 * k); const sh = shakeAt(SHAKES, t)
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#000', overflow: 'hidden' }}>
      <style>{FONTS}</style>
      <Footage {...FR} frameT={ft} scale={scale} face={face} shake={seg.mode === 'full' ? { x: 0, y: 0 } : sh} split={k} />
      {seg.mode !== 'full' && <Overlays />}
      {t >= 10.5 && t < 15.25 && <SceneFoundation />}
      {t >= 25.3 && t < 31.5 && <SceneTime />}
      {t >= 49.0 && t < 52.75 && <SceneSteward />}
      <BrandCaptions words={WORDS} y={k > 0.5 ? 862 : 1236} emph={EMPH} style={CAP} hide={HIDE_CAPS} />
      <SceneIdol face={face} /><SceneWords /><SceneGive face={face} /><SceneStripped face={face} /><SceneEnd />
    </div>
  )
}
