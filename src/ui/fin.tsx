import { useMemo, useState, type ReactNode } from 'react'
import { BT, DT, EG, STG, kk, type Act } from '../model/engine'
import { S, adv, ask, item, qaClose, setAP, simAction, useS, play, step, setDay, ranked, statsNow, cash, protect, simbest, why, levelAt } from '../model/store'
import { Bar, Btn, Chip, Icon, LevelChip, evTone, useSize } from './kit'
import { goto } from './shell'

export function ActionCard({ a, compact }: { a: Act; compact?: boolean }) {
  useS()
  const it = item(a.it)
  return (
    <div className="rounded-[10px] border border-line bg-[#0a1636] p-2.5">
      <div className="flex items-start gap-2">
        <b className="flex-1 text-[12px] leading-snug font-semibold">{a.n}</b>
        <Chip tone={evTone(a.ev)}>{a.ev}</Chip>
      </div>
      {!compact && (
        <div className="mt-1.5 flex flex-wrap gap-1">
          {a.res.map((r) => (
            <span key={r} className="rounded-md border border-line px-1.5 py-px text-[10px] text-[#b6c6e6]">
              {r}
            </span>
          ))}
        </div>
      )}
      <div className="mt-2 flex gap-[3px]">
        {STG.map((_, i) => (
          <i key={i} className="h-1 flex-1 rounded" style={{ background: i <= a.s ? (i >= 4 ? '#22e0a0' : '#22d3ee') : '#17294f' }} />
        ))}
      </div>
      <div className="mt-1 flex items-center justify-between text-[10.5px] text-mu">
        <span>
          Stage: <b className="text-sub">{STG[a.s]}</b>
        </span>
        <span>{it.n}</span>
      </div>
      {a.disp ? (
        <div className="mt-2 flex items-center gap-1.5 text-[11px] text-cy">
          <Icon n="truck" s={13} />
          Forklift dispatched — executing…
        </div>
      ) : a.s < 5 ? (
        <div className="mt-2 flex gap-1.5">
          <Btn small primary={a.s === 3 || a.s === 2} className="flex-1" onClick={() => adv(a.id)}>
            {BT[a.s]}
          </Btn>
          {a.s < 4 && (
            <Btn small onClick={() => simAction(a.id)} title="Test in Simulate mode — does not change real cash">
              Simulate
            </Btn>
          )}
        </div>
      ) : (
        <div className="mt-2 flex items-start gap-1.5 text-[11px] text-gr">
          <Icon n="check" s={13} w={2.4} />
          {a.out}
        </div>
      )}
    </div>
  )
}

export interface Line {
  v: number[]
  col: string
  dash?: string
  w?: number
  label?: string
  area?: boolean
}
export function Chart({
  lines,
  band,
  bars,
  buffer,
  sel,
  onSel,
  xLabel,
  tickEvery = 1,
  zones,
  markers,
  pad = { l: 52, r: 14, t: 14, b: 26 },
  className = '',
  yFmt = kk,
  colBg,
  hover = true,
}: {
  lines: Line[]
  band?: { lo: number[]; hi: number[]; col: string }
  bars?: { up: number[]; dn: number[]; dim?: boolean[] }
  buffer?: number
  sel?: number | null
  onSel?: (i: number) => void
  xLabel: (i: number) => string
  tickEvery?: number
  zones?: { from: number; to: number; label: string; col: string }[]
  markers?: { i: number; label: string; col: string; v?: number }[]
  pad?: { l: number; r: number; t: number; b: number }
  className?: string
  yFmt?: (n: number) => string
  colBg?: (i: number) => string | null
  hover?: boolean
}) {
  const [ref, { w, h }] = useSize<HTMLDivElement>()
  const [hv, setHv] = useState<number | null>(null)
  const n = Math.max(...lines.map((l) => l.v.length), bars ? bars.up.length : 0)
  const geo = useMemo(() => {
    const all = [...lines.flatMap((l) => l.v), ...(band ? [...band.lo, ...band.hi] : []), ...(buffer !== undefined ? [buffer] : [])]
    let lo = Math.min(...all),
      hi = Math.max(...all)
    if (bars) {
      const m = Math.max(...bars.up, ...bars.dn)
      lo = Math.min(lo, -m * 0.2)
      hi = Math.max(hi, m)
    }
    const span = hi - lo || 1
    lo -= span * 0.08
    hi += span * 0.08
    return { lo, hi }
  }, [lines, band, bars, buffer])
  const iw = Math.max(1, w - pad.l - pad.r),
    ih = Math.max(1, h - pad.t - pad.b)
  const cw = iw / n
  const X = (i: number) => pad.l + cw * (i + 0.5)
  const Y = (v: number) => pad.t + ih - ((v - geo.lo) / (geo.hi - geo.lo)) * ih
  const path = (v: number[]) => v.map((y, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(y).toFixed(1)).join('')
  const ticks = 4
  const yt = Array.from({ length: ticks + 1 }, (_, i) => geo.lo + ((geo.hi - geo.lo) * i) / ticks)
  const active = hv ?? sel ?? null
  return (
    <div ref={ref} className={'relative h-full w-full ' + className}>
      {w > 0 && (
        <svg width={w} height={h} className="absolute inset-0" onMouseLeave={() => setHv(null)}>
          <defs>
            {lines.map((l, i) => (
              <linearGradient key={i} id={'ga' + i + l.col.slice(1)} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor={l.col} stopOpacity=".28" />
                <stop offset="1" stopColor={l.col} stopOpacity="0" />
              </linearGradient>
            ))}
          </defs>
          {zones?.map((z, i) => (
            <g key={i}>
              <rect x={pad.l + cw * z.from} y={pad.t} width={cw * (z.to - z.from + 1)} height={ih} fill={z.col} opacity=".05" />
              <text x={pad.l + cw * z.from + 6} y={pad.t + 11} fontSize="9.5" fontWeight="700" fill={z.col} opacity=".9" letterSpacing=".06em">
                {z.label.toUpperCase()}
              </text>
              {i > 0 && <line x1={pad.l + cw * z.from} x2={pad.l + cw * z.from} y1={pad.t} y2={pad.t + ih} stroke={z.col} strokeOpacity=".25" strokeDasharray="3 4" />}
            </g>
          ))}
          {colBg && Array.from({ length: n }, (_, i) => { const c = colBg(i); return c ? <rect key={'cb' + i} x={pad.l + cw * i} y={pad.t} width={cw} height={ih} fill={c} /> : null })}
          {yt.map((v, i) => (
            <g key={i}>
              <line x1={pad.l} x2={w - pad.r} y1={Y(v)} y2={Y(v)} stroke="#17306b" strokeOpacity=".55" />
              <text x={pad.l - 8} y={Y(v) + 3} textAnchor="end" fontSize="9.5" fill="#7f93bd">
                {yFmt(v)}
              </text>
            </g>
          ))}
          {geo.lo < 0 && <line x1={pad.l} x2={w - pad.r} y1={Y(0)} y2={Y(0)} stroke="#8ea3cb" strokeOpacity=".4" />}
          {bars &&
            bars.up.map((u, i) => (
              <g key={'b' + i} opacity={bars.dim?.[i] ? 0.45 : 1}>
                <rect x={X(i) - cw * 0.18 - 1} width={cw * 0.18} y={Y(u)} height={Math.max(0, Y(0) - Y(u))} rx="1.5" fill="#22e0a0" opacity=".55" />
                <rect x={X(i) + 1} width={cw * 0.18} y={Y(0)} height={Math.max(0, Y(0) - Y(bars.dn[i]))} rx="1.5" fill="#ff5a5f" opacity=".55" />
              </g>
            ))}
          {band && <path d={path(band.hi) + band.lo.map((y, i) => 'L' + X(band.lo.length - 1 - i).toFixed(1) + ' ' + Y(band.lo[band.lo.length - 1 - i]).toFixed(1)).join('') + 'Z'} fill={band.col} opacity=".12" />}
          {buffer !== undefined && (
            <g>
              <line x1={pad.l} x2={w - pad.r} y1={Y(buffer)} y2={Y(buffer)} stroke="#f5b02e" strokeDasharray="5 4" />
              <text x={w - pad.r - 4} y={Y(buffer) - 4} textAnchor="end" fontSize="9.5" fontWeight="700" fill="#f5b02e">
                SAFETY BUFFER {yFmt(buffer)}
              </text>
            </g>
          )}
          {lines.map((l, i) => (
            <g key={i}>
              {l.area && <path d={path(l.v) + `L${X(l.v.length - 1)} ${pad.t + ih}L${X(0)} ${pad.t + ih}Z`} fill={`url(#ga${i}${l.col.slice(1)})`} />}
              <path d={path(l.v)} fill="none" stroke={l.col} strokeWidth={l.w || 2} strokeDasharray={l.dash} strokeLinejoin="round" />
            </g>
          ))}
          {markers?.map((m, i) => (
            <g key={'m' + i}>
              <line x1={X(m.i)} x2={X(m.i)} y1={pad.t} y2={pad.t + ih} stroke={m.col} strokeOpacity=".55" strokeDasharray="2 3" />
              {m.v !== undefined && <circle cx={X(m.i)} cy={Y(m.v)} r="4.5" fill="#030917" stroke={m.col} strokeWidth="2" />}
              <rect x={X(m.i) - m.label.length * 2.9 - 6} y={pad.t + ih - 18} width={m.label.length * 5.8 + 12} height="15" rx="4" fill={m.col} />
              <text x={X(m.i)} y={pad.t + ih - 7.5} textAnchor="middle" fontSize="9" fontWeight="800" fill="#04101f">
                {m.label}
              </text>
            </g>
          ))}
          {active !== null && active >= 0 && active < n && (
            <g pointerEvents="none">
              <rect x={pad.l + cw * active} y={pad.t} width={cw} height={ih} fill="#2f7bff" opacity={sel === active ? 0.16 : 0.08} />
              {lines.map((l, i) => l.v[active] !== undefined && <circle key={i} cx={X(active)} cy={Y(l.v[active])} r="3.5" fill={l.col} />)}
            </g>
          )}
          {Array.from({ length: n }, (_, i) => (
            <g key={'x' + i}>
              {i % tickEvery === 0 && (
                <text x={X(i)} y={h - 8} textAnchor="middle" fontSize="9.5" fill={sel === i ? '#fff' : '#8ea3cb'} fontWeight={sel === i ? 700 : 400}>
                  {xLabel(i)}
                </text>
              )}
              {(onSel || hover) && <rect x={pad.l + cw * i} y={pad.t} width={cw} height={ih} fill="transparent" style={{ cursor: onSel ? 'pointer' : 'default' }} onMouseEnter={() => setHv(i)} onClick={() => onSel?.(i)} />}
            </g>
          ))}
        </svg>
      )}
      {hv !== null && w > 0 && (
        <div className="pointer-events-none absolute z-10 rounded-lg border border-[#2a56b8] bg-[rgba(7,16,38,.96)] px-2.5 py-1.5 text-[11px] shadow-xl" style={{ left: Math.min(w - 170, Math.max(0, X(hv) + 10)), top: 8 }}>
          <b className="block text-[11px]">{xLabel(hv)}</b>
          {lines.map((l, i) => l.label && (
            <div key={i} className="flex items-center gap-2">
              <i className="h-0.5 w-3" style={{ background: l.col }} />
              <span className="text-mu">{l.label}</span>
              <b className="ml-auto pl-3">{EG(l.v[hv])}</b>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function Legend({ items }: { items: { l: string; col: string; dash?: boolean; box?: boolean }[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[10.5px] text-sub">
      {items.map((i) => (
        <span key={i.l} className="flex items-center gap-1.5">
          {i.box ? <i className="h-2.5 w-2.5 rounded-sm" style={{ background: i.col, opacity: 0.6 }} /> : <i className="h-0 w-4 border-t-2" style={{ borderColor: i.col, borderStyle: i.dash ? 'dashed' : 'solid' }} />}
          {i.l}
        </span>
      ))}
    </div>
  )
}

/** Bottom time control — ported scrubber from the prototype (−14 → +30 days) */
export function TimeControl({ className = '' }: { className?: string }) {
  const s = useS()
  const ticks = [-14, -7, 0, 7, 14, 21, 30]
  const pos = (d: number) => ((d + 14) / 44) * 100
  const ev = s.items.filter((x) => x.d >= -14 && x.d <= 30 && x.c !== 'off')
  return (
    <div className={'flex min-w-0 items-center gap-3 ' + className}>
      <button onClick={play} aria-label={s.playing ? 'Pause' : 'Play'} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[radial-gradient(#3b86ff,#1546c4)] shadow-[0_0_16px_#2f7bffaa]">
        <Icon n={s.playing ? 'pause' : 'play'} s={15} className="text-white" w={2} />
      </button>
      <button onClick={() => step(-1)} aria-label="Back one day" className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-[#1d3a82] bg-[#0a1836]">
        <Icon n="chevL" s={14} />
      </button>
      <div className="relative h-14 min-w-0 flex-1">
        <div className="absolute top-[30px] right-0 left-0 h-[2px] bg-gradient-to-r from-[#1b6b9d] via-[#2f7bff] to-[#2a4a8a]" />
        <div className="absolute top-[24px] h-[14px] rounded bg-[rgba(255,90,95,.18)]" style={{ left: pos(statsNow().bd < 0 ? 99 : statsNow().bd) + '%', right: 0, display: statsNow().bd < 0 ? 'none' : undefined }} title="Below safety buffer (safe path)" />
        {ev.map((x) => (
          <i key={x.id} className="absolute top-[27px] h-2 w-[3px] -translate-x-1/2 rounded-sm" style={{ left: pos(x.d) + '%', background: x.t === 'in' ? '#22e0a0' : '#ff8a45', opacity: x.c === 'committed' ? 0.9 : 0.45 }} title={x.n + ' ' + DT(x.d)} />
        ))}
        {ticks.map((d) => (
          <span key={d} className={'absolute top-[40px] -translate-x-1/2 text-[10px] whitespace-nowrap ' + (d === 0 ? 'font-bold text-white' : 'text-[#9fb0d6]')} style={{ left: pos(d) + '%' }}>
            {DT(d)}
          </span>
        ))}
        <span className="pointer-events-none absolute top-[2px] -translate-x-1/2 rounded-[5px] bg-[#1d63ee] px-2 py-px text-[10.5px] font-bold shadow-[0_0_12px_#2f7bffaa]" style={{ left: pos(0) + '%' }}>
          Now
        </span>
        <span className="pointer-events-none absolute top-[23px] h-4 w-4 -translate-x-1/2 rounded-full bg-cy shadow-[0_0_12px_#22d3ee]" style={{ left: pos(s.day) + '%' }} />
        <span className="pointer-events-none absolute top-[2px] -translate-x-1/2 text-[10.5px] font-bold text-cy" style={{ left: pos(s.day) + '%', display: Math.abs(s.day) < 2.5 ? 'none' : undefined }}>
          {DT(s.day)}
        </span>
        <input type="range" min={-14} max={30} step={0.1} value={s.day} onChange={(e) => setDay(+e.target.value)} aria-label="Time" className="absolute top-[18px] left-0 h-6 w-full cursor-ew-resize opacity-0" />
      </div>
      <button onClick={() => step(1)} aria-label="Forward one day" className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-[#1d3a82] bg-[#0a1836]">
        <Icon n="chevR" s={14} />
      </button>
    </div>
  )
}

/** Thirvive Analyst — ported insights, recommendation and Q&A */
export function Analyst() {
  const s = useS()
  const [q, setQ] = useState('')
  const b = statsNow(),
    R = ranked(),
    best = R[0],
    sB = item('sB'),
    ins: [string, string, string][] = []
  if (item('cA').d > 9) ins.push(['Customer A collection is 14 days late', '+EGP 80K at risk · Evidence: Strong', 'cust'])
  if (sB.d >= s.day) ins.push(['Supplier B concentration', '−EGP 35K · Due in ' + Math.max(0, Math.round(sB.d - s.day)) + ' days', 'supp'])
  if (item('dep').c === 'uncertain') ins.push(['Deposit from new client', 'Uncertain · Missing evidence', 'cust'])
  return (
    <div>
      <div className="flex items-center gap-2.5">
        <span className="h-8 w-8 shrink-0 rounded-full bg-[radial-gradient(circle_at_35%_30%,#8fd6ff,#2f7bff_55%,#1a2f8a)] shadow-[0_0_14px_#2f7bff88]" />
        <div className="flex-1">
          <div className="text-[14px] font-semibold">Thirvive Analyst</div>
          <div className="text-[10.5px] text-mu">Explains deterministic results · never edits records</div>
        </div>
        <label className="flex cursor-pointer items-center gap-1 text-[10.5px] text-mu" title="Autopilot: prepares actions, you approve, forklifts dispatch">
          <input type="checkbox" checked={s.AP} onChange={(e) => setAP(e.target.checked)} className="m-0" />
          Auto
        </label>
      </div>
      {s.qa ? (
        <div className="mt-3">
          <div className="mb-1 text-[11px] text-mu">“{s.qa.q}”</div>
          <div className="text-[12px] leading-relaxed">{s.qa.a}</div>
          <div className="mt-2 font-mono text-[10.5px] leading-relaxed text-[#7fe3c4]">
            {s.qa.t.map((t) => (
              <div key={t}>✓ {t}</div>
            ))}
          </div>
          <Btn small className="mt-3 w-full" onClick={qaClose} icon="chevL">
            Back to insights
          </Btn>
        </div>
      ) : (
        <>
          <p className="mt-3 text-[12px] leading-snug text-[#e3ecff]">
            I found {ins.length} key pressure drivers and {R.length ? 1 : 0} recovery opportunity for your business.
          </p>
          <div className="mt-2.5 eyebrow">Top insights</div>
          {ins.length ? ins.map((t, i) => (
            <button key={i} onClick={() => { S.sel = t[2] as typeof S.sel; S.focusKey = t[2]; S.focus++; goto('world') }} className="flex w-full gap-2.5 border-b border-line2 py-2 text-left last:border-0 hover:bg-[#0c1a3c]">
              <b className={'mt-0.5 grid h-[19px] w-[19px] shrink-0 place-items-center rounded-full border text-[10px] ' + (i === 2 ? 'border-[#a8641d] bg-[#4a2c0d] text-[#ffa94a]' : 'border-[#1d8a68] bg-[#0d4a38] text-[#34e0a0]')}>{i + 1}</b>
              <span className="text-[12px]">
                {t[0]}
                <small className="mt-0.5 block text-[10.5px] text-[#aebce0]">{t[1]}</small>
              </span>
            </button>
          )) : <div className="py-2 text-[12px] text-mu">No pressure drivers detected.</div>}
          <div className="mt-3 eyebrow">Recommended action</div>
          {best ? (
            <>
              <div className="mt-1.5 flex gap-2.5 rounded-[10px] border border-[#1d7a5c] bg-gradient-to-b from-[#0b2d2f] to-[#091f2f] p-2.5">
                <Icon n="bolt" s={18} className="mt-0.5 text-gr" />
                <div>
                  <b className="block text-[12px] font-semibold">{best.a.n}</b>
                  <small className="mt-0.5 block text-[10.5px] text-[#cfe0ff]">
                    Potential relief <b className="text-white">+EGP {kk(best.a.rel)}</b> · closes {best.cl}% of gap
                  </small>
                  <small className="block text-[10.5px] text-[#cfe0ff]">
                    {best.a.res[1]} · {best.a.res[2]}
                  </small>
                </div>
              </div>
              <div className="mt-2 flex gap-2">
                <Btn primary small className="flex-1" onClick={simbest}>
                  Simulate
                </Btn>
                <Btn small className="flex-1" onClick={why}>
                  Show why
                </Btn>
              </div>
            </>
          ) : (
            <div className="mt-1.5 text-[12px] text-gr">All recovery actions executed.</div>
          )}
        </>
      )}
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          ask(q)
          setQ('')
        }}
      >
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask Thirvive… e.g. what if Customer A pays 10 days late" aria-label="Ask Thirvive" className="h-9 min-w-0 flex-1 rounded-[9px] border border-line bg-[#08142d] px-3 text-[11.5px] outline-none focus:border-[#2f7bff]" />
        <button aria-label="Send" className="grid h-9 w-9 place-items-center rounded-[9px] border border-line bg-[#0a1836] hover:border-[#2f7bff]">
          <Icon n="send" s={14} />
        </button>
      </form>
    </div>
  )
}

/** Current Objective — ported from the prototype */
export function Objective() {
  const s = useS()
  const b = statsNow()
  const dn: [string, boolean, string][] = [
    ['Payroll covered', cash(5) >= 0, 'y'],
    ['Rent covered', cash(12) >= 0, 'y'],
    ['Customer collection gap', s.ACT[0].s >= 4, 'w'],
    ['Supplier concentration', s.ACT[1].s >= 4 || b.bd < 0, 'w'],
    ['Recovery action pending', s.ACT.some((a) => a.s >= 4), 'n'],
  ]
  const ex = s.ACT.filter((a) => a.s >= 4).length,
    pc = Math.min(100, 80 + (b.bd < 0 ? 10 : 0) + ex * 5)
  return (
    <div>
      <div className="flex items-center gap-2.5">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-[#0d4a38]">
          <Icon n="target" s={17} className="text-gr" />
        </span>
        <div className="text-[14px] font-semibold">Current Objective</div>
        <span className="ml-auto"><LevelChip l={levelAt(0, null)} /></span>
      </div>
      <p className="mt-2 text-[12px] text-[#cfdcff]">Keep cash above your safety buffer for the next 30 days.</p>
      <div className="mt-2 flex items-center gap-2.5">
        <Bar v={pc} />
        <span className="text-[11px]">{pc}%</span>
      </div>
      <div className="mt-2">
        {dn.map((d) => (
          <div key={d[0]} className="flex h-6 items-center gap-2.5 text-[12px]">
            <i className={'grid h-4 w-4 place-items-center rounded-full text-[9px] font-extrabold not-italic ' + (d[1] ? 'bg-gr text-[#04140f]' : d[2] === 'w' ? 'bg-am text-[#1a1000]' : 'border-[1.5px] border-[#9fb0d6]')}>{d[1] ? '✓' : d[2] === 'w' ? '!' : ''}</i>
            {d[0]}
          </div>
        ))}
      </div>
      <div className="mt-2.5 flex items-center gap-2.5 rounded-[9px] border border-[#7a2a2a] bg-gradient-to-b from-[#3a1517] to-[#2a0f16] px-3 py-2 text-[12px] text-[#ffb0a0]">
        <Icon n="alert" s={20} className="text-rd" />
        <div>
          Projected buffer breach
          <b className="block text-[14px] font-semibold text-[#ffd5cb]">{b.bd < 0 ? 'None in 30 days' : 'in ' + b.bd + ' days · ' + DT(b.bd)}</b>
        </div>
      </div>
      <Btn primary className="mt-2.5 w-full" onClick={protect} icon="shield">
        Protect Cash
      </Btn>
    </div>
  )
}

export function Empty2({ icon, children }: { icon: string; children: ReactNode }) {
  return (
    <div className="grid h-full place-items-center p-6 text-center text-[12px] text-mu">
      <div>
        <Icon n={icon} s={28} className="mx-auto mb-2 text-[#2f5aa8]" />
        {children}
      </div>
    </div>
  )
}
export const sign = (t: 'in' | 'out') => (t === 'in' ? '+' : '−')
export const amtC = (t: 'in' | 'out') => (t === 'in' ? '#34e0a0' : '#ff7a85')
export { EG }
