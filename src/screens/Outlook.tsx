import { useState } from 'react'
import { S, setFund, useS } from '../model/store'
import { BUF, EG, FUND_STAGES, PLANS, kk, plan, type PlanParams } from '../model/engine'
import { Btn, Chip, InspectorHead, MiniStat, Row, Section, Seg, type Kpi } from '../ui/kit'
import { Chart, Legend } from '../ui/fin'
import { PanelTitle, Workspace } from '../ui/shell'
import { EventTimeline } from './CashAhead'

const COL: Record<string, string> = { cons: '#8ea3cb', base: '#22e0a0', grow: '#8b5cf6' }

export default function Outlook() {
  const s = useS()
  const [plans, setPlans] = useState<PlanParams[]>(() => PLANS.map((p) => ({ ...p, expand: [...p.expand] })))
  const [selId, setSelId] = useState('base')
  const [m, setM] = useState(11)
  const p = plans.find((q) => q.id === selId)!
  const R = plans.map((q) => ({ q, P: plan(null, s.items, q, 36) }))
  const cur = R.find((r) => r.q.id === selId)!.P
  const low = cur.reduce((a, x) => (x.closeExp < a.closeExp ? x : a), cur[0])
  const below = cur.filter((x) => x.closeExp < BUF).length
  const edit = (patch: Partial<PlanParams>) => setPlans(plans.map((q) => (q.id === selId ? { ...q, ...patch } : q)))
  const capex = p.expand.length * 140000
  const kpis: Kpi[] = [
    { label: 'Cash in 36 months', value: EG(cur[35].closeExp), sub: p.name + ' · hypothetical', icon: 'outlook', tint: '#4a35a8' },
    { label: 'Lowest point', value: EG(low.closeExp), sub: low.label, icon: 'trend', tint: low.closeExp < BUF ? '#8a2a1f' : '#0d6a50', onClick: () => setM(low.i) },
    { label: 'Months below buffer', value: below + ' / 36', sub: 'Expected path', icon: 'alert', tint: '#b8581a' },
    { label: 'Peak funding need', value: low.closeExp < BUF ? EG(BUF - low.closeExp) : 'None', sub: 'To hold the EGP 150K buffer', icon: 'bank', tint: '#1a4fb8' },
    { label: 'Capex & hiring', value: EG(capex), sub: p.expand.length + ' branch' + (p.expand.length === 1 ? '' : 'es') + ' · ' + p.hires + ' hires', icon: 'box', tint: '#0d6a50' },
  ]
  return (
    <Workspace
      kpis={kpis}
      rightKey={selId}
      right={
        <div>
          <InspectorHead eyebrow="Planning scenario · assumption-driven" title={p.name} sub="Hypothetical — not a forecast of record" icon="outlook" tint={COL[p.id] + '66'} />
          <Section title="Scenario">
            <Seg size="sm" value={selId} onChange={setSelId} options={plans.map((q) => ({ v: q.id, l: q.name }))} />
          </Section>
          <Section title="Growth assumption">
            <label className="block text-[11px] text-mu">
              <span className="flex justify-between">
                Annual revenue growth <b className="text-tx">{p.growth}%</b>
              </span>
              <input type="range" min={-10} max={40} value={p.growth} onChange={(e) => edit({ growth: +e.target.value })} className="w-full" />
            </label>
            <label className="mt-2 block text-[11px] text-mu">
              <span className="flex justify-between">
                Additional hires from month 7 <b className="text-tx">{p.hires}</b>
              </span>
              <input type="range" min={0} max={6} value={p.hires} onChange={(e) => edit({ hires: +e.target.value })} className="w-full" />
            </label>
          </Section>
          <Section title="Expansion (EGP 140K capex each)">
            <div className="flex flex-wrap gap-1.5">
              {[6, 12, 18, 24].map((mo) => {
                const on = p.expand.includes(mo)
                return (
                  <button key={mo} onClick={() => edit({ expand: on ? p.expand.filter((x) => x !== mo) : [...p.expand, mo].sort((a, b) => a - b) })} className={'rounded-md border px-2 py-1 text-[11px] ' + (on ? 'border-[#8b5cf6] bg-[rgba(139,92,246,.2)] text-white' : 'border-line text-mu hover:text-tx')}>
                    Branch · {cur[mo].label}
                  </button>
                )
              })}
            </div>
          </Section>
          <Section title="Funding alternative">
            <Seg size="sm" value={p.funding} onChange={(v) => edit({ funding: v })} options={[{ v: 'none', l: 'None' }, { v: 'facility', l: 'Facility 50K' }, { v: 'loan', l: 'Term loan 400K' }]} />
            <div className="mt-2 text-[10.5px] text-mu">{p.funding === 'loan' ? 'Drawdown month 6, repaid EGP 14.5K/month. Financing is not revenue.' : p.funding === 'facility' ? 'Draws EGP 50K whenever the path would cross the buffer. Interest EGP 1.1K/month.' : 'No external funding assumed.'}</div>
          </Section>
          <Section title="Funding status · CIB facility">
            <div className="flex gap-1">
              {FUND_STAGES.map((f, i) => (
                <button key={f} onClick={() => setFund(i)} className={'flex-1 rounded-md border px-1 py-1 text-[9.5px] font-semibold ' + (i <= s.fund ? 'border-[#2f7bff] bg-[#12306e] text-white' : 'border-line2 text-mu')}>
                  {f}
                </button>
              ))}
            </div>
            <div className="mt-1.5 text-[10.5px] text-mu">Approved funding is not cash received. Cash Now counts the facility only once it is drawn.</div>
          </Section>
          <Section title="Compare scenarios · 36 months">
            {R.map(({ q, P }) => {
              const lo = Math.min(...P.map((x) => x.closeExp))
              return <Row key={q.id} k={<span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full" style={{ background: COL[q.id] }} />{q.name}</span>} sub={'low ' + kk(lo) + ' · growth ' + q.growth + '%'} v={EG(P[35].closeExp)} />
            })}
          </Section>
          <Btn small className="mt-3 w-full" onClick={() => { setPlans(PLANS.map((q) => ({ ...q, expand: [...q.expand] }))); S.focus += 0 }}>
            Reset assumptions
          </Btn>
        </div>
      }
      main={
        <div className="flex h-full flex-col">
          <PanelTitle
            title="24–36 month strategic planning"
            sub="Months 1–3 forecast from evidence · 4–12 plan · 13–36 hypothetical planning"
            right={<Legend items={R.map(({ q }) => ({ l: q.name, col: COL[q.id], dash: q.id !== selId }))} />}
          />
          <div className="min-h-0 flex-1 px-2 pt-2">
            <Chart
              lines={R.map(({ q, P }) => ({ v: P.map((x) => x.closeExp), col: COL[q.id], w: q.id === selId ? 2.8 : 1.4, dash: q.id === selId ? undefined : '4 4', label: q.name, area: q.id === selId }))}
              band={{ lo: cur.map((x) => x.lo), hi: cur.map((x) => x.hi), col: COL[selId] }}
              buffer={BUF}
              sel={m}
              onSel={setM}
              tickEvery={3}
              xLabel={(i) => cur[i].label}
              zones={[{ from: 0, to: 2, label: 'Forecast', col: '#22e0a0' }, { from: 3, to: 11, label: 'Plan', col: '#f5d34a' }, { from: 12, to: 35, label: 'Hypothetical planning', col: '#c9a4ff' }]}
              markers={p.expand.map((e) => ({ i: e, label: 'BRANCH', col: '#8b5cf6' })).concat(p.funding === 'loan' ? [{ i: 5, label: 'LOAN', col: '#22d3ee' }] : [])}
            />
          </div>
          <div className="grid shrink-0 grid-cols-4 gap-2 border-t border-line2 px-4 py-2.5">
            <MiniStat l={'Selected · ' + cur[m].label} v={EG(cur[m].closeExp)} sub={cur[m].src} />
            <MiniStat l="Net this month" v={(cur[m].netExp < 0 ? '−' : '+') + kk(Math.abs(cur[m].netExp))} col={cur[m].netExp < 0 ? '#ff7a85' : '#34e0a0'} />
            <MiniStat l="Revenue assumption" v={'+' + kk(cur[m].inExp)} />
            <MiniStat l="Classification" v={<Chip tone={cur[m].src === 'items' ? 'green' : cur[m].src === 'plan' ? 'yellow' : 'violet'}>{cur[m].src === 'items' ? 'Forecast' : cur[m].src === 'plan' ? 'Plan assumption' : 'Hypothetical'}</Chip>} />
          </div>
        </div>
      }
      bottomH={176}
      bottom={<EventTimeline P={cur} sel={m} onSel={setM} title={'Planning timeline · ' + p.name} />}
    />
  )
}
