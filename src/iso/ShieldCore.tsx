import { useS, togglePlan } from '../model/store'
import { DT, H13, SIM0, kk, stats } from '../model/engine'
import IsoStage, { iso } from '../ui/iso'

/** Shield Core: one pylon per open move; latched pylons are in your plan and feed the core. The shield closes when the plan holds the buffer for 30 days. */
export default function ShieldCore() {
  const s = useS()
  const open = s.ACT.filter((a) => a.s < 4)
  const ids = s.plan.ids
  const o = { ...SIM0(), rec: ids }
  const r = stats(o, s.items),
    r13 = stats(o, s.items, H13),
    base = stats(null, s.items)
  const up = r.bd < 0
  const cover = up ? 1 : base.gap ? Math.max(0, Math.min(1, (r.mn - base.mn) / base.gap)) : 0
  const accent = up ? '#22e0a0' : ids.length ? '#22d3ee' : '#ff8a3d'
  const maxRel = Math.max(...open.map((a) => a.rel), 1)

  const R = 82,
    cx = 120,
    cy = 120
  const py = open.map((a, i) => {
    const t = -Math.PI * 0.75 + (i / open.length) * Math.PI * 2
    const h = 22 + 48 * (a.rel / maxRel)
    return { a, i, x: cx + R * Math.cos(t) - 9, y: cy + R * Math.sin(t) - 9, h, on: ids.includes(a.id) }
  })
  const K = iso.frame([[0, 0, 0], [240, 0, 0], [0, 240, 0], [240, 240, 0], [0, 0, 90], [120, 120, 112]])
  const { TOP, FRONT, SIDE, box, P } = K
  let sv = box(0, 0, 0, 240, 240, 8, 14)
  sv += `<g transform="${TOP(0, 0, 8)}"><rect class="ig-d" x="10" y="10" width="220" height="220" rx="10"/>`
  sv += `<circle class="ig-d" cx="${cx}" cy="${cy}" r="104"/>`
  sv += `<circle class="ig-wire on" filter="url(#ig-glow)" pathLength="100" stroke-dasharray="${(cover * 100).toFixed(1)} 100" transform="rotate(-90 ${cx} ${cy})" cx="${cx}" cy="${cy}" r="104"/>`
  // conduits from pylons to the core
  py.forEach((p, i) => {
    const d = `M${p.x + 9} ${p.y + 9}L${cx} ${cy}`
    sv += `<path class="ig-pipe" d="${d}"/><path class="ig-pipe-in" d="${d}"/>`
    if (p.on) sv += `<path class="ig-wire on" d="${d}"/><path class="ig-flow" pathLength="1000" d="${d}" style="animation-delay:${i * 0.23}s"/>`
  })
  sv += `</g>`
  const [hx, hy] = P(cx, cy, 96)
  if (ids.length) sv += `<ellipse class="ig-halo on" filter="url(#ig-bloom)" cx="${hx}" cy="${hy}" rx="${up ? 92 : 46}" ry="${up ? 60 : 34}"/>`

  type Part = { k: number; svg: string }
  const parts: Part[] = py.map((p) => ({
    k: p.x + p.y,
    svg:
      `<g class="ig-press${p.on ? ' latched' : ''}" data-hit="${p.a.id}"><title>${iso.esc(p.a.n)} · relief ${kk(p.a.rel)}</title>${box(p.x, p.y, 8, 18, 18, p.h)}` +
      `<g transform="${FRONT(p.x, p.y + 18, 8 + p.h)}"><text class="ig-lb" x="9" y="12" font-size="8" text-anchor="middle">${p.i + 1}</text>${iso.slits(4, 14, 3.3, 18, p.h - 4)}</g>` +
      `<g transform="${TOP(p.x, p.y, 8 + p.h)}"><circle class="ig-led${p.on ? ' on' : ''}" cx="9" cy="9" r="3.2"/></g></g>`,
  }))
  // core: base, collar, emitter
  let core = box(95, 95, 8, 50, 50, 46) + box(103, 103, 54, 34, 34, 10) + box(110, 110, 64, 20, 20, 22)
  core += `<g transform="${FRONT(95, 145, 54)}"><rect class="ig-gl${ids.length ? ' on' : ''}" x="6" y="8" width="38" height="20" rx="2"/><text class="${ids.length ? 'ig-scr' : 'ig-lb'}" x="25" y="22.5" font-size="10" text-anchor="middle">${ids.length}/${open.length}</text>${iso.slits(10, 40, 5, 34, 42)}</g>`
  core += `<g transform="${SIDE(145, 145, 54)}"><rect class="ig-gl${ids.length ? ' on' : ''}" x="6" y="8" width="38" height="20" rx="2"/><text class="${ids.length ? 'ig-scr' : 'ig-lb'}" x="25" y="22" font-size="8.5" text-anchor="middle">${iso.esc(kk(r.mn))}</text><circle class="ig-led${up ? ' on' : ' warn'}" cx="25" cy="38" r="2.6"/></g>`
  core += `<g transform="${TOP(110, 110, 86)}"><rect class="ig-gl${ids.length ? ' on' : ''}" ${ids.length ? 'filter="url(#ig-glow)"' : ''} x="3" y="3" width="14" height="14" rx="2"/></g>`
  parts.push({ k: 240, svg: core })
  parts.sort((a, b) => a.k - b.k).forEach((p) => (sv += p.svg))
  // upper shield ring
  sv += `<g transform="${TOP(0, 0, 70)}"><circle class="ig-shield${up ? ' on' : ''}" ${up ? 'filter="url(#ig-soft)"' : ''} cx="${cx}" cy="${cy}" r="104"/></g>`

  return (
    <div>
      <IsoStage
        fig={2}
        name="Shield core"
        svg={sv}
        viewBox={K.viewBox}
        accent={accent}
        readout={`${ids.length} moves · low ${kk(r.mn)} · ${up ? 'shield up' : 'breach ' + DT(r.bd)}`}
        hint="click a pylon (or 1–9) to add or remove a move"
        aria={`Isometric shield core with ${open.length} pylons, ${ids.length} in your plan. ${up ? 'The buffer holds for 30 days.' : 'Buffer breach on ' + DT(r.bd) + '.'} Click a pylon to toggle a move.`}
        onHit={(id) => togglePlan(id)}
        onKey={(e) => {
          const n = +e.key
          if (n >= 1 && n <= open.length) return togglePlan(open[n - 1].id), true
          return false
        }}
      />
      <ol className="mt-1 space-y-0.5 px-1 text-[11px]">
        {open.map((a, i) => (
          <li key={a.id}>
            <button onClick={() => togglePlan(a.id)} className={'flex w-full items-center gap-2 rounded px-1 py-0.5 text-left hover:bg-[#0c1a3c] ' + (ids.includes(a.id) ? 'text-tx' : 'text-mu')}>
              <b className="w-3 font-mono" style={ids.includes(a.id) ? { color: accent } : undefined}>{i + 1}</b>
              <span className="flex-1 truncate">{a.n}</span>
              <span className="font-mono text-[10px]">{kk(a.rel)}</span>
            </button>
          </li>
        ))}
      </ol>
      <p className="mt-1 px-1 text-[10.5px] text-dim">13-week low with this plan: {kk(r13.mn)} · ring = share of the 30-day gap closed</p>
    </div>
  )
}
