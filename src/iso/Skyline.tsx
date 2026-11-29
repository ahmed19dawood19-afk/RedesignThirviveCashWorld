import { BUF, kk, type Period } from '../model/engine'
import IsoStage, { iso } from '../ui/iso'

/** 12-month skyline: tower height = expected closing cash; windows are lit while the month stays above buffer. */
export default function Skyline({ P, sel, onSel }: { P: Period[]; sel: number; onSel: (i: number) => void }) {
  const max = Math.max(BUF, ...P.map((p) => p.closeExp)) * 1.05
  const hOf = (v: number) => 10 + (120 * Math.max(0, v)) / max
  const zb = 8 + (120 * BUF) / max
  const T = P.map((p, i) => ({ p, i, x: 18 + (i % 4) * 54, y: 16 + Math.floor(i / 4) * 56, h: hOf(p.closeExp) }))
  const K = iso.frame([[0, 0, 0], [230, 0, 0], [0, 190, 0], [230, 190, 0], [18, 16, 140], [180, 16, 140]])
  const { TOP, FRONT, SIDE, box, P: PP } = K
  let s = box(0, 0, 0, 230, 190, 8, 12)
  s += `<g transform="${TOP(0, 0, 8)}"><rect class="ig-d" x="8" y="8" width="214" height="174" rx="8"/></g>`
  const m = T[sel]
  const [hx, hy] = PP(m.x + 16, m.y + 16, 8 + m.h * 0.6)
  s += `<ellipse class="ig-halo on" filter="url(#ig-bloom)" cx="${hx}" cy="${hy}" rx="40" ry="${30 + m.h * 0.3}"/>`
  T.slice()
    .sort((a, b) => a.x + a.y - (b.x + b.y))
    .forEach(({ p, i, x, y, h }) => {
      const lit = p.closeExp >= BUF,
        pk = i === sel
      const win = (cols: number) => {
        let w = ''
        for (let v = 6; v < h - 6; v += 9) for (let c = 0; c < cols; c++) w += `<rect class="ig-win${lit ? ' on' : ''}${pk ? ' hi' : ''}" x="${4 + c * 9}" y="${v}" width="6" height="5"/>`
        return w
      }
      s += `<g class="ig-press${pk ? ' pick' : ''}" data-hit="m${i}"><title>${iso.esc(p.label)} · expected ${kk(p.closeExp)}</title>${box(x, y, 8, 32, 32, h)}`
      s += `<g transform="${FRONT(x, y + 32, 8 + h)}">${win(3)}${zb < 8 + h ? `<line class="ig-buf" x1="0" y1="${h - (zb - 8)}" x2="32" y2="${h - (zb - 8)}"/>` : ''}</g>`
      s += `<g transform="${SIDE(x + 32, y + 32, 8 + h)}">${win(3)}${zb < 8 + h ? `<line class="ig-buf" x1="0" y1="${h - (zb - 8)}" x2="32" y2="${h - (zb - 8)}"/>` : ''}</g>`
      if (p.netExp < 0) s += `<g transform="${TOP(x, y, 8 + h)}"><rect class="ig-warn blink" x="13" y="13" width="6" height="6"/></g>`
      s += `</g><g transform="${TOP(x, y + 34, 8)}"><text class="${pk ? 'ig-scr' : 'ig-lb'}" x="16" y="8" font-size="7" text-anchor="middle">${iso.esc(p.label.split(' ')[0].toUpperCase())}</text></g>`
    })
  const cur = P[sel]
  return (
    <IsoStage
      fig={3}
      name="12-month skyline"
      svg={s}
      viewBox={K.viewBox}
      accent="#22d3ee"
      readout={`${cur.label.toLowerCase()} · ${kk(cur.closeExp)} · net ${cur.netExp < 0 ? '−' : '+'}${kk(Math.abs(cur.netExp))}`}
      hint="click a tower or ← → · lit = above buffer · orange roof = net outflow"
      aria={`Isometric skyline of 12 months. ${cur.label} closes at ${kk(cur.closeExp)} expected. Click a tower to inspect a month.`}
      onHit={(id) => onSel(+id.slice(1))}
      onKey={(e) => {
        if (e.key === 'ArrowRight') return onSel(Math.min(P.length - 1, sel + 1)), true
        if (e.key === 'ArrowLeft') return onSel(Math.max(0, sel - 1)), true
        return false
      }}
    />
  )
}
