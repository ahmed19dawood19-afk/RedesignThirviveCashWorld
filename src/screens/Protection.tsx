import { useState } from 'react'
import { S, planStale, savePlan, togglePlan, useS } from '../model/store'
import { ACT0, DT, EG, optimize } from '../model/engine'
import { Btn, Chip, InspectorHead, Row, Section, type Kpi } from '../ui/kit'
import { PanelTitle, Workspace } from '../ui/shell'
import ShieldCore from '../iso/ShieldCore'

export default function Protection() {
  const s = useS()
  const [c, setC] = useState({ allowFunding: true, allowSupplier: true, allowDiscretionary: true, maxActions: 3 })
  const res = optimize(s.ACT, s.items, c)
  const [pick, setPick] = useState(0)
  const cur = res[pick] || res[0]
  const name = (id: string) => ACT0.find((a) => a.id === id)?.n || id
  const kpis: Kpi[] = [
    { label: 'Best plan low (13 wk)', value: cur ? EG(cur.s13.mn) : '—', sub: cur?.feasible ? 'Buffer holds 30 days' : 'Not feasible', icon: 'shield', tint: '#0d6a50' },
    { label: 'Moves in plan', value: cur?.ids.length ?? 0, sub: 'max ' + c.maxActions, icon: 'prot', tint: '#1a4fb8' },
    { label: 'Your plan', value: s.plan.ids.length + ' moves', sub: s.plan.saved == null ? 'Not saved' : planStale() ? 'Stale — data changed' : 'Saved', icon: 'file', tint: planStale() ? '#b8581a' : '#4a35a8' },
  ]
  const tog = (k: keyof typeof c) => setC({ ...c, [k]: !c[k] })
  return (
    <Workspace
      kpis={kpis}
      right={
        <div>
          <InspectorHead eyebrow="Protection plan" title="Your selected moves" sub="Saving a plan executes nothing" icon="prot" />
          <div className="mt-3"><ShieldCore /></div>
          <Section title="Selected">
            {s.plan.ids.length === 0 && <p className="text-[11.5px] text-mu">Pick moves from the optimizer results.</p>}
            {s.plan.ids.map((id) => <Row key={id} k={name(id)} v={<button className="text-cy" onClick={() => togglePlan(id)}>Remove</button>} />)}
          </Section>
          <Btn primary className="mt-3" disabled={!s.plan.ids.length} onClick={savePlan}>Save plan</Btn>
          {planStale() && <p className="mt-2 text-[11px] text-[#ff9a52]">Underlying data changed since the plan was saved — re-check before acting.</p>}
          <Section title="Constraints">
            {(['allowFunding', 'allowSupplier', 'allowDiscretionary'] as const).map((k) => (
              <label key={k} className="flex items-center gap-2 py-0.5 text-[11.5px]"><input type="checkbox" checked={c[k]} onChange={() => tog(k)} />{{ allowFunding: 'Allow financing', allowSupplier: 'Allow supplier extension', allowDiscretionary: 'Allow cutting discretionary spend' }[k]}</label>
            ))}
            <label className="mt-1 block text-[11.5px] text-sub">Max moves: {c.maxActions}<input type="range" min={1} max={5} value={c.maxActions} onChange={(e) => setC({ ...c, maxActions: +e.target.value })} className="w-full" /></label>
          </Section>
        </div>
      }
      main={
        <div className="flex h-full flex-col">
          <PanelTitle title="Optimizer · best feasible combinations" sub="Exhaustive search over open moves · feasible first, then highest 13-week low, then lowest cost" />
          <div className="scroll min-h-0 flex-1 space-y-2 p-4">
            {res.map((r, i) => (
              <div key={r.ids.join()} onClick={() => setPick(i)} className={'cursor-pointer rounded-[10px] border p-3 ' + (i === pick ? 'border-[#2f7bff] bg-[#0f2556]' : 'border-line2 bg-[#081633]')}>
                <div className="flex items-center gap-2">
                  <b className="text-[12.5px]">Option {i + 1}</b>
                  <Chip tone={r.feasible ? 'green' : 'red'}>{r.feasible ? 'Feasible' : 'Breach ' + DT(r.s30.bd)}</Chip>
                  <span className="ml-auto text-[11.5px] text-sub">30-day low <b className="text-tx">{EG(r.s30.mn)}</b> · 13-week low <b className="text-tx">{EG(r.s13.mn)}</b></span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {r.ids.length === 0 && <span className="text-[11px] text-mu">Do nothing</span>}
                  {r.ids.map((id) => (
                    <button key={id} onClick={(e) => { e.stopPropagation(); togglePlan(id) }} className={'rounded-md border px-2 py-0.5 text-[11px] ' + (S.plan.ids.includes(id) ? 'border-[#22e0a0] text-[#34e0a0]' : 'border-line text-sub')}>
                      {S.plan.ids.includes(id) ? '✓ ' : '+ '}{name(id)}
                    </button>
                  ))}
                </div>
                <div className="mt-1 text-[10.5px] text-mu">Potential relief {EG(r.relief)} · effort score {r.cost}</div>
              </div>
            ))}
          </div>
        </div>
      }
    />
  )
}
