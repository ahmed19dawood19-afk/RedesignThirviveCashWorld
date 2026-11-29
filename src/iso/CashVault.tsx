import { useState } from 'react'
import { BUF, DT, kk, type Week } from '../model/engine'
import IsoStage, { iso } from '../ui/iso'

/** Cash Reservoir: tank level = closing cash of the selected week; pads pick the week; tank toggles Safety/Expected. */
export default function CashVault({ W, sel, onSel }: { W: Week[]; sel: number; onSel: (w: number) => void }) {
  const [exp, setExp] = useState(false)
  const wk = W[sel]
  const v = exp ? wk.closeExp : wk.closeSafe
  const max = Math.max(BUF, ...W.flatMap((w) => [w.open, w.closeSafe, w.closeExp])) * 1.08
  const lvl = Math.max(0, Math.min(1, v / max))
  const accent = v < 0 ? '#ff4d5a' : v < BUF ? '#ff8a3d' : '#22e0a0'
  const inflow = (exp ? wk.inE : wk.inC) > 0
  const outflow = wk.out > 0

  const K = iso.frame([[0, 0, 0], [240, 0, 0], [0, 180, 0], [240, 180, 0], [10, 100, 172], [180, 40, 160], [115, 100, 172]])
  const { TOP, FRONT, SIDE, box, path, P } = K
  let s = box(0, 0, 0, 240, 180, 8, 12)
  s += `<g transform="${TOP(0, 0, 8)}"><rect class="ig-d" x="8" y="8" width="224" height="164" rx="8"/>${[[16, 16], [224, 16], [16, 164], [224, 164]].map(([x, y]) => `<circle class="ig-d" cx="${x}" cy="${y}" r="2.6"/>`).join('')}</g>`
  // light spilling behind the lit window
  const [hx, hy] = P(125, 130, 70)
  s += `<ellipse class="ig-halo on" filter="url(#ig-bloom)" cx="${hx}" cy="${hy}" rx="78" ry="64"/>`

  // tank body (pressable: toggles path)
  const fh = 120 * lvl,
    yb = 130 - (120 * BUF) / max
  s += `<g class="ig-press" data-hit="tank"><title>Toggle Safety / Expected path</title>${box(70, 40, 8, 110, 90, 140)}`
  s += `<g transform="${FRONT(70, 130, 148)}">`
  s += `<rect class="ig-gl on" x="10" y="10" width="90" height="120" rx="3"/>`
  s += iso.slits(22, 118, 12, 10, 15, false)
  s += `<rect class="ig-fill" filter="url(#ig-soft)" x="11" y="${130 - fh}" width="88" height="${fh}"/>`
  s += `<line class="ig-surf" filter="url(#ig-glow)" x1="11" y1="${130 - fh}" x2="99" y2="${130 - fh}"/>`
  s += `<line class="ig-buf" x1="10" y1="${yb}" x2="100" y2="${yb}"/><text class="ig-lb" x="96" y="${yb - 3}" font-size="6" text-anchor="end">BUFFER ${kk(BUF)}</text>`
  for (let u = 8; u <= 104; u += 16) s += `<circle class="ig-d" cx="${u}" cy="5" r="1.4"/><circle class="ig-d" cx="${u}" cy="135" r="1.4"/>`
  s += `</g>`
  s += `<g transform="${SIDE(180, 130, 148)}">`
  s += `<rect class="ig-gl on" x="10" y="12" width="70" height="30" rx="3"/>`
  s += `<text class="ig-scr" filter="url(#ig-soft)" x="45" y="33" font-size="14" text-anchor="middle">${iso.esc(kk(v))}</text>`
  s += `<text class="ig-lb" x="45" y="53" font-size="6.5" text-anchor="middle">${exp ? 'EXPECTED' : 'SAFETY'} · W${sel + 1}</text>`
  const a = (-120 + 240 * lvl) * (Math.PI / 180)
  s += `<circle class="ig-f ig-r" cx="45" cy="84" r="17"/><circle class="ig-d" cx="45" cy="84" r="12"/>`
  s += `<line class="ig-needle" filter="url(#ig-soft)" x1="45" y1="84" x2="${45 + 14 * Math.sin(a)}" y2="${84 - 14 * Math.cos(a)}"/>`
  s += iso.slits(16, 74, 6, 112, 130)
  s += `</g></g>`
  // lid + valve
  s += box(98, 62, 148, 54, 46, 5)
  s += `<g transform="${TOP(125, 85, 153)}"><circle class="ig-d" r="15"/><circle class="ig-d" r="4"/>${[0, 60, 120].map((d) => `<line class="ig-d" x1="${-15 * Math.cos((d * Math.PI) / 180)}" y1="${-15 * Math.sin((d * Math.PI) / 180)}" x2="${15 * Math.cos((d * Math.PI) / 180)}" y2="${15 * Math.sin((d * Math.PI) / 180)}"/>`).join('')}</g>`
  // inflow (collections) riser over the lid, outflow (payments) to the drain
  s += box(2, 92, 8, 16, 16, 8)
  s += iso.pipe(path([[10, 100, 16], [10, 100, 166], [118, 100, 166], [118, 100, 156]]), inflow, 0)
  s += box(212, 88, 8, 24, 24, 10)
  s += iso.pipe(path([[180, 100, 32], [224, 100, 32], [224, 100, 18]]), outflow, 0.2, 1.3)
  // week pads
  W.forEach((w, i) => {
    const x = 14 + i * 16.6
    s += `<g class="ig-press${i === sel ? ' latched' : ''}" data-hit="w${i}"><title>Week ${i + 1} · ${DT(w.from)} – ${DT(w.to)}</title>${box(x, 148, 8, 12, 14, 4)}`
    if (w.breach) s += `<g transform="${TOP(x, 148, 12)}"><rect class="ig-warn" x="4" y="5" width="4" height="4"/></g>`
    s += `</g><g transform="${TOP(x, 164, 8)}"><text class="ig-lb${i === sel ? ' ig-scr' : ''}" x="6" y="9" font-size="6" text-anchor="middle">${i + 1}</text></g>`
  })

  const key = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') return onSel(Math.min(W.length - 1, sel + 1)), true
    if (e.key === 'ArrowLeft') return onSel(Math.max(0, sel - 1)), true
    if (e.key === ' ' || e.key === 'Enter') return setExp((x) => !x), true
    return false
  }
  return (
    <IsoStage
      fig={1}
      name="Cash reservoir"
      svg={s}
      viewBox={K.viewBox}
      accent={accent}
      readout={`w${sel + 1} · ${DT(wk.to)} · ${exp ? 'expected' : 'safety'} ${kk(v)}${v < BUF ? ' · below buffer' : ''}`}
      hint="click tank: safety / expected · pads or ← → pick a week"
      aria={`Isometric cash reservoir. Week ${sel + 1} closes at ${kk(v)} on the ${exp ? 'expected' : 'safety'} path. Click the tank to switch path, click a pad to choose a week.`}
      onHit={(id) => (id === 'tank' ? setExp((x) => !x) : id[0] === 'w' && onSel(+id.slice(1)))}
      onKey={key}
    />
  )
}
