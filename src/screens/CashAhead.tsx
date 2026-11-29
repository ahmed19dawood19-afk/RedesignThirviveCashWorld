import { useState } from 'react'
import { so, useS } from '../model/store'
import { BUF, EG, MY, PLANS, kk, plan, type Period } from '../model/engine'
import { Chip, InspectorHead, MiniStat, Row, Section, type Kpi } from '../ui/kit'
import { Chart, Legend } from '../ui/fin'
import { PanelTitle, Workspace, goto } from '../ui/shell'
import Skyline from '../iso/Skyline'

const TAG_T = { evidence: 'green', plan: 'yellow', hypothetical: 'violet' } as const

export default function CashAhead() {
  const s = useS()
  const o = so()
  const P = plan(o, s.items, PLANS[1], 12)
  const low = P.reduce((a, p) => (p.closeExp < a.closeExp ? p : a), P[0])
  const neg = P.filter((p) => p.netExp < 0)
  const bigOut = P.flatMap((p) => p.events.filter((e) => e.t === 'out').map((e) => ({ ...e, p }))).sort((a, b) => b.a - a.a)[0]
  const [sel, setSel] = useState(low.i)
  const m = P[sel]
  const kpis: Kpi[] = [
    { label: '12-month low · expected', value: EG(low.closeExp), sub: low.label + ' · safe ' + kk(low.closeSafe), icon: 'trend', tint: low.closeExp < BUF ? '#8a2a1f' : '#0d6a50', onClick: () => setSel(low.i) },
    { label: 'Structurally weak months', value: neg.length + ' of 12', sub: neg.map((p) => p.label.split(' ')[0]).join(', ') || 'None', icon: 'alert', tint: '#b8581a', onClick: () => neg[0] && setSel(neg[0].i) },
    { label: 'Largest commitment', value: bigOut ? EG(bigOut.a) : '—', sub: bigOut ? bigOut.n + ' · ' + bigOut.p.label : '', icon: 'box', tint: '#4a35a8', onClick: () => bigOut && setSel(bigOut.p.i) },
    { label: 'Seasonal swing', value: '×' + Math.min(...P.map((p) => p.season)).toFixed(2) + ' – ×' + Math.max(...P.map((p) => p.season)).toFixed(2), sub: 'Summer dip · Q4 peak', icon: 'sun', tint: '#1a4fb8' },
    { label: 'Cash in 12 months', value: EG(P[11].closeExp), sub: 'Uncertainty ±' + P[11].uncertainty + '%', icon: 'ahead', tint: '#0d6a50' },
  ]
  return (
    <Workspace
      kpis={kpis}
      rightKey={sel}
      right={<MonthDetail m={m} fig={<Skyline P={P} sel={sel} onSel={setSel} />} />}
      main={
        <div className="flex h-full flex-col">
          <PanelTitle
            title="12-month cash planning"
            sub={'Base plan · ' + (o ? 'scenario levers applied (not real)' : 'live baseline') + ' · select a month for causes'}
            right={<Legend items={[{ l: 'Expected cash', col: '#22e0a0' }, { l: 'Safety bound', col: '#22d3ee', dash: true }, { l: 'Uncertainty band', col: '#22e0a0', box: true }, { l: 'In / Out', col: '#ff5a5f', box: true }]} />}
          />
          <div className="min-h-0 flex-1 px-2 pt-2">
            <Chart
              lines={[
                { v: P.map((p) => p.closeExp), col: '#22e0a0', w: 2.6, label: 'Expected', area: true },
                { v: P.map((p) => p.closeSafe), col: '#22d3ee', dash: '5 4', label: 'Safety bound' },
              ]}
              band={{ lo: P.map((p) => p.lo), hi: P.map((p) => p.hi), col: '#22e0a0' }}
              bars={{ up: P.map((p) => p.inExp), dn: P.map((p) => p.out) }}
              buffer={BUF}
              sel={sel}
              onSel={setSel}
              xLabel={(i) => P[i].label}
              zones={[{ from: 0, to: 2, label: 'Evidence · item-level', col: '#22e0a0' }, { from: 3, to: 11, label: 'Plan assumptions', col: '#f5d34a' }]}
              colBg={(i) => (P[i].netExp < 0 ? 'rgba(255,138,61,.07)' : null)}
              markers={[{ i: low.i, label: 'LOW ' + kk(low.closeExp), col: '#ff8a3d', v: low.closeExp }]}
            />
          </div>
        </div>
      }
      bottomH={192}
      bottom={<EventTimeline P={P} sel={sel} onSel={setSel} title="Significant revenue & cost events" />}
    />
  )
}

export function EventTimeline({ P, sel, onSel, title }: { P: Period[]; sel: number; onSel: (i: number) => void; title: string }) {
  return (
    <div className="flex h-full flex-col">
      <PanelTitle title={title} sub="Green = evidence · yellow = plan assumption · violet = hypothetical" />
      <div className="scroll flex min-h-0 flex-1 gap-1.5 px-3 py-2">
        {P.map((p) => (
          <button key={p.i} onClick={() => onSel(p.i)} className={'flex w-[132px] shrink-0 flex-col gap-1 rounded-lg border p-1.5 text-left transition ' + (sel === p.i ? 'border-[#2f7bff] bg-[#12306e]' : 'border-line2 hover:border-line')}>
            <div className="flex items-center justify-between text-[10.5px] font-semibold">
              {p.label}
              <span style={{ color: p.netExp < 0 ? '#ff7a85' : '#34e0a0' }}>
                {p.netExp < 0 ? '−' : '+'}
                {kk(Math.abs(p.netExp))}
              </span>
            </div>
            {p.events
              .filter((e) => !/Recurring revenue|^Payroll$/.test(e.n))
              .slice(0, 3)
              .map((e, i) => (
                <div key={i} className="flex items-center gap-1 truncate text-[10px]">
                  <i className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: e.tag === 'evidence' ? '#22e0a0' : e.tag === 'plan' ? '#f5d34a' : '#c9a4ff' }} />
                  <span className="truncate text-sub">{e.n}</span>
                </div>
              ))}
          </button>
        ))}
      </div>
    </div>
  )
}

function MonthDetail({ m, fig }: { m: Period; fig?: React.ReactNode }) {
  const ins = m.events.filter((e) => e.t === 'in'),
    outs = m.events.filter((e) => e.t === 'out').sort((a, b) => b.a - a.a)
  return (
    <div>
      <InspectorHead eyebrow={'Period ' + (m.i + 1) + ' · ' + (m.src === 'items' ? 'evidence-based' : 'plan assumption')} title={m.label} sub={m.src === 'items' ? 'Built from invoices, bills and schedules' : 'Built from the Base plan assumptions'} icon="cal" tint={m.netExp < 0 ? '#8a2a1f' : '#14306e'} />
      {fig && <div className="mt-3">{fig}</div>}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <MiniStat l="Inflows (expected)" v={'+' + kk(m.inExp)} col="#34e0a0" />
        <MiniStat l="Outflows" v={'−' + kk(m.out)} col="#ff7a85" />
        <MiniStat l="Net" v={(m.netExp < 0 ? '−' : '+') + 'EGP ' + kk(Math.abs(m.netExp))} col={m.netExp < 0 ? '#ff7a85' : '#34e0a0'} />
        <MiniStat l="Closing (expected)" v={EG(m.closeExp)} sub={'±' + m.uncertainty + '%'} />
      </div>
      <Section title="Causes — outflows">
        {outs.map((e, i) => (
          <Row key={i} k={e.n} sub={<Chip tone={TAG_T[e.tag]}>{e.tag}</Chip>} v={'−' + kk(e.a)} vc="#ff7a85" />
        ))}
      </Section>
      <Section title="Causes — inflows">
        {ins.map((e, i) => (
          <Row key={i} k={e.n} sub={<Chip tone={TAG_T[e.tag]}>{e.tag}</Chip>} v={'+' + kk(e.a)} vc="#34e0a0" />
        ))}
      </Section>
      <Section title="Assumptions & uncertainty">
        <Row k="Seasonality factor" v={'×' + m.season.toFixed(2)} />
        <Row k="Safety bound share of revenue" v={m.src === 'items' ? 'Committed items only' : '78% (contract-backed)'} />
        <Row k="Uncertainty band" v={'±' + m.uncertainty + '%'} vc={m.uncertainty > 20 ? '#f5b02e' : undefined} />
        <Row k="Growth (Base plan)" v={PLANS[1].growth + '% / yr'} />
      </Section>
      <div className="mt-3 rounded-lg border border-dashed border-line p-2.5 text-[11px] text-mu">
        {m.src === 'items' ? (
          <>
            Evidence: item-level records.{' '}
            <button className="text-cy" onClick={() => goto('cashnow')}>
              Investigate weeks in Cash Now →
            </button>
          </>
        ) : (
          <>
            Plan assumptions are not forecasts of record. Change them in{' '}
            <button className="text-cy" onClick={() => goto('outlook')}>
              Strategic Outlook
            </button>{' '}
            or test levers in{' '}
            <button className="text-cy" onClick={() => goto('scen')}>
              Scenarios
            </button>
            .
          </>
        )}
      </div>
      <span className="hidden">{MY(0)}</span>
    </div>
  )
}
