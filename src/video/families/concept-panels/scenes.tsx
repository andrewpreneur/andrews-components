// CONCEPT PANELS: the "trial reel variance" look (spec: docs/concept-panels.md, stills: ./reference). One visual system for the
// whole video: smoked amber glass panels across the torso, a cream/amber idea stage for at most two full-screen moments, a
// white hook label. Every scene diagrams the sentence and keeps animating its own state while it holds (4-10 s).
// Contract: each scene gets {a, b, ...props}; panels also take place={cx, cy} + boost (set by idea_stage) to sit centred.
import { useContext, type CSSProperties, type ReactNode } from 'react'
import { useTime } from '../../time'
import * as M from '../../motion'
import { FootageCtx, Icon } from '../../scenes'
import { usePlacer } from '../engine'

// ---- look ------------------------------------------------------------------------------------------------------------
const H = 1920
const C = { glass: 'rgba(28,22,14,0.72)', rim: 'rgba(255,220,160,0.14)', text: '#F4EFE6', muted: 'rgba(244,239,230,0.55)', amber: '#E9B45A', gold: '#C9A068',
  glow1: '#F5A524', glow2: '#C9731A', cream: '#FBF6EE', ink: '#1E1A14', line: '#E6DCCD' }
const F = 'CPInter'
const type = (size: number, weight = 400, color: string = C.text, extra: CSSProperties = {}): CSSProperties => ({ fontFamily: F, fontSize: size, fontWeight: weight, color, letterSpacing: '-0.03em', lineHeight: 1.1, fontVariationSettings: '"opsz" 32', ...extra })
type Place = { cx: number; cy: number }
type Base = { a: number; b: number; place?: Place; boost?: number }

/** Where a panel of w×h goes: across the torso under the chin (never over the face), scaled down if the band is short.
 *  Inside the idea stage: centred on `place`, scaled by `boost`. */
function usePanel(w: number, h: number, place?: Place, boost = 1): { left: number; top: number; scale: number; from?: [number, number]; b?: number } | null {
  const F2 = useContext(FootageCtx); const pl = usePlacer(); const s = pl?.face ?? F2?.screen
  if (place) return { left: place.cx - w / 2, top: place.cy - (h * boost) / 2, scale: boost }
  const chin = pl?.below ?? (s && s.h > 0 ? s.y + 0.62 * s.h : 0.4 * H)
  let top = Math.max(chin + (pl?.below != null ? 24 : 60), 0.5 * H); let scale = Math.min(1, (0.86 * H - top) / h)
  // a big face leaves a short band: keep panels readable (≥ 0.78) by tucking them up to the chin line, then past 0.88
  if (scale < 0.78) { scale = 0.78; top = Math.max(chin + 12, Math.min(top, 0.9 * H - h * scale)) }
  const def = { left: 540 - w / 2, top, scale }
  // with regions (plan.regions): the engine's placer puts it where he points, else here, else the free space; null = hide
  if (!pl) return def
  const spot = pl.place(w, h * scale, { left: def.left, top: def.top }); if (!spot) return null
  return { left: spot.left, top: spot.top, scale: spot.scale * scale, from: spot.from, b: spot.b }
}
/** Enter in ~5 frames (fade + 16 px rise + 0.96→1), quick fade out. glass = this box IS the glass panel (opacity is applied to
 *  the glass element itself so its backdrop blur keeps seeing the footage). */
function Pop({ a, b, x, y, w, h, scale = 1, glass, light, dy = 16, from, children, style }: { a: number; b: number; x: number; y: number; w?: number; h?: number; scale?: number; glass?: boolean; light?: boolean; dy?: number; from?: [number, number]; children: ReactNode; style?: CSSProperties }) {
  const t = useTime(); if (t < a) return null
  const p = M.ease.outCubic((t - a) / (5 / 30)); const o = 1 - M.cl((t - (b - 0.2)) / 0.2)
  const box: CSSProperties = glass
    ? { background: C.glass, backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)', border: `1px solid ${C.rim}`, borderRadius: 22, boxShadow: '0 24px 60px rgba(0,0,0,.35)' }
    : light ? { background: '#FCFAF7', borderRadius: 34, boxShadow: '0 30px 70px rgba(150,95,20,.18), 0 2px 0 rgba(255,255,255,.9) inset' } : {}
  // anchored to a point: enter from his fingertip (a short travel along the pointing direction) instead of the plain rise
  const off = from && w != null && h != null ? [(from[0] - (x + w / 2)) * 0.3 * (1 - p), (from[1] - (y + (h * scale) / 2)) * 0.3 * (1 - p)] : [0, (1 - p) * dy]
  return <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, opacity: p * o, transformOrigin: 'top center', transform: `translate(${off[0]}px, ${off[1]}px) scale(${(0.96 + 0.04 * p) * scale})`, ...box, ...style }}>{children}</div>
}

/** The hero object: a 9:16 reel card (dark, amber glow, title bars top, caption bars bottom). Variants move/ring/flip/dim the glow. */
export function MiniPhone({ w, v = 'glow', cap = '#FFF6EA', zoom = 1, seed = 0, crop = 0 }: { w: number; v?: string; cap?: string; zoom?: number; seed?: number; crop?: number }) {
  const t = useTime(); const h = w * 1.62
  const flip = v === 'flip', ring = v === 'ring', dim = v === 'dim'
  const gx = (flip ? 34 : 62) + 4 * Math.sin(t * 0.7 + seed), gy = 34 + 3 * Math.cos(t * 0.5 + seed * 1.7)
  const bar = (top: number, ww: number, col: string) => <div style={{ position: 'absolute', left: `${(100 - ww) / 2}%`, width: `${ww}%`, top: h * top, height: Math.max(2, w * 0.034), borderRadius: 99, background: col }} />
  const capCol = v === 'cap' ? C.amber : cap
  return (
    <div style={{ position: 'relative', width: w, height: h, borderRadius: w * 0.1, overflow: 'hidden', background: 'linear-gradient(180deg,#2a1b0b 0%,#1b1208 58%,#110b05 100%)', boxShadow: '0 0 0 1px rgba(255,220,160,0.16), 0 12px 30px rgba(0,0,0,.3)' }}>
      <div style={{ position: 'absolute', left: `${gx}%`, top: `${gy}%`, width: w * 0.95, height: w * 0.95, transform: `translate(-50%,-50%) scale(${zoom})`, borderRadius: '50%', opacity: dim ? 0.45 : 1,
        background: 'radial-gradient(circle, rgba(255,226,170,.95) 0%, rgba(245,165,36,.78) 16%, rgba(201,115,26,.38) 42%, rgba(201,115,26,0) 70%)' }} />
      <div style={{ position: 'absolute', left: '30%', top: '30%', width: '34%', height: '36%', borderRadius: '50%', background: 'radial-gradient(ellipse, rgba(255,236,214,.13), transparent 70%)', filter: `blur(${w * 0.04}px)` }} />
      {ring && <svg width={w} height={h} style={{ position: 'absolute', inset: 0 }}>{[0.1, 0.22, 0.38, 0.58, 0.8].map((r, i) => <circle key={i} cx={(gx / 100) * w} cy={(gy / 100) * h} r={w * r * (1 + 0.04 * Math.sin(t * 1.4 - i))} fill="none" stroke="rgba(255,226,170,.55)" strokeWidth={Math.max(1, w * 0.008)} />)}</svg>}
      <div style={{ position: 'absolute', left: 0, right: 0, top: '64%', bottom: 0, background: 'linear-gradient(180deg, rgba(70,46,20,.55), rgba(18,12,6,.92) 60%)' }} />
      <div style={{ position: 'absolute', left: '20%', right: '20%', bottom: '-6%', height: '22%', borderRadius: '50%', background: 'radial-gradient(ellipse, rgba(201,115,26,.45), transparent 70%)' }} />
      {bar(0.085, 64, '#FFF6EA')}{bar(0.13, 42, '#FFF6EA')}{bar(0.695, 58, capCol)}{bar(0.74, 38, capCol)}
      {crop > 0 && <div style={{ position: 'absolute', left: w * crop, right: w * crop, top: h * crop * 0.9, bottom: h * crop * 0.9, border: `2px dashed ${C.amber}`, borderRadius: w * 0.05 }} />}
    </div>
  )
}
/** A code/app window card in the same look (for repos, tools, dashboards). */
function MiniWindow({ w, seed = 0 }: { w: number; seed?: number }) {
  const t = useTime(); const h = w * 0.66; const rows = [0.62, 0.44, 0.7, 0.36, 0.55, 0.48]
  return (
    <div style={{ position: 'relative', width: w, height: h, borderRadius: 20, overflow: 'hidden', background: 'linear-gradient(180deg,#2a1b0b,#120c06)', boxShadow: '0 0 0 1px rgba(255,220,160,0.16), 0 12px 30px rgba(0,0,0,.3)' }}>
      <div style={{ position: 'absolute', left: `${65 + 5 * Math.sin(t * 0.6 + seed)}%`, top: '45%', width: w * 0.7, height: w * 0.7, transform: 'translate(-50%,-50%)', borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,226,170,.85) 0%, rgba(245,165,36,.6) 18%, rgba(201,115,26,.25) 45%, transparent 70%)' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 44, borderBottom: '1px solid rgba(255,220,160,.12)', display: 'flex', gap: 9, alignItems: 'center', paddingLeft: 18 }}>{[0, 1, 2].map(i => <div key={i} style={{ width: 12, height: 12, borderRadius: 9, background: 'rgba(244,239,230,.35)' }} />)}</div>
      {rows.map((r, i) => { const k = M.cl((t * 0.5 - i * 0.15) % 3); return <div key={i} style={{ position: 'absolute', left: 30 + (i % 3 === 1 ? 32 : 0), top: 70 + i * 40, width: (w - 90) * r * (0.85 + 0.15 * k), height: 12, borderRadius: 9, background: i === 2 ? C.amber : 'rgba(255,246,234,.8)' }} /> })}
    </div>
  )
}
function Pill({ text, icon, kind = 'white', size = 36 }: { text: string; icon?: string; kind?: 'white' | 'dark' | 'amber'; size?: number }) {
  const bg = kind === 'amber' ? C.amber : kind === 'dark' ? 'rgba(30,22,14,.94)' : '#FFFFFF', col = kind === 'dark' ? C.text : C.ink
  const ic = icon ?? (kind === 'amber' ? 'check' : undefined)
  return <div style={{ display: 'inline-flex', alignItems: 'center', gap: size * 0.36, padding: `${size * 0.4}px ${size * 0.8}px`, borderRadius: 999, background: bg, boxShadow: '0 8px 24px rgba(0,0,0,.18)', whiteSpace: 'nowrap', ...type(size, 500, col) }}>{ic && <Icon name={ic} size={size * 0.9} color={kind === 'dark' ? C.text : C.ink} stroke={2} />}{text}</div>
}
const fade = (t: number, at: number, d = 0.3) => M.cl((t - at) / d)

// ---- scenes ----------------------------------------------------------------------------------------------------------
/** HOOK LABEL: white rounded box, black bold UPPERCASE, two lines, under the chin for the first ~4-7 s. */
function HookLabel({ a, b, lines, text }: Base & { lines?: string[]; text?: string }) {
  const F2 = useContext(FootageCtx); const pl = usePlacer(); const s = pl?.face ?? F2?.screen
  const L = (lines ?? String(text ?? '').split('\n')).slice(0, 2)
  const longest = Math.max(...L.map(l => l.length)); const size = Math.min(48, 860 / (longest * 0.62)); const boxH = size * 1.14 * L.length + 36
  // below the tight-build caption line (which sits at max(chin + 30, 47 %)), never touching it
  const capTop = pl?.below != null ? Math.max(pl.below + 30, 0.47 * H) : s && s.h > 0 ? Math.max(s.y + 0.62 * s.h + 30, 0.47 * H) : 0.5 * H
  const cy = M.cl(Math.max(capTop + 90 + boxH / 2, 0.62 * H), 0.6 * H, 0.84 * H)
  const bw = Math.min(1020, longest * size * 0.64 + 64)
  const spot = pl ? pl.place(bw, boxH, { left: 540 - bw / 2, top: cy - boxH / 2 }) : { left: 540 - bw / 2, top: cy - boxH / 2, scale: 1 }
  if (!spot) return null
  return <Pop a={a} b={spot.b ?? b} x={spot.left} y={spot.top} w={bw} h={boxH} scale={spot.scale} from={spot.from} style={{ display: 'flex', justifyContent: 'center', whiteSpace: 'nowrap' }}>
    <div style={{ background: '#fff', borderRadius: 22, padding: '18px 32px', textAlign: 'center', boxShadow: '0 10px 34px rgba(0,0,0,.2)', ...type(size, 800, '#111', { letterSpacing: '-0.01em', textTransform: 'uppercase', lineHeight: 1.14 }) }}>{L.map((l, i) => <div key={i}>{l}</div>)}</div>
  </Pop>
}

type PillSpec = { text: string; at: number; icon?: string; kind?: 'white' | 'dark' | 'amber'; variant?: string }
/** PHONE CARD: the hero object with pills that appear as said (Same reel / Flipped / AI background / ✓ Winner). A pill can carry a
 *  `variant` the card switches to when it appears. shape window = an app/code window instead of a reel. compare = original next to it. */
function PhoneCard({ a, b, pills = [], shape = 'phone', variant = 'glow', compare, originalLabel = 'Original', place, boost = 1 }: Base & { pills?: PillSpec[]; shape?: 'phone' | 'window'; variant?: string; compare?: boolean; originalLabel?: string }) {
  const t = useTime()
  const cw = shape === 'window' ? 520 : compare ? 330 : 300, ch = shape === 'window' ? cw * 0.66 : cw * 1.62
  const side = !compare
  const below = side ? 30 : pills.length > 1 ? 40 + (pills.length - 1) * 70 : 30
  const W = compare ? cw * 2 + 60 : cw + 360, Ht = ch + below + 30
  const P = usePanel(W, Ht, place, boost); if (!P) return null
  const vs = pills.filter(p => p.variant && t >= p.at); const cur = vs.length ? vs[vs.length - 1] : null
  const prev = vs.length > 1 ? vs[vs.length - 2].variant! : variant
  const k = cur ? fade(t, cur.at) : 1
  const card = (v: string, seed: number) => shape === 'window' ? <MiniWindow w={cw} seed={seed} /> : <MiniPhone w={cw} v={v} seed={seed} />
  const cx = compare ? cw + 60 + cw / 2 : cw / 2 + 20
  return (
    <Pop a={a} b={P.b ?? b} x={P.left} y={P.top} w={W} h={Ht} scale={P.scale} from={P.from}>
      {compare && <>
        <div style={{ position: 'absolute', left: 0, top: 30 }}>{card('glow', 0)}</div>
        <div style={{ position: 'absolute', left: 0, width: cw, top: 30 + ch + 20, textAlign: 'center', ...type(30, 400, place ? 'rgba(30,26,20,.55)' : C.muted) }}>{originalLabel}</div>
        <svg width={W} height={60} style={{ position: 'absolute', left: 0, top: -24, overflow: 'visible' }}><path d={`M ${cw * 0.5} 50 C ${cw * 0.6} -40, ${cw + 60 + cw * 0.3} -40, ${cw + 60 + cw * 0.45} 40`} fill="none" stroke={place ? '#2a2520' : C.text} strokeWidth={3} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - M.ease.outCubic((t - a - 0.2) / 0.6)} /></svg>
      </>}
      <div style={{ position: 'absolute', left: cx - cw / 2, top: 30 }}>
        <div style={{ position: 'absolute' }}>{card(prev, 1)}</div>
        <div style={{ position: 'absolute', opacity: k }}>{card(cur?.variant ?? variant, 1)}</div>
      </div>
      {pills.map((p, i) => {
        const first = i === 0
        const x = first ? cx : side ? cx + cw / 2 + 28 : cx - cw / 2 - 40
        const y = first ? 0 : side ? 30 + ch / 2 - ((pills.length - 1) * 82) / 2 + (i - 1) * 82 : 30 + ch + 10 + (i - 1) * 70
        return <Pop key={i} a={p.at} b={b} x={x} y={y} dy={10}><div style={{ transform: first ? 'translateX(-50%)' : undefined, display: 'inline-block' }}><Pill text={p.text} icon={p.icon} kind={p.kind ?? (first ? 'dark' : 'white')} /></div></Pop>
      })}
    </Pop>
  )
}

/** VARIATION GRID: big card + a grid of versions filling in one by one; one wins (amber outline + ✓ Winner pill). */
function VariationGrid({ a, b, count = 8, cols = 4, winnerAt, winner = 2, winnerLabel = 'Winner', place, boost = 1 }: Base & { count?: number; cols?: number; winnerAt?: number; winner?: number; winnerLabel?: string }) {
  const t = useTime(); const W = 900, Ht = 440; const P = usePanel(W, Ht, place, boost); if (!P) return null
  const n = Math.min(12, count), rows = Math.ceil(n / cols), tw = Math.min(100, (560 - (cols - 1) * 18) / cols), th = tw * 1.62
  const gh = rows * th + (rows - 1) * 22; const wAt = winnerAt ?? a + 0.3 + n * 0.16 + 1.0
  const VAR = ['glow', 'ring', 'cap', 'glow', 'ring', 'ring', 'cap', 'glow', 'dim', 'ring', 'cap', 'glow']
  const won = t >= wAt; const scan = Math.floor((t - a) / 0.35) % n
  return (
    <Pop a={a} b={P.b ?? b} x={P.left} y={P.top} w={W} h={Ht} scale={P.scale} from={P.from} glass>
      <div style={{ position: 'absolute', left: 40, top: 40 }}>
        <MiniPhone w={210} v="glow" seed={3} />
        <div style={{ position: 'absolute', left: 0, top: 0, opacity: won ? fade(t, wAt) : 0 }}><MiniPhone w={210} v={VAR[winner % VAR.length]} seed={3} /></div>
        {won && <Pop a={wAt} b={b} x={0} y={210 * 1.62 - 76} w={210} dy={10} style={{ display: 'flex', justifyContent: 'center' }}><Pill text={winnerLabel} kind="amber" size={28} /></Pop>}
      </div>
      {[...Array(n)].map((_, i) => {
        const at = a + 0.3 + i * 0.16; if (t < at) return null; const p = M.ease.outCubic((t - at) / (5 / 30))
        const x = 300 + (i % cols) * (tw + 18), y = (Ht - gh) / 2 + Math.floor(i / cols) * (th + 22)
        const isW = won && i === winner, lit = !won && i === scan
        return <div key={i} style={{ position: 'absolute', left: x, top: y, opacity: p, transform: `translateY(${(1 - p) * 10}px)`, borderRadius: tw * 0.1, boxShadow: isW ? `0 0 0 3px ${C.amber}, 0 0 28px rgba(245,165,36,.55)` : lit ? '0 0 0 1px rgba(255,226,170,.5)' : undefined, filter: won && !isW ? 'brightness(.7)' : undefined }}>
          <MiniPhone w={tw} v={VAR[i % VAR.length]} seed={i} />
          <div style={{ position: 'absolute', left: tw * 0.12, right: tw * 0.12, bottom: tw * 0.1, height: 2, background: 'rgba(255,246,234,.25)' }}><div style={{ width: `${100 * M.cl((t - at) / 3)}%`, height: 2, background: 'rgba(255,246,234,.85)' }} /></div>
        </div>
      })}
    </Pop>
  )
}

/** SETTINGS PANEL: caption colour dots (the pick moves), a lens-zoom slider whose knob slides, a mini preview that reacts. */
function SettingsPanel({ a, b, colorLabel = 'Caption colour', colors = ['#F4EFE6', '#E9B45A', '#7A4F1E'], picks, zoomLabel = 'Lens zoom', zoomTo = 0.72, zoomAt, place, boost = 1 }: Base & { colorLabel?: string; colors?: string[]; picks?: number[][]; zoomLabel?: string; zoomTo?: number; zoomAt?: number }) {
  const t = useTime(); const W = 885, Ht = 460; const P = usePanel(W, Ht, place, boost); if (!P) return null
  const pk = picks ?? [[a + 0.8, 1]]; let pick = 0, pickAt = a; for (const [at, i] of pk) if (t >= at) { pick = i; pickAt = at }
  const zA = zoomAt ?? a + Math.min(2.4, (b - a) * 0.4); const zp = M.ease.inOutSine((t - zA) / 1.8)
  const z = M.cl(zp * zoomTo + (t > zA + 1.8 ? 0.04 * Math.sin((t - zA - 1.8) * 1.1) : 0), 0, 1)
  const moving = t > zA - 0.1 && t < zA + 1.9
  return (
    <Pop a={a} b={P.b ?? b} x={P.left} y={P.top} w={W} h={Ht} scale={P.scale} from={P.from} glass>
      <div style={{ position: 'absolute', left: 36, top: (Ht - 200 * 1.62) / 2, borderRadius: 20, overflow: 'hidden' }}><MiniPhone w={200} cap={colors[pick]} zoom={1 + 0.7 * z} crop={0.06 + 0.12 * z} seed={2} /></div>
      <div style={{ position: 'absolute', left: 290, top: 50, ...type(34, 400, 'rgba(244,239,230,.82)') }}>{colorLabel}</div>
      {colors.slice(0, 4).map((c, i) => { const on = i === pick; const k = on ? M.ease.outCubic((t - pickAt) / 0.2) : 0
        return <div key={i} style={{ position: 'absolute', left: 296 + i * 92, top: 112, width: 62, height: 62, borderRadius: 99, background: c, boxShadow: on ? `0 0 0 ${5 * k}px rgba(28,22,14,1), 0 0 0 ${8 * k}px ${C.amber}` : '0 2px 8px rgba(0,0,0,.3)' }} /> })}
      <div style={{ position: 'absolute', left: 270, right: 18, top: 215, height: 1, background: 'rgba(255,220,160,.14)' }} />
      <div style={{ position: 'absolute', left: 262, right: 20, top: 232, bottom: 24, borderRadius: 18, background: 'rgba(255,240,220,.05)', border: `1px solid ${C.rim}` }}>
        <div style={{ position: 'absolute', left: 28, top: 26, ...type(34, 500) }}>{zoomLabel}</div>
        <div style={{ position: 'absolute', left: 40, right: 40, top: 128, height: 3, borderRadius: 3, background: 'rgba(255,255,255,.22)' }}><div style={{ width: `${z * 100}%`, height: 3, background: 'rgba(233,180,90,.7)' }} /></div>
        <div style={{ position: 'absolute', left: 40 + z * (603 - 80) - 22, top: 108, width: 44, height: 44, borderRadius: 99, background: '#FFF8EE', boxShadow: `0 2px 10px rgba(0,0,0,.4)${moving ? `, 0 0 0 5px rgba(233,180,90,.55)` : ''}` }} />
      </div>
    </Pop>
  )
}

type Row = { label: string; icon?: string }
/** MATRIX TABLE: white card "Trial reel variations": rows of levers × version columns, amber ✓ ticks fill in diagonally, then
 *  mix-and-match fills many; a ✓ Winner pill. Best inside idea_stage. ticks [[row, col, at]] override the diagonal. */
function MatrixTable({ a, b, title = 'Trial reel variations', rows = [{ label: 'Flip', icon: 'square-split-horizontal' }, { label: 'Background', icon: 'image' }, { label: 'Captions', icon: 'captions' }, { label: 'Zoom', icon: 'search' }, { label: 'Hook', icon: 'volume-2' }], cols = 4, colLabels, ticks, mixAt, winnerAt, winnerLabel = 'Winner', sep, place, boost = 1 }: Base & { title?: string; rows?: Row[]; cols?: number; colLabels?: string[]; ticks?: number[][]; mixAt?: number; winnerAt?: number; winnerLabel?: string; sep?: number }) {
  const t = useTime(); const R = rows.slice(0, 7), nc = Math.min(5, cols)
  const W = 930, x0 = 400, colW = (W - x0 - 30) / nc, thumbH = colLabels ? 70 : 112 * 1.62 + 24, rowH = 98
  const Ht = 130 + thumbH + R.length * rowH + (sep != null ? 40 : 0) + 30; const P = usePanel(W, Ht, place, boost); if (!P) return null
  const T: Record<string, number> = {}
  const base = ticks ?? R.map((_, i) => [i, i, a + 0.7 + i * 0.5]).filter(([r, c]) => c < nc && (sep == null || r < sep))
  for (const [r, c, at] of base) T[`${r}:${c}`] = at
  if (mixAt != null) { let k = 0; for (let r = 0; r < R.length; r++) for (let c = 0; c < nc; c++) { const key = `${r}:${c}`; if (T[key] == null && ((r * 7 + c * 13) % 10) / 10 < 0.55) T[key] = mixAt + (k++) * 0.09 } }
  const VAR = ['flip', 'ring', 'cap', 'glow', 'dim']
  const rowY = (i: number) => 130 + thumbH + i * rowH + (sep != null && i >= sep ? 40 : 0)
  return (
    <Pop a={a} b={P.b ?? b} x={P.left} y={P.top} w={W} h={Ht} scale={P.scale} from={P.from} light>
      <div style={{ position: 'absolute', left: 46, top: 48, ...type(46, 500, C.ink, { letterSpacing: '-0.045em' }) }}>{title}</div>
      {winnerAt != null && t >= winnerAt && <Pop a={winnerAt} b={b} x={W - 230} y={38} dy={8}><Pill text={winnerLabel} kind="amber" size={32} /></Pop>}
      {[...Array(nc)].map((_, c) => <div key={c} style={{ position: 'absolute', left: x0 + c * colW + (colW - 112) / 2, top: 125 }}>
        {colLabels ? <div style={{ width: colW, marginLeft: (112 - colW) / 2, textAlign: 'center', whiteSpace: 'nowrap', ...type(30, 500, 'rgba(30,26,20,.6)') }}>{colLabels[c]}</div> : <MiniPhone w={112} v={VAR[c % VAR.length]} seed={c} />}
      </div>)}
      <div style={{ position: 'absolute', left: 40, right: 40, top: 112 + thumbH, height: 1, background: C.line }} />
      {sep != null && <div style={{ position: 'absolute', left: 40, right: 40, top: rowY(sep) - 26, borderTop: `2px dashed ${C.line}` }} />}
      {R.map((row, r) => {
        const any = Object.entries(T).some(([k, at]) => k.startsWith(`${r}:`) && t >= at); const y = rowY(r)
        return <div key={r}>
          <div style={{ position: 'absolute', left: 46, top: y + 12, width: 70, height: 70, borderRadius: 18, background: any ? C.amber : '#F3E9DA', display: 'grid', placeItems: 'center' }}><Icon name={row.icon ?? 'check'} size={34} color={C.ink} stroke={1.8} /></div>
          <div style={{ position: 'absolute', left: 140, top: y + 22, ...type(42, 400, C.ink, { letterSpacing: '-0.04em' }) }}>{row.label}</div>
          {[...Array(nc)].map((_, c) => { const at = T[`${r}:${c}`]; const on = at != null && t >= at; const p = on ? M.ease.outCubic((t - at) / (5 / 30)) : 0
            return <div key={c} style={{ position: 'absolute', left: x0 + c * colW + colW / 2 - 24, top: y + 23, width: 48, height: 48, borderRadius: 99, border: on ? 'none' : `2px solid ${C.line}`, background: on ? C.gold : 'transparent', transform: `scale(${on ? 0.6 + 0.4 * p : 1})`, display: 'grid', placeItems: 'center', boxShadow: on ? '0 3px 10px rgba(150,100,30,.25)' : undefined }}>{on && <Icon name="check" size={26} color={C.ink} stroke={2.6} />}</div> })}
        </div>
      })}
    </Pop>
  )
}

/** Odometer digit column (rolls vertically). */
function Digits({ v, decimals = 0, prefix = '', size }: { v: number; decimals?: number; prefix?: string; size: number }) {
  const n = v * 10 ** decimals; const str = Math.floor(n).toString().padStart(decimals + 1, '0'); const L = str.length
  const cells: ReactNode[] = []
  for (let i = 0; i < L; i++) {
    const k = L - 1 - i; const place = 10 ** k; const d = Math.floor(n / place) % 10
    const frac = k === 0 ? n - Math.floor(n) : Math.max(0, (n % place) - (place - 1))
    cells.push(<span key={i} style={{ display: 'inline-block', height: size * 1.1, overflow: 'hidden', verticalAlign: 'top' }}><span style={{ display: 'block', transform: `translateY(${-(d + frac) * size * 1.1}px)` }}>{[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((x, j) => <span key={j} style={{ display: 'block', height: size * 1.1 }}>{x}</span>)}</span></span>)
    if (decimals && i === L - 1 - decimals) cells.push(<span key={'d' + i}>.</span>)
  }
  return <span style={{ display: 'inline-flex', fontVariantNumeric: 'tabular-nums' }}>{prefix}{cells}</span>
}
/** COUNTER PANEL: big rolling number + tiny label; original card → » → a grid of tiny cards that multiplies as it rolls. */
function CounterPanel({ a, b, steps = [100, 374, 500], ats, label = 'variations', prefix = '', decimals = 0, grid = true, place, boost = 1 }: Base & { steps?: number[]; ats?: number[]; label?: string; prefix?: string; decimals?: number; grid?: boolean }) {
  const t = useTime(); const W = 885, Ht = grid ? 420 : 190; const P = usePanel(W, Ht, place, boost); if (!P) return null
  const S = steps.length ? steps : [0]; const t0 = a + 0.5, t1 = Math.max(t0 + 0.5, b - 1.2); let v = S[0]
  for (let i = 1; i < S.length; i++) { const sb = ats?.[i] ?? t0 + (i * (t1 - t0)) / (S.length - 1), sa = ats?.[i] != null ? Math.max(ats[i - 1] ?? t0, sb - 1.6) : t0 + ((i - 1) * (t1 - t0)) / (S.length - 1); if (t >= sa) v = M.lerp(S[i - 1], S[i], M.ease.inOutCubic((t - sa) / (sb - sa))) }
  const max = S[S.length - 1] || 1, per = max / 4, blocks = Math.max(1, Math.ceil(v / per - 1e-6)), fill = v / per - (blocks - 1)
  return (
    <Pop a={a} b={P.b ?? b} x={P.left} y={P.top} w={W} h={Ht} scale={P.scale} from={P.from} glass>
      <div style={{ position: 'absolute', left: 44, top: 40, display: 'flex', alignItems: 'baseline', gap: 22 }}>
        <span style={type(84, 400, C.text, { letterSpacing: '-0.04em', lineHeight: 1.1 })}><Digits v={v} decimals={decimals} prefix={prefix} size={84} /></span>
        <span style={type(28, 300, C.muted)}>{label}</span>
      </div>
      {!grid && <svg width={W} height={Ht} style={{ position: 'absolute', inset: 0 }}>
        {(() => { const k = M.cl((v - S[0]) / ((max - S[0]) || 1)); const pts = [...Array(25)].map((_, i) => { const x = i / 24; return [520 + x * 320, 140 - 70 * x * k - 8 * Math.sin(i * 1.7) * (1 - x * 0.5)] }); const n = Math.max(2, Math.round(2 + 23 * M.cl((t - a - 0.3) / 1.2)))
          return <><polyline points={pts.slice(0, n).map(p => p.join(',')).join(' ')} fill="none" stroke={C.amber} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" /><circle cx={pts[n - 1][0]} cy={pts[n - 1][1]} r={8 + 2 * Math.sin(t * 4)} fill={C.amber} /><line x1={520} x2={840} y1={152} y2={152} stroke="rgba(255,220,160,.14)" strokeWidth={2} /></> })()}
      </svg>}
      {grid && <>
        <div style={{ position: 'absolute', left: 44, top: 170 }}><MiniPhone w={130} seed={5} /></div>
        {[0, 1, 2].map(i => <div key={i} style={{ position: 'absolute', left: 205 + i * 22, top: 260, ...type(40, 300, C.amber), opacity: 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 5 - i * 0.9)) }}>›</div>)}
        {[...Array(4)].map((_, k) => { if (k >= blocks) return null; const at = a + 0.5; const p = M.ease.outCubic((t - at) / (5 / 30)); const f = k < blocks - 1 ? 1 : M.cl(fill)
          return <div key={k} style={{ position: 'absolute', left: 300 + k * 140, top: 170, width: 128, height: 210, borderRadius: 14, background: 'rgba(255,220,160,.06)', border: `1px solid ${C.rim}`, overflow: 'hidden', opacity: k === 0 ? p : 1 }}>
            <svg width={128} height={210 * f} style={{ position: 'absolute', left: 0, bottom: 0 }}><defs><pattern id={`cp${k}`} width={11} height={13} patternUnits="userSpaceOnUse"><rect x={2} y={2} width={7} height={9} rx={1.5} fill={C.amber} opacity={0.85} /></pattern></defs><rect width={128} height={210} fill={`url(#cp${k})`} /></svg>
          </div> })}
      </>}
    </Pop>
  )
}

/** IDEA STAGE (full screen, ≤ 2 per video): calm cream with an amber bloom and a glowing circle (or wave); holds ONE of the other
 *  scenes centred. Captions hide. show = scene id, props = that scene's props. */
function IdeaStage({ a, b, show = 'phone_card', props = {}, backdrop = 'circle', boost = 1.1 }: Base & { show?: string; props?: Record<string, unknown>; backdrop?: 'circle' | 'wave' }) {
  const t = useTime(); const p = M.cl((t - a) / (5 / 30)); const o = 1 - M.cl((t - (b - 0.2)) / 0.2); const Inner = SCENES[show]
  const br = 1 + 0.012 * Math.sin((t - a) * 1.3)
  return (
    <div style={{ position: 'absolute', inset: 0, opacity: p * o, overflow: 'hidden', background: 'radial-gradient(ellipse 85% 70% at 50% 46%, #FBF6EE 42%, #F8E6C6 70%, #F0B458 100%)' }}>
      <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(150,110,60,.10) 1.4px, transparent 1.6px)', backgroundSize: '28px 28px' }} />
      {backdrop === 'circle' && <div style={{ position: 'absolute', left: 540 - 520, top: 900 - 520, width: 1040, height: 1040, borderRadius: '50%', background: '#F5F1EB', border: '4px solid #F3B652', boxShadow: '0 0 70px 22px rgba(245,165,36,.42), inset 0 0 50px rgba(245,165,36,.12)', transform: `scale(${br})` }} />}
      {backdrop === 'wave' && <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        <path d={[...Array(55)].map((_, i) => `${i ? 'L' : 'M'} ${i * 20 - 0} ${330 + 50 * Math.sin(i * 0.16 + (t - a) * 0.8)}`).join(' ')} fill="none" stroke="#F0A63A" strokeWidth={3} />
        <path d={[...Array(55)].map((_, i) => `${i ? 'L' : 'M'} ${i * 20} ${330 + 50 * Math.sin(i * 0.16 + (t - a) * 0.8)}`).join(' ')} fill="none" stroke="rgba(245,165,36,.35)" strokeWidth={90} style={{ filter: 'blur(40px)' }} />
      </svg>}
      {Inner && <div style={{ position: 'absolute', inset: 0, transform: `scale(${1 + 0.008 * (t - a)})`, transformOrigin: '540px 900px' }}><Inner a={a} b={b} {...props} place={{ cx: 540, cy: 900 }} boost={boost} /></div>}
    </div>
  )
}

export const SCENES: Record<string, (p: any) => ReactNode> = {
  hook_label: HookLabel, phone_card: PhoneCard, variation_grid: VariationGrid, settings_panel: SettingsPanel,
  matrix_table: MatrixTable, counter_panel: CounterPanel, idea_stage: IdeaStage,
}
