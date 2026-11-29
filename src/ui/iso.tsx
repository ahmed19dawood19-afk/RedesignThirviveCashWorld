// Iso-glow kernel for Thirvive — adapted from iso-glow (MIT, April Zhu) / iso-figure (MIT, Tolga Cohce).
// Monochrome hairline isometric drawings; only what is live carries the accent and glows.
import { useRef, type CSSProperties, type KeyboardEvent, type MouseEvent } from 'react'

const C = Math.cos(Math.PI / 6),
  S = Math.sin(Math.PI / 6)
type V3 = [number, number, number]

function kernel(OX: number, OY: number) {
  const P = (x: number, y: number, z: number): [number, number] => [(x - y) * C + OX, (x + y) * S - z + OY]
  const D = (x: number, y: number, z: number): [number, number] => [(x - y) * C, (x + y) * S - z]
  const plane = (O: V3, U: V3, V: V3) => {
    const o = P(...O),
      u = D(...U),
      v = D(...V)
    return `matrix(${u[0]} ${u[1]} ${v[0]} ${v[1]} ${o[0]} ${o[1]})`
  }
  const TOP = (x: number, y: number, z: number) => plane([x, y, z], [1, 0, 0], [0, 1, 0])
  const FRONT = (x: number, y: number, z: number) => plane([x, y, z], [1, 0, 0], [0, 0, -1])
  const SIDE = (x: number, y: number, z: number) => plane([x, y, z], [0, -1, 0], [0, 0, -1])
  const rect = (t: string, w: number, h: number, r = 0, cls = 'ig-f') => `<g transform="${t}"><rect class="${cls}" width="${w}" height="${h}" rx="${r}"/></g>`
  const d3 = (pts: V3[]) => 'M' + pts.map((p) => P(...p).map((v) => v.toFixed(2)).join(' ')).join('L')
  // Rounded box: one rounded top + one continuous visible wall so corners line up.
  const rounded = (x: number, y: number, z: number, w: number, d: number, h: number, r: number, cls: string) => {
    r = Math.min(r, w / 2, d / 2)
    const n = 10,
      z1 = z + h,
      q = Math.PI / 4,
      Hh = Math.PI / 2,
      c = cls ? ' ' + cls : ''
    const arc = (cx: number, cy: number, a0: number, a1: number) => {
      const o: [number, number][] = []
      for (let i = 0; i <= n; i++) {
        const a = a0 + ((a1 - a0) * i) / n
        o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)])
      }
      return o
    }
    const ring = [...arc(x + w - r, y + r, -Hh, 0), ...arc(x + w - r, y + d - r, 0, Hh), ...arc(x + r, y + d - r, Hh, 2 * Hh), ...arc(x + r, y + r, 2 * Hh, 3 * Hh)]
    const vis = [...arc(x + w - r, y + r, -q, 0), ...arc(x + w - r, y + d - r, 0, Hh), ...arc(x + r, y + d - r, Hh, 3 * q)]
    const wall: V3[] = [...vis.map(([a, b]) => [a, b, z] as V3), ...vis.slice().reverse().map(([a, b]) => [a, b, z1] as V3)]
    return `<path class="ig-f${c}" d="${d3(wall)}Z"/><path class="ig-f ig-t${c}" d="${d3(ring.map(([a, b]) => [a, b, z1]))}Z"/>`
  }
  const box = (x: number, y: number, z: number, w: number, d: number, h: number, r = 0, cls = '') =>
    r > 0
      ? rounded(x, y, z, w, d, h, r, cls)
      : rect(SIDE(x + w, y + d, z + h), d, h, 0, 'ig-f ' + cls) + rect(FRONT(x, y + d, z + h), w, h, 0, 'ig-f ' + cls) + rect(TOP(x, y, z + h), w, d, 0, 'ig-f ig-t ' + cls)
  return { P, D, plane, TOP, FRONT, SIDE, rect, box, path: d3 }
}

/** Frame a scene from its extreme 3D corners (include the tallest point). Returns the kernel + a 4:3 viewBox. */
function frame(points: V3[], margin = 0.07, aspect = 4 / 3) {
  const d = points.map(([x, y, z]) => [(x - y) * C, (x + y) * S - z])
  const x0 = Math.min(...d.map((p) => p[0])),
    x1 = Math.max(...d.map((p) => p[0]))
  const y0 = Math.min(...d.map((p) => p[1])),
    y1 = Math.max(...d.map((p) => p[1]))
  const m = margin * Math.max(x1 - x0, y1 - y0)
  let w = x1 - x0 + 2 * m,
    h = y1 - y0 + 2 * m,
    ox = m - x0,
    oy = m - y0
  if (w / h < aspect) {
    const nw = h * aspect
    ox += (nw - w) / 2
    w = nw
  } else {
    const nh = w / aspect
    oy += (nh - h) / 2
    h = nh
  }
  return { ...kernel(ox, oy), viewBox: `0 0 ${w.toFixed(1)} ${h.toFixed(1)}` }
}

const slits = (a0: number, a1: number, step: number, b0: number, b1: number, vertical = true, cls = 'ig-d') => {
  let s = ''
  for (let a = a0; a <= a1 + 1e-6; a += step)
    s += vertical ? `<line class="${cls}" x1="${a}" y1="${b0}" x2="${a}" y2="${b1}"/>` : `<line class="${cls}" x1="${b0}" y1="${a}" x2="${b1}" y2="${a}"/>`
  return s
}
const esc = (s: unknown) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** A pipe: hollow hairline tube, plus a travelling light dash while it carries cash. */
const pipe = (d: string, on: boolean, delay = 0, dur = 1.6) =>
  `<path class="ig-pipe" d="${d}"/><path class="ig-pipe-in" d="${d}"/>` +
  (on ? `<path class="ig-wire on" d="${d}"/><path class="ig-flow" pathLength="1000" d="${d}" style="animation-delay:${delay}s;animation-duration:${dur}s"/>` : '')

export const iso = { frame, slits, esc, pipe }

const DEFS =
  '<defs>' +
  '<filter id="ig-glow" filterUnits="userSpaceOnUse" x="-2000" y="-2000" width="6000" height="6000"><feGaussianBlur stdDeviation="3.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
  '<filter id="ig-soft" filterUnits="userSpaceOnUse" x="-2000" y="-2000" width="6000" height="6000"><feGaussianBlur stdDeviation="1.8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
  '<filter id="ig-bloom" filterUnits="userSpaceOnUse" x="-2000" y="-2000" width="6000" height="6000"><feGaussianBlur stdDeviation="14"/></filter>' +
  '</defs>'

export interface IsoStageProps {
  fig: number
  name: string
  svg: string
  viewBox: string
  /** The single live colour of this figure. */
  accent: string
  readout: string
  hint: string
  aria: string
  power?: boolean
  onHit?: (id: string) => void
  onKey?: (e: KeyboardEvent) => boolean
  className?: string
}

/** Renders an iso-glow plate. Parts with data-hit="id" are clickable and flash when pressed. */
export default function IsoStage({ fig, name, svg, viewBox, accent, readout, hint, aria, power = true, onHit, onKey, className = '' }: IsoStageProps) {
  const ref = useRef<SVGSVGElement>(null)
  const flash = (id: string) =>
    requestAnimationFrame(() => {
      const n = ref.current?.querySelector(`[data-hit="${CSS.escape(id)}"]`)
      if (!n) return
      n.classList.add('down', 'lit')
      setTimeout(() => n.classList.remove('down'), 110)
      setTimeout(() => n.classList.remove('lit'), 200)
    })
  const click = (e: MouseEvent) => {
    const el = (e.target as Element).closest('[data-hit]')
    if (!el) return
    const id = el.getAttribute('data-hit')!
    onHit?.(id)
    flash(id)
  }
  const key = (e: KeyboardEvent) => {
    if (onKey?.(e)) e.preventDefault()
  }
  return (
    <figure className={'ig m-0 ' + className} style={{ '--ig-a': accent } as CSSProperties}>
      <div className="px-2.5 pt-2 font-mono text-[9.5px]">
        <div className="truncate tracking-[.12em] text-mu uppercase">
          <i className="ig-dot" />
          Fig {String(fig).padStart(2, '0')} · {name}
        </div>
        <div className="ig-read mt-0.5 truncate pl-[13px] text-[10px]" aria-live="polite">
          {readout}
        </div>
      </div>
      <div className={'ig-stage' + (power ? ' on' : '')}>
        <svg ref={ref} viewBox={viewBox} role="img" aria-label={aria} tabIndex={0} onClick={click} onKeyDown={key} className="block aspect-[4/3] w-full outline-none select-none" dangerouslySetInnerHTML={{ __html: DEFS + svg }} />
      </div>
      <figcaption className="px-2.5 pb-2 font-mono text-[9.5px] text-dim">{hint}</figcaption>
    </figure>
  )
}
