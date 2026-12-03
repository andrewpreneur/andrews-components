// NEON AD: the "AI Creator Course" ad look (spec: docs/neon-ad.md, stills: ./reference). Dense, product-UI-first: black canvas,
// ONE violet→magenta→orange gradient for the key word, rims, lines and charts; everything else white or grey. Every graphic is a
// working miniature of what he says. Full-screen scenes drift (slow scale) so nothing is ever static.
// Contract: each scene gets {a, b, ...props}. Full scenes lay out inside AreaCtx ({top, h}); `split` shrinks the area to the
// top half and puts the speaker below an arc of light.
import { createContext, useContext, useLayoutEffect, useMemo, useRef, type CSSProperties, type ReactNode } from 'react'
import { useTime } from '../../time'
import * as M from '../../motion'
import { FootageCtx, Icon } from '../../scenes'
import { SpeakerFrame, usePlacer } from '../engine'

// ---- look ------------------------------------------------------------------------------------------------------------
const GRAD = 'linear-gradient(90deg,#7B5CFF 0%,#E255C8 55%,#FF8A4C 100%)'
const G = { v: '#7B5CFF', m: '#E255C8', o: '#FF8A4C', grey: '#9A9AA6', card: 'rgba(18,18,24,0.85)', rim: 'rgba(255,255,255,0.08)' }
const F = 'NeonInter'
const ez = M.ease.bezier(0.16, 1, 0.3, 1)
const type = (size: number, weight = 600, color = '#fff', extra: CSSProperties = {}): CSSProperties => ({ fontFamily: F, fontSize: size, fontWeight: weight, color, letterSpacing: '-0.03em', lineHeight: 1.08, ...extra })
type Base = { a: number; b: number }
type HL = { kicker?: string; line?: string; word?: string }

const AreaCtx = createContext({ top: 0, h: 1920, split: false })
const useArea = () => useContext(AreaCtx)
const frameImg = (base: string, count: number, i: number) => `${base}/${String(Math.max(1, Math.min(count, i))).padStart(4, '0')}.jpg`

/** Gradient text (the key word). */
export const Grad = ({ children, style }: { children: ReactNode; style?: CSSProperties }) =>
  <span style={{ background: GRAD, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', paddingBottom: '0.1em', ...style }}>{children}</span>
/** Card enter: perspective tilt settling to flat + rise + blur, 0.35 s ease-out. */
function Enter({ at, children, style, dy = 40, tilt = 16 }: { at: number; children: ReactNode; style?: CSSProperties; dy?: number; tilt?: number }) {
  const t = useTime(); if (t < at) return null; const p = ez((t - at) / 0.35)
  return <div style={{ position: 'absolute', opacity: M.cl(p * 1.4), transform: `perspective(1200px) translateY(${(1 - p) * dy}px) rotateX(${(1 - p) * tilt}deg)`, filter: p < 0.97 ? `blur(${(1 - p) * 8}px)` : undefined, ...style }}>{children}</div>
}
function Card({ w, h, active, label, icon, children, style }: { w: number; h: number; active?: boolean; label?: string; icon?: string; children?: ReactNode; style?: CSSProperties }) {
  return (
    <div style={{ position: 'relative', width: w, height: h, borderRadius: 22, background: active ? `linear-gradient(#121218,#121218) padding-box, ${GRAD} border-box` : G.card, border: active ? '2px solid transparent' : `1.5px solid ${G.rim}`, boxShadow: active ? '0 0 46px rgba(123,92,255,.35), 0 0 90px rgba(226,85,200,.15)' : '0 18px 50px rgba(0,0,0,.5)', overflow: 'hidden', ...style }}>
      {label && <div style={{ position: 'absolute', left: 22, top: 18, display: 'flex', alignItems: 'center', gap: 10, ...type(30, 500) }}>{icon && <Icon name={icon} size={26} color="#fff" stroke={1.6} />}{label}</div>}
      {children}
    </div>
  )
}
/** Black canvas with a faint violet haze and a slow drift (1.5 %/s); exits with a quick fade. */
function Canvas({ a, b, children, haze = 0.42, stars }: Base & { children: ReactNode; haze?: number; stars?: boolean }) {
  const t = useTime(); const A = useArea(); const o = 1 - M.cl((t - (b - 0.12)) / 0.12); const s = 1 + 0.015 * (t - a)
  const bg = A.split ? undefined : '#000'
  return (
    <div style={{ position: 'absolute', left: 0, top: A.top, width: 1080, height: A.h, background: bg, opacity: o, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(ellipse 60% 40% at 50% ${A.split ? 55 : 48}%, rgba(123,92,255,${0.16 * haze / 0.42}), transparent 70%)` }} />
      {stars && <Stars t={t - a} />}
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${s})`, transformOrigin: '50% 45%' }}>{children}</div>
    </div>
  )
}
function Stars({ t }: { t: number }) {
  const pts = useMemo(() => { let r = 11; const R = () => ((r = (r * 9301 + 49297) % 233280) / 233280); return [...Array(90)].map(() => [R() * 1080, R() * 1920, 0.6 + R() * 2, R()]) }, [])
  return <>{pts.map(([x, y, s, k], i) => <div key={i} style={{ position: 'absolute', left: (x + t * 12 * (0.3 + k)) % 1080, top: y, width: s, height: s, borderRadius: 9, background: '#fff', opacity: 0.25 + 0.5 * k }} />)}</>
}
/** Headline: small grey kicker, white line, gradient payoff word with a gradient full stop. Centred at ~12 % of the area. */
function Headline({ at, h, align = 'center', size = 80, top }: { at: number; h: HL; align?: 'center' | 'left'; size?: number; top?: number }) {
  const A = useArea(); const y = top ?? A.h * (A.split ? 0.08 : 0.1)
  const word = h.word ? h.word.replace(/\.$/, '') : ''
  return (
    <Enter at={at} dy={24} tilt={0} style={{ left: align === 'left' ? 70 : 40, right: 40, top: y, textAlign: align }}>
      {h.kicker && <div style={type(size * 0.5, 500, G.grey, { marginBottom: 8 })}>{h.kicker}</div>}
      {h.line && <div style={type(size)}>{h.line}</div>}
      {word && <div style={type(size)}><Grad>{word}.</Grad></div>}
    </Enter>
  )
}
const counter = (t: number, at: number, from: number, to: number, dur = 1.4) => M.lerp(from, to, ez((t - at) / dur))
const fmt = (n: number, d = 0) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })

// ---- scenes ----------------------------------------------------------------------------------------------------------
/** PROMPT BAR: gradient-rim prompt typing (blinking cursor, send button), then a vertical filmstrip of the video with tool chips
 *  that tick ✓ as frames pass. */
function PromptBar({ a, b, text = 'Edit my new ad.', chips = ['Transcribe', 'Cut', 'Grade', 'Graphics', 'Sound'] }: Base & { text?: string; chips?: string[] }) {
  const t = useTime(); const A = useArea(); const Fo = useContext(FootageCtx)
  const cps = Math.max(20, text.length / Math.max(0.4, (b - a) * 0.35)); const typed = M.typing(t, a + 0.25, text, cps); const done = a + 0.25 + text.length / cps; const send = done + 0.25
  const cur = Math.floor((t - a) * 2) % 2 === 0 || t < done
  const by = A.h * 0.07, CH = [['Transcribe', 'audio-waveform', 120, 290], ['Cut', 'scissors', 800, 360], ['Grade', 'sun', 110, 560], ['Graphics', 'sparkles', 790, 640], ['Sound', 'volume-2', 120, 840]] as const
  const ICON: Record<string, string> = Object.fromEntries(CH.map(c => [c[0], c[1]]))
  return (
    <Canvas a={a} b={b}>
      {t >= send && Fo && <div style={{ position: 'absolute', left: 540 - 130, top: by + 90, width: 260, height: A.h, perspective: 900 }}>
        <div style={{ transform: 'rotateX(28deg)', transformOrigin: '50% 0' }}>
          {[...Array(14)].map((_, i) => { const y = i * 150 - ((t - send) * 160) % 150; const p = ez((t - send - i * 0.05) / 0.4)
            return <div key={i} style={{ position: 'absolute', left: 30, top: y + 60, width: 200, height: 118, borderRadius: 10, overflow: 'hidden', opacity: p * (1 - i * 0.05), border: `1px solid ${G.rim}` }}><img src={frameImg(Fo.base, Fo.count, 40 + i * 53)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /></div> })}
        </div>
      </div>}
      <div style={{ position: 'absolute', left: 90, top: by, width: 900, height: 112, borderRadius: 60, background: `linear-gradient(#0D0D12,#0D0D12) padding-box, ${GRAD} border-box`, border: '3px solid transparent', boxShadow: '0 0 60px rgba(123,92,255,.4), 0 0 120px rgba(226,85,200,.18)', display: 'flex', alignItems: 'center', padding: '0 26px', gap: 22 }}>
        <div style={{ width: 52, height: 52, borderRadius: 99, background: `conic-gradient(from ${(t - a) * 90}deg, ${G.v}, ${G.m}, ${G.o}, ${G.v})` }} />
        <div style={{ flex: 1, ...type(46, 500) }}>{typed.shown}<span style={{ opacity: cur ? 1 : 0, fontWeight: 300 }}>|</span></div>
        <div style={{ width: 62, height: 62, borderRadius: 99, background: '#fff', display: 'grid', placeItems: 'center', transform: `scale(${M.press(t, send)})` }}><Icon name="arrow-up" size={34} color="#000" stroke={2.6} /></div>
      </div>
      {chips.slice(0, 5).map((c, i) => { const pos = CH[i]; const at = send + 0.15 + i * 0.12; const ok = at + 0.4
        return <Enter key={i} at={at} style={{ left: pos[2], top: by + pos[3] }}><Card w={170} h={150} active={t >= ok}>
          <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', paddingTop: 10 }}><div style={{ textAlign: 'center' }}><Icon name={ICON[c] ?? pos[1]} size={44} color="#C9B8FF" stroke={1.6} /><div style={type(28, 500, '#fff', { marginTop: 10 })}>{c}</div></div></div>
          {t >= ok && <div style={{ position: 'absolute', right: 10, top: 10, width: 34, height: 34, borderRadius: 99, background: GRAD, display: 'grid', placeItems: 'center', transform: `scale(${0.6 + 0.4 * ez((t - ok) / 0.2)})` }}><Icon name="check" size={20} color="#fff" stroke={3} /></div>}
        </Card></Enter> })}
    </Canvas>
  )
}

/** CUT STRIP: tilted 3D filmstrip + waveform; red chunks (mistakes, silences) get cut out; a clock counts the runtime down. */
function CutStrip({ a, b, title = { line: 'Remove the', word: 'silences' }, clockFrom = 286, clockTo = 153 }: Base & { title?: HL; clockFrom?: number; clockTo?: number }) {
  const t = useTime(); const Fo = useContext(FootageCtx); const k = ez((t - a - 0.5) / Math.max(0.8, b - a - 1))
  const secs = Math.round(M.lerp(clockFrom, clockTo, k)); const clock = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`
  const segs = [...Array(16)].map((_, i) => ({ bad: i % 4 === 2 || i === 9, i }))
  return (
    <Canvas a={a} b={b}>
      <Headline at={a} h={title} align="left" size={74} top={120} />
      <Enter at={a} dy={10} tilt={0} style={{ right: 70, top: 128 }}><div style={type(74, 600, '#fff', { fontVariantNumeric: 'tabular-nums' })}>{clock}</div></Enter>
      <div style={{ position: 'absolute', left: -160, top: 820, width: 1500, perspective: 1100 }}>
        <div style={{ transform: 'rotateX(52deg) rotateZ(-24deg)', transformOrigin: '50% 50%', display: 'flex', gap: 6 }}>
          {segs.map(s => { const cutAt = a + 0.6 + s.i * 0.08; const gone = s.bad ? M.cl((t - cutAt) / 0.35) : 0; const w = 90 * (1 - gone)
            return <div key={s.i} style={{ width: w, flex: 'none', overflow: 'hidden', opacity: 1 - gone * 0.6 }}>
              <div style={{ width: 90, height: 160, borderRadius: 6, overflow: 'hidden', outline: s.bad ? '3px solid #FF4D5E' : undefined, background: s.bad ? 'rgba(255,77,94,.25)' : undefined }}>{Fo && <img src={frameImg(Fo.base, Fo.count, 30 + s.i * 50)} style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: s.bad ? 0.5 : 1 }} />}</div>
              <div style={{ height: 120, display: 'flex', alignItems: 'flex-end', gap: 3, marginTop: 10 }}>{[...Array(10)].map((_, j) => <div key={j} style={{ width: 6, height: s.bad ? 6 : 20 + 90 * Math.abs(Math.sin(s.i * 3.1 + j * 1.7)), background: s.bad ? '#FF4D5E' : 'rgba(190,205,255,.85)', borderRadius: 2 }} />)}</div>
            </div> })}
        </div>
      </div>
    </Canvas>
  )
}

/** TIMELINE LANES: stacked lanes Graphics / Footage / Voice / Music & SFX in perspective, filling in left to right. */
function TimelineLanes({ a, b, title = { line: 'Every', word: 'graphic' }, lanes = ['Graphics', 'Footage', 'Voice', 'Music & SFX'], clock }: Base & { title?: HL; lanes?: string[]; clock?: string }) {
  const t = useTime(); const Fo = useContext(FootageCtx)
  return (
    <Canvas a={a} b={b}>
      <Headline at={a} h={title} align="left" size={74} top={120} />
      {clock && <div style={{ position: 'absolute', right: 70, top: 128, ...type(74) }}>{clock}</div>}
      <div style={{ position: 'absolute', left: 90, top: 520, width: 920, perspective: 1200 }}>
        <div style={{ transform: 'rotateX(24deg) rotateY(-14deg) rotateZ(-4deg)', transformOrigin: '0 50%' }}>
          {lanes.slice(0, 5).map((L, i) => { const at = a + 0.25 + i * 0.25; const fill = ez((t - at) / 1.6)
            return <Enter key={i} at={at} style={{ position: 'relative', marginBottom: 46 }}>
              <div style={type(34, 500, '#fff', { marginBottom: 12 })}>{L}</div>
              <div style={{ width: 900 * fill, height: 70, overflow: 'hidden', display: 'flex', gap: 6, alignItems: 'center' }}>
                {i === 0 && [...Array(9)].map((_, j) => <div key={j} style={{ width: 82, height: 54, flex: 'none', borderRadius: 6, background: j % 3 ? '#fff' : '#E8E8F0' }} />)}
                {i === 1 && Fo && [...Array(9)].map((_, j) => <img key={j} src={frameImg(Fo.base, Fo.count, 20 + j * 90)} style={{ width: 96, height: 64, flex: 'none', objectFit: 'cover', borderRadius: 6 }} />)}
                {i === 2 && [...Array(70)].map((_, j) => <div key={j} style={{ width: 7, flex: 'none', height: 10 + 50 * Math.abs(Math.sin(j * 0.9) * Math.cos(j * 0.31)), background: 'rgba(190,205,255,.85)', borderRadius: 2 }} />)}
                {i >= 3 && <div style={{ width: 900, height: 16, borderRadius: 9, background: GRAD, boxShadow: '0 0 20px rgba(226,85,200,.5)' }} />}
              </div>
            </Enter> })}
        </div>
      </div>
    </Canvas>
  )
}

/** RING COUNTER: a number counting up inside a gradient arc ("under 30 minutes"). */
function RingCounter({ a, b, to = 30, from = 0, unit = 'MIN', headline }: Base & { to?: number; from?: number; unit?: string; headline?: HL }) {
  const t = useTime(); const A = useArea(); const v = counter(t, a + 0.3, from, to, Math.min(1.8, b - a - 0.6)); const r = 170, C2 = 2 * Math.PI * r
  return (
    <Canvas a={a} b={b}>
      {headline && <Headline at={a} h={headline} />}
      <Enter at={a} style={{ left: 540 - 220, top: A.h * 0.5 - 220 }}>
        <svg width={440} height={440}><defs><linearGradient id="rg" x1="0" x2="1"><stop offset="0" stopColor={G.v} /><stop offset=".55" stopColor={G.m} /><stop offset="1" stopColor={G.o} /></linearGradient></defs>
          <circle cx={220} cy={220} r={r} fill="rgba(18,18,24,.8)" stroke="rgba(255,255,255,.12)" strokeWidth={10} />
          <circle cx={220} cy={220} r={r} fill="none" stroke="url(#rg)" strokeWidth={12} strokeLinecap="round" strokeDasharray={C2} strokeDashoffset={C2 * (1 - (v - from) / Math.max(1e-6, to - from))} transform="rotate(-90 220 220)" style={{ filter: 'drop-shadow(0 0 12px rgba(226,85,200,.7))' }} /></svg>
        <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}><div style={{ textAlign: 'center' }}><div style={type(130, 600, '#fff', { fontVariantNumeric: 'tabular-nums' })}>{Math.round(v)}</div><div style={type(34, 500, G.grey, { letterSpacing: '0.05em' })}>{unit}</div></div></div>
      </Enter>
    </Canvas>
  )
}

/** PARTICLE NUMBER: dust assembling into a big gradient number ("600K+"), grey label below. */
function ParticleNumber({ a, b, text = '600K+', label = 'Subscribers' }: Base & { text?: string; label?: string }) {
  const t = useTime(); const A = useArea(); const ref = useRef<HTMLCanvasElement>(null)
  const pts = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 1000; c.height = 320; const x = c.getContext('2d')!; const size = Math.min(280, 1700 / Math.max(3, text.length))
    x.font = `700 ${size}px ${F}, Inter, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(text, 500, 165)
    const d = x.getImageData(0, 0, 1000, 320).data; const out: number[][] = []; let r = 7; const R = () => ((r = (r * 9301 + 49297) % 233280) / 233280)
    for (let yy = 0; yy < 320; yy += 4) for (let xx = 0; xx < 1000; xx += 4) if (d[(yy * 1000 + xx) * 4 + 3] > 128) out.push([xx, yy, R() * 1000, R() * 320 - 600 * (R() - 0.5), R()])
    return out
  }, [text])
  useLayoutEffect(() => {
    const c = ref.current; if (!c) return; const x = c.getContext('2d')!; x.clearRect(0, 0, 1000, 320)
    const g = x.createLinearGradient(0, 0, 1000, 0); g.addColorStop(0, G.v); g.addColorStop(0.55, G.m); g.addColorStop(1, G.o); x.fillStyle = g
    for (const [tx, ty, sx, sy, k] of pts) { const p = ez((t - a - 0.1 - k * 0.5) / 1.1); const jx = (1 - p) * 0 + Math.sin(t * 2 + k * 9) * (1 - p) * 20
      x.globalAlpha = 0.35 + 0.65 * p; x.fillRect(M.lerp(sx, tx, p) + jx, M.lerp(sy, ty, p), 4, 4) }
  })
  return (
    <Canvas a={a} b={b}>
      <div style={{ position: 'absolute', left: 40, top: A.h * 0.42 - 160, width: 1000, height: 320, filter: 'drop-shadow(0 0 18px rgba(123,92,255,.45))' }}><canvas ref={ref} width={1000} height={320} /></div>
      <Enter at={a + 0.9} dy={16} tilt={0} style={{ left: 0, right: 0, top: A.h * 0.42 + 170, textAlign: 'center' }}><div style={type(52, 500, '#D8D8E0')}>{label}</div></Enter>
    </Canvas>
  )
}

/** PRICE STRIKE: the old price is struck through, then the new price scrambles in, gradient. */
function PriceStrike({ a, b, from = '$100', to = '$10', label, headline }: Base & { from?: string; to?: string; label?: string; headline?: HL }) {
  const t = useTime(); const A = useArea(); const st = a + 0.45, sw = st + 0.45, k = ez((t - st) / 0.3), up = ez((t - sw) / 0.4)
  const settle = sw + 0.55; const scr = t < settle ? to.replace(/\d/g, (_, i) => String((Math.floor(t * 30) * 7 + i * 3) % 10)) : to
  const cy = A.h * 0.45
  return (
    <Canvas a={a} b={b}>
      {headline && <Headline at={a} h={headline} />}
      <div style={{ position: 'absolute', left: 0, right: 0, top: cy - 120 - up * 150, textAlign: 'center', opacity: 1 - up * 0.55, transform: `scale(${1 - up * 0.45})` }}>
        <span style={{ position: 'relative', ...type(210, 600, '#fff') }}>{from}<span style={{ position: 'absolute', left: -14, right: -14, top: '52%', height: 14, borderRadius: 9, background: GRAD, transformOrigin: '0 50%', transform: `scaleX(${k}) rotate(-6deg)`, boxShadow: '0 0 20px rgba(226,85,200,.7)' }} /></span>
      </div>
      {t >= sw && <div style={{ position: 'absolute', left: 0, right: 0, top: cy + 40, textAlign: 'center', opacity: up, filter: `blur(${(1 - up) * 8}px)` }}><span style={type(250, 700, '#fff', { fontVariantNumeric: 'tabular-nums' })}><Grad>{scr}</Grad></span></div>}
      {label && <Enter at={settle} dy={12} tilt={0} style={{ left: 0, right: 0, top: cy + 350, textAlign: 'center' }}><div style={type(48, 500, '#D8D8E0')}>{label}</div></Enter>}
    </Canvas>
  )
}

/** NODE GRAPH: Trigger ⚡ → AI agent 🧠 → output cards wired by gradient lines; a result card pops out with a ✓. */
function NodeGraph({ a, b, headline, trigger = 'Trigger', agent = 'AI agent', outputs = ['Plan', 'Script', 'Create'], result }: Base & { headline?: HL; trigger?: string; agent?: string; outputs?: string[]; result?: string }) {
  const t = useTime(); const A = useArea(); const Fo = useContext(FootageCtx)
  const y0 = A.split ? (headline ? 230 : 110) : A.h * 0.3, O = outputs.slice(0, 3); const ow = 280
  const l1 = ez((t - a - 0.6) / 0.4), l2 = ez((t - a - 1.1) / 0.5), rAt = a + 2.0 + O.length * 0.15
  const dot = (t - a) % 1.2 / 1.2
  return (
    <Canvas a={a} b={b}>
      {headline && <Headline at={a} h={headline} size={A.split ? 64 : 80} />}
      <svg width={1080} height={A.h} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}><defs><linearGradient id="ng" x1="0" x2="1"><stop offset="0" stopColor={G.v} /><stop offset=".55" stopColor={G.m} /><stop offset="1" stopColor={G.o} /></linearGradient></defs>
        <line x1={380} y1={y0 + 90} x2={380 + 320 * l1} y2={y0 + 90} stroke="url(#ng)" strokeWidth={4} style={{ filter: 'drop-shadow(0 0 6px rgba(226,85,200,.8))' }} />
        {l1 >= 1 && <circle cx={380 + 320 * dot} cy={y0 + 90} r={7} fill="#fff" />}
        {O.map((_, i) => { const x = 540 + (i - (O.length - 1) / 2) * (ow + 30); return <path key={i} d={`M 820 ${y0 + 180} C 820 ${y0 + 250}, ${x} ${y0 + 220}, ${x} ${y0 + 300}`} fill="none" stroke="url(#ng)" strokeWidth={3} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - l2} opacity={0.9} /> })}
        {result && t > rAt - 0.3 && <path d={`M 540 ${y0 + 490} L 540 ${y0 + (A.split ? 530 : 560)}`} stroke="url(#ng)" strokeWidth={3} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ez((t - rAt + 0.3) / 0.3)} />}
      </svg>
      <Enter at={a + 0.2} style={{ left: 90, top: y0 }}><Card w={290} h={180} label={trigger}><div style={{ position: 'absolute', left: 0, right: 0, top: 70, display: 'grid', placeItems: 'center' }}><Icon name="zap" size={64} color="#B78CFF" stroke={1.5} /></div></Card></Enter>
      <Enter at={a + 0.45} style={{ left: 700, top: y0 }}><Card w={290} h={180} label={agent} active={t > a + 1.0}><div style={{ position: 'absolute', left: 0, right: 0, top: 66, display: 'grid', placeItems: 'center' }}><Icon name="brain" size={74} color="#E9A6FF" stroke={1.4} /></div></Card></Enter>
      {O.map((o, i) => { const x = 540 + (i - (O.length - 1) / 2) * (ow + 30) - ow / 2; const at = a + 1.3 + i * 0.15
        return <Enter key={i} at={at} style={{ left: x, top: y0 + 300 }}><Card w={ow} h={190} label={o} active={t > rAt - 0.2 + i * 0.1 && t < rAt + 0.4 + i * 0.1}>
          {i === 0 && <div style={{ position: 'absolute', left: 22, top: 78, display: 'grid', gridTemplateColumns: 'repeat(5, 36px)', gap: 8 }}>{[...Array(10)].map((_, j) => <div key={j} style={{ width: 36, height: 30, borderRadius: 6, background: j === 3 || j === 7 ? GRAD : 'rgba(255,255,255,.12)' }} />)}</div>}
          {i === 1 && [0, 1, 2, 3].map(j => <div key={j} style={{ position: 'absolute', left: 22, top: 84 + j * 22, width: (ow - 60) * (j === 3 ? 0.5 : 0.95) * M.cl((t - at - 0.3 - j * 0.15) / 0.3), height: 9, borderRadius: 9, background: 'rgba(255,255,255,.35)' }} />)}
          {i === 2 && Fo && <img src={frameImg(Fo.base, Fo.count, 300)} style={{ position: 'absolute', left: 22, top: 76, width: ow - 44, height: 96, objectFit: 'cover', borderRadius: 8 }} />}
        </Card></Enter> })}
      {result && <Enter at={rAt} style={{ left: 540 - 190, top: y0 + (A.split ? 530 : 560) }}><Card w={380} h={120} active><div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', ...type(46, 600) }}>{result}</div>
        <div style={{ position: 'absolute', right: 12, top: 12, width: 36, height: 36, borderRadius: 99, background: GRAD, display: 'grid', placeItems: 'center' }}><Icon name="check" size={22} color="#fff" stroke={3} /></div></Card></Enter>}
    </Canvas>
  )
}

/** STAT CARD: a count rolling up over a rising gradient chart + an optional revenue card counting up. */
function StatCard({ a, b, headline, count = { from: 12400, to: 600000, label: 'Followers' }, revenue, decimals = 0 }: Base & { headline?: HL; count?: { from: number; to: number; label: string; prefix?: string }; revenue?: { from?: number; to: number; label: string; prefix?: string; decimals?: number }; decimals?: number }) {
  const t = useTime(); const A = useArea(); const y0 = A.h * (headline ? 0.33 : 0.25); const v = counter(t, a + 0.3, count.from, count.to, Math.min(2.2, b - a - 0.5)); const k = ez((t - a - 0.3) / 1.8)
  const pts = [...Array(30)].map((_, i) => { const x = i / 29; return [40 + x * 820, 330 - 260 * Math.pow(x, 1.6) * k - 22 * Math.sin(i * 1.3) * (1 - x * 0.6)] })
  const rv = revenue ? counter(t, a + 0.9, revenue.from ?? 0, revenue.to, 1.6) : 0
  return (
    <Canvas a={a} b={b}>
      {headline && <Headline at={a} h={headline} />}
      <Enter at={a} style={{ left: 90, top: y0 }}><Card w={900} h={460} active>
        <div style={{ position: 'absolute', left: 40, top: 30, ...type(34, 500, G.grey) }}>{count.label}</div>
        <div style={{ position: 'absolute', left: 40, top: 76, ...type(96, 600, '#fff', { fontVariantNumeric: 'tabular-nums' }) }}>{count.prefix ?? ''}{fmt(v, decimals)}</div>
        <svg width={900} height={460} style={{ position: 'absolute', left: 0, top: 80 }}><defs><linearGradient id="sc" x1="0" x2="1"><stop offset="0" stopColor={G.v} /><stop offset=".55" stopColor={G.m} /><stop offset="1" stopColor={G.o} /></linearGradient><linearGradient id="sf" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={G.m} stopOpacity=".35" /><stop offset="1" stopColor={G.v} stopOpacity="0" /></linearGradient></defs>
          <path d={`M ${pts.map(p => p.join(' ')).join(' L ')} L 860 380 L 40 380 Z`} fill="url(#sf)" /><polyline points={pts.map(p => p.join(',')).join(' ')} fill="none" stroke="url(#sc)" strokeWidth={6} strokeLinejoin="round" style={{ filter: 'drop-shadow(0 0 8px rgba(226,85,200,.7))' }} /></svg>
      </Card></Enter>
      {revenue && <Enter at={a + 0.8} style={{ left: 380, top: y0 + 500 }}><Card w={610} h={170}>
        <div style={{ position: 'absolute', left: 34, top: 26, ...type(30, 500, G.grey) }}>{revenue.label}</div>
        <div style={{ position: 'absolute', left: 34, top: 66, ...type(76, 600, '#fff', { fontVariantNumeric: 'tabular-nums' }) }}><Grad>{revenue.prefix ?? '$'}{fmt(rv, revenue.decimals ?? 0)}</Grad></div>
      </Card></Enter>}
    </Canvas>
  )
}

type Cm = { user: string; text: string }
/** COMMENT STACK: comments fan in one by one (older ones behind, faded); the front one types with a cursor. */
function CommentStack({ a, b, comments = [{ user: '@mike_r_edits', text: 'You can always tell it\'s AI.' }, { user: '@j.creates', text: 'AI videos all look the same.' }], typing = { user: '@you', text: 'All AI content is slop' }, headline }: Base & { comments?: Cm[]; typing?: Cm; headline?: HL }) {
  const t = useTime(); const A = useArea(); const all = [...comments.slice(-4), typing]; const n = all.length; const y0 = A.h * (headline ? 0.36 : 0.3)
  return (
    <Canvas a={a} b={b}>
      {headline && <Headline at={a} h={headline} />}
      {all.map((c, i) => { const at = a + 0.15 + i * 0.3; const depth = n - 1 - i; const front = i === n - 1
        const txt = front ? M.typing(t, at + 0.3, c.text, 22).shown : c.text; const cur = front && Math.floor(t * 2.5) % 2 === 0
        return <Enter key={i} at={at} style={{ left: 120 + depth * 18, top: y0 + i * 120, zIndex: i }}><div style={{ transform: `scale(${1 - depth * 0.05})`, transformOrigin: '50% 100%', opacity: 1 - depth * 0.18 }}>
          <Card w={840 - depth * 36} h={front ? 190 : 140} active={front}>
            <div style={{ position: 'absolute', left: 26, top: 24, width: 54, height: 54, borderRadius: 99, background: front ? GRAD : `hsl(${(i * 67) % 360} 40% 45%)` }} />
            <div style={{ position: 'absolute', left: 100, top: 20, ...type(26, 500, G.grey) }}>{c.user} · {front ? 'now' : `${i + 2}m`}</div>
            <div style={{ position: 'absolute', left: 100, top: 56, right: 24, ...type(front ? 44 : 38, 500, '#fff', { whiteSpace: 'nowrap', overflow: 'hidden' }) }}>{txt}{front && <span style={{ opacity: cur ? 1 : 0, fontWeight: 300 }}>|</span>}</div>
            {front && <div style={{ position: 'absolute', left: 100, top: 130, display: 'flex', gap: 26, ...type(24, 500, G.grey) }}><span>▲ 24 ▼</span><span>Reply</span></div>}
          </Card></div></Enter> })}
    </Canvas>
  )
}

type DCard = { title: string; icon?: string; kind?: 'thumbs' | 'bars' | 'chart' | 'list'; items?: string[] }
/** AI DASHBOARD: four cards (Content, Editing, Marketing, Sales) around a glowing "AI" hub, each working (bars fill, chart draws,
 *  sales slide in). */
function AiDashboard({ a, b, headline = { kicker: 'Behind the scenes of a real', word: 'multimillion-dollar' }, hub = 'AI', cards = [{ title: 'Content', icon: 'film', kind: 'thumbs' }, { title: 'Editing', icon: 'scissors', kind: 'bars' }, { title: 'Marketing', icon: 'megaphone', kind: 'chart' }, { title: 'Sales', icon: 'shopping-cart', kind: 'list' }] }: Base & { headline?: HL; hub?: string; cards?: DCard[] }) {
  const t = useTime(); const A = useArea(); const Fo = useContext(FootageCtx); const y0 = A.h * (A.split ? 0.3 : 0.27); const cw = 400, chh = 340
  const pos = [[80, y0], [600, y0], [80, y0 + chh + 40], [600, y0 + chh + 40]]
  const hubC = [540, y0 + chh + 20]
  return (
    <Canvas a={a} b={b}>
      {headline && <Headline at={a} h={{ ...headline, word: headline.word?.replace(/\.$/, '') }} size={A.split ? 60 : 72} />}
      {cards.slice(0, 4).map((c, i) => { const at = a + 0.2 + i * 0.15; const k = ez((t - at - 0.3) / 1.4)
        return <Enter key={i} at={at} style={{ left: pos[i][0], top: pos[i][1] }}><Card w={cw} h={chh} label={c.title} icon={c.icon} active={Math.floor((t - a) / 0.8) % 4 === i}>
          {c.kind === 'thumbs' && Fo && <div style={{ position: 'absolute', left: 20, top: 74, display: 'grid', gridTemplateColumns: 'repeat(2, 172px)', gap: 12 }}>{[0, 1, 2, 3].map(j => <img key={j} src={frameImg(Fo.base, Fo.count, 60 + j * 170)} style={{ width: 172, height: 112, objectFit: 'cover', borderRadius: 8, opacity: M.cl((t - at - 0.2 - j * 0.12) / 0.2) }} />)}</div>}
          {c.kind === 'bars' && [0, 1, 2, 3].map(j => <div key={j} style={{ position: 'absolute', left: 24, top: 90 + j * 52, display: 'flex', gap: 8 }}>{[...Array(5 - (j % 2))].map((_, q) => <div key={q} style={{ width: 58 * M.cl(k * 2 - q * 0.2 - j * 0.1), height: 28, borderRadius: 6, background: [G.v, '#5BA8FF', G.m, G.o][j] }} />)}</div>)}
          {c.kind === 'chart' && <svg width={cw} height={chh} style={{ position: 'absolute', inset: 0 }}><polyline points={[...Array(12)].map((_, j) => `${30 + j * 30},${300 - j * 16 * k - (j % 3) * 18 * k}`).join(' ')} fill="none" stroke={G.m} strokeWidth={5} strokeLinejoin="round" style={{ filter: 'drop-shadow(0 0 8px rgba(226,85,200,.8))' }} /></svg>}
          {c.kind === 'list' && (c.items ?? ['New sale', 'New sale', 'New sale', 'New sale']).slice(0, 4).map((it, j) => { const lt = at + 0.4 + j * 0.35; return t >= lt && <div key={j} style={{ position: 'absolute', left: 22, right: 22, top: 80 + j * 62, height: 50, borderRadius: 10, background: 'rgba(255,255,255,.06)', display: 'flex', alignItems: 'center', gap: 12, paddingLeft: 12, opacity: ez((t - lt) / 0.3), whiteSpace: 'nowrap', overflow: 'hidden', ...type(24, 500) }}><div style={{ width: 26, height: 26, flex: 'none', borderRadius: 99, background: GRAD }} />{it}{!c.items && <span style={{ marginLeft: 'auto', marginRight: 14, color: G.grey }}>{j ? `${j}m` : 'now'}</span>}</div> })}
        </Card></Enter> })}
      <Enter at={a + 0.6} tilt={0} style={{ left: hubC[0] - 85, top: hubC[1] - 85 }}><div style={{ width: 170, height: 170, borderRadius: 99, background: `linear-gradient(#0B0B10,#0B0B10) padding-box, conic-gradient(from ${(t - a) * 120}deg, ${G.v}, ${G.m}, ${G.o}, ${G.v}) border-box`, border: '5px solid transparent', boxShadow: '0 0 60px rgba(123,92,255,.55)', display: 'grid', placeItems: 'center', ...type(76, 700) }}><Grad>{hub}</Grad></div></Enter>
    </Canvas>
  )
}

/** GRADIENT HEADLINE: kicker + line + huge gradient word on black with a star-field drift; reflect = mirrored copy below. */
function GradientHeadline({ a, b, kicker, line, word = 'Cyber Monday', reflect, size }: Base & { kicker?: string; line?: string; word?: string; reflect?: boolean; size?: number }) {
  const t = useTime(); const A = useArea(); const longest = Math.max(...word.split(/\s+/).map(w => w.length)); const sz = size ?? Math.min(200, 960 / Math.max(4, longest * 0.56)); const p = ez((t - a) / 0.4)
  const W2 = <div style={type(sz, 700, '#fff', { letterSpacing: '-0.04em', lineHeight: 0.95 })}><Grad>{word}</Grad></div>
  return (
    <Canvas a={a} b={b} stars>
      <div style={{ position: 'absolute', left: 40, right: 40, top: A.h * 0.36, textAlign: 'center', opacity: p, transform: `translateY(${(1 - p) * 30}px)`, filter: p < 0.97 ? `blur(${(1 - p) * 10}px)` : undefined }}>
        {kicker && <div style={type(46, 500, G.grey, { marginBottom: 14 })}>{kicker}</div>}
        {line && <div style={type(sz * 0.55, 600)}>{line}</div>}
        {W2}
        {reflect && <div style={{ transform: 'scaleY(-1)', opacity: 0.35, WebkitMaskImage: 'linear-gradient(to top, #000 0%, transparent 60%)', maskImage: 'linear-gradient(to top, #000 0%, transparent 60%)', marginTop: 4 }}>{W2}</div>}
      </div>
    </Canvas>
  )
}

/** SPLIT: graphic in the top half (any other scene, `show` + `props`), the speaker below a curved arc of light. */
function Split({ a, b, show = 'node_graph', props = {} }: Base & { show?: string; props?: Record<string, unknown> }) {
  const t = useTime(); const Inner = SCENES[show]; const p = ez((t - a) / 0.35); const top = 980 - 40 * (1 - p)
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#000' }}>
      <SpeakerFrame x={0} y={top - 60} w={1080} h={1920 - top + 60} eyesY={0.36} />
      <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}><defs><linearGradient id="arc" x1="0" x2="1"><stop offset="0" stopColor={G.v} /><stop offset=".55" stopColor={G.m} /><stop offset="1" stopColor={G.o} /></linearGradient></defs>
        <path d={`M 0 0 L 1080 0 L 1080 ${top + 30} Q 540 ${top - 90} 0 ${top + 30} Z`} fill="#000" />
        <path d={`M 0 ${top + 30} Q 540 ${top - 90} 1080 ${top + 30}`} fill="none" stroke="url(#arc)" strokeWidth={5} style={{ filter: 'drop-shadow(0 0 14px rgba(226,85,200,.9))' }} /></svg>
      {Inner && <AreaCtx.Provider value={{ top: 0, h: top - 40, split: true }}><Inner a={a} b={b} {...props} /></AreaCtx.Provider>}
    </div>
  )
}

/** FRAMED SPEAKER: the speaker scales down into a glowing gradient frame on black (emphasis); captions stay on; optional pill. */
function FramedSpeaker({ a, pill, pillAt }: Base & { pill?: string; pillAt?: number }) {
  const t = useTime(); const p = ez((t - a) / 0.35); const s = M.lerp(1.12, 1, p)
  const x = 60, y = 150, w = 960, h = 1620
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#000' }}>
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 70% 50% at 50% 50%, rgba(123,92,255,.2), transparent 70%)' }} />
      <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, transform: `scale(${s})`, borderRadius: 44, padding: 5, background: `conic-gradient(from ${(t - a) * 40}deg, ${G.v}, ${G.m}, ${G.o}, ${G.m}, ${G.v})`, boxShadow: '0 0 70px rgba(123,92,255,.55), 0 0 140px rgba(226,85,200,.25)' }}>
        <div style={{ position: 'relative', width: w - 10, height: h - 10, borderRadius: 40, overflow: 'hidden' }}><SpeakerFrame x={0} y={0} w={w - 10} h={h - 10} eyesY={0.34} /></div>
      </div>
      {pill && <Enter at={pillAt ?? a + 0.4} tilt={0} dy={12} style={{ left: 0, right: 0, top: 230, display: 'flex', justifyContent: 'center' }}><div style={{ padding: '16px 34px', borderRadius: 99, background: 'rgba(10,10,14,.75)', border: `1.5px solid ${G.rim}`, ...type(40, 600) }}><Grad>{pill}</Grad></div></Enter>}
    </div>
  )
}

/** Where an overlay card goes over the speaker: the engine's placer (his pointing target, else `prefer`, else free space). */
function useSpot(w: number, h: number, prefer: { left: number; top: number }) {
  const pl = usePlacer(); if (!pl) return { left: prefer.left, top: prefer.top, scale: 1 } as { left: number; top: number; scale: number; from?: [number, number]; b?: number }
  return pl.place(w, h, prefer)
}
/** Travel in from his fingertip (anchored) or rise from below; 0.35 s ease-out with blur. */
function FromTip({ at, x, y, w, h, scale = 1, from, children }: { at: number; x: number; y: number; w: number; h: number; scale?: number; from?: [number, number]; children: ReactNode }) {
  const t = useTime(); if (t < at) return null; const p = ez((t - at) / 0.35)
  const off = from ? [(from[0] - (x + w / 2)) * 0.45 * (1 - p), (from[1] - (y + h * scale / 2)) * 0.45 * (1 - p)] : [0, (1 - p) * 30]
  return <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, opacity: M.cl(p * 1.5), transformOrigin: 'top center', transform: `translate(${off[0]}px, ${off[1]}px) scale(${(0.9 + 0.1 * p) * scale})`, filter: p < 0.97 ? `blur(${(1 - p) * 8}px)` : undefined }}>{children}</div>
}
/** POINT CARD: a small glass callout over the speaker (icon + grey label + white value, the key word in the gradient). When he
 *  points, the engine puts it where he points and it flies in from his fingertip. */
function PointCard({ a, b, icon = 'sparkles', label, value, word }: Base & { icon?: string; label?: string; value?: string; word?: string }) {
  const t = useTime(); const w = 600, h = label ? 190 : 150; const spot = useSpot(w, h, { left: 540 - w / 2, top: 300 }); if (!spot) return null
  const e = spot.b ?? b; const o = 1 - M.cl((t - (e - 0.15)) / 0.15)
  return <FromTip at={a} x={spot.left} y={spot.top} w={w} h={h} scale={spot.scale} from={spot.from}><div style={{ opacity: o }}><Card w={w} h={h} active>
    <div style={{ position: 'absolute', left: 30, top: 0, bottom: 0, display: 'flex', alignItems: 'center', gap: 26 }}>
      <div style={{ width: 92, height: 92, borderRadius: 26, background: 'rgba(123,92,255,.18)', display: 'grid', placeItems: 'center', flex: 'none' }}><Icon name={icon} size={52} color="#D9C9FF" stroke={1.7} /></div>
      <div>{label && <div style={type(32, 500, G.grey, { marginBottom: 6 })}>{label}</div>}<div style={type(58, 600, '#fff', { whiteSpace: 'nowrap' })}>{value}{word && <> <Grad>{word}</Grad></>}</div></div>
    </div></Card></div></FromTip>
}

/** CTA PILL: a pill button over the speaker ("Enroll today →", "Link in bio →") that presses once. */
function CtaPill({ a, b, text = 'Link in bio', icon = 'arrow-right', pressAt }: Base & { text?: string; icon?: string; pressAt?: number }) {
  const t = useTime(); const sh = ((t - a) * 0.7) % 1.6
  const bw = Math.min(1000, text.length * 34 + 220); const spot = useSpot(bw, 150, { left: 540 - bw / 2, top: 1480 }); if (!spot) return null
  const e = spot.b ?? b; const o = 1 - M.cl((t - (e - 0.15)) / 0.15)
  return <FromTip at={a} x={spot.left} y={spot.top} w={bw} h={150} scale={spot.scale} from={spot.from}><div style={{ display: 'flex', justifyContent: 'center' }}>
    <div style={{ opacity: o, position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'center', gap: 18, padding: '30px 56px', borderRadius: 99, background: `linear-gradient(#0D0D12,#0D0D12) padding-box, ${GRAD} border-box`, border: '3px solid transparent', boxShadow: '0 0 50px rgba(123,92,255,.5)', transform: `scale(${M.press(t, pressAt ?? a + 0.9)})`, ...type(54, 600) }}>
      {text}<Icon name={icon} size={50} color="#fff" stroke={2.4} />
      <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${-40 + sh * 100}%`, width: '30%', background: 'linear-gradient(90deg, transparent, rgba(255,255,255,.18), transparent)', transform: 'skewX(-20deg)' }} />
    </div></div></FromTip>
}

export const SCENES: Record<string, (p: any) => ReactNode> = {
  prompt_bar: PromptBar, cut_strip: CutStrip, timeline_lanes: TimelineLanes, ring_counter: RingCounter, particle_number: ParticleNumber,
  price_strike: PriceStrike, node_graph: NodeGraph, stat_card: StatCard, comment_stack: CommentStack, ai_dashboard: AiDashboard,
  gradient_headline: GradientHeadline, split: Split, framed_speaker: FramedSpeaker, cta_pill: CtaPill, point_card: PointCard,
}
