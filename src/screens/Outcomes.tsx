import { useState } from 'react'
import { useS } from '../model/store'
import { DT, EG, PAST } from '../model/engine'
import { Chip, InspectorHead, Row, Section, Stepper, type Kpi } from '../ui/kit'
import { PanelTitle, Workspace } from '../ui/shell'

export default function Outcomes() {
  const s = useS()
  const live = s.ACT.filter((a) => a.s >= 4).map((a) => ({ id: a.id, n: a.n, plan: a.res[0], expected: a.rel, realized: a.s === 5 ? a.rel : 0, note: a.s === 5 ? a.out : 'Executed — awaiting outcome record', steps: [], expDay: 0, actDay: 0, live: true }))
  const all = [...live, ...PAST.map((p) => ({ ...p, live: false }))]
  const [sel, setSel] = useState(all[0]?.id)
  const cur = all.find((x) => x.id === sel) || all[0]
  const exp = all.reduce((a, x) => a + x.expected, 0)
  const real = all.reduce((a, x) => a + x.realized, 0)
  const kpis: Kpi[] = [
    { label: 'Decisions tracked', value: all.length, sub: live.length + ' from this session', icon: 'outc', tint: '#1a4fb8' },
    { label: 'Expected value', value: EG(exp), sub: 'At approval time', icon: 'target', tint: '#4a35a8' },
    { label: 'Verified value', value: EG(real), sub: 'Matched to source records', icon: 'check', tint: '#0d6a50' },
    { label: 'Realization', value: exp ? Math.round((real / exp) * 100) + '%' : '—', sub: 'verified ÷ expected', icon: 'trend', tint: '#b8581a' },
  ]
  return (
    <Workspace
      kpis={kpis}
      rightKey={cur?.id}
      right={
        cur && (
          <div>
            <InspectorHead eyebrow="Outcome" title={cur.n} sub={cur.plan} icon="outc" />
            <Section title="Expected vs verified">
              <Row k="Expected" v={EG(cur.expected)} />
              <Row k="Verified" v={EG(cur.realized)} vc={cur.realized >= cur.expected ? '#34e0a0' : '#ff9a52'} />
              <Row k="Variance" v={EG(cur.realized - cur.expected)} />
            </Section>
            <p className="mt-3 text-[12px] text-sub">{cur.note}</p>
            {cur.steps.length > 0 && <Section title="Timeline"><Stepper steps={cur.steps.map((x) => ({ l: x.s, s: DT(x.d) }))} at={cur.steps.length - 1} /></Section>}
          </div>
        )
      }
      main={
        <div className="flex h-full flex-col">
          <PanelTitle title="Decision outcomes" sub="Approved actions become verified outcomes only when matched to source evidence" />
          <div className="scroll min-h-0 flex-1">
            {all.map((x) => {
              const st = x.realized === 0 ? 'Pending' : x.realized >= x.expected ? 'Verified' : 'Discrepancy'
              return (
                <button key={x.id} onClick={() => setSel(x.id)} className={'flex w-full items-center gap-3 border-t border-line2 px-4 py-2.5 text-left text-[12px] hover:bg-[#0c1a3c] ' + (cur?.id === x.id ? 'bg-[#12306e]' : '')}>
                  <span className="flex-1">{x.n}<div className="text-[10.5px] text-mu">{x.plan}</div></span>
                  <span className="w-[110px] text-right text-sub">{EG(x.expected)}</span>
                  <span className="w-[110px] text-right">{EG(x.realized)}</span>
                  <Chip tone={st === 'Verified' ? 'green' : st === 'Pending' ? 'yellow' : 'orange'}>{st}</Chip>
                </button>
              )
            })}
          </div>
        </div>
      }
    />
  )
}
