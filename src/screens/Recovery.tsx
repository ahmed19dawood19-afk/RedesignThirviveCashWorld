import { useState } from 'react'
import { ranked, simAction, statsNow, useS } from '../model/store'
import { CERT_C, DT, EG } from '../model/engine'
import { Bar, Btn, Chip, InspectorHead, Row, Section, certTone, evTone, type Kpi } from '../ui/kit'
import { ActionCard } from '../ui/fin'
import { PanelTitle, Workspace, goto } from '../ui/shell'

export default function Recovery() {
  const s = useS()
  const b = statsNow()
  const rec = s.items.filter((x) => x.t === 'in' && x.d >= 0 && x.c !== 'off').sort((a, c) => a.d - c.d)
  const R = ranked().filter((r) => r.a.cat !== 'protection')
  const [sel, setSel] = useState(R[0]?.a.id || '')
  const cur = R.find((r) => r.a.id === sel) || R[0]
  const sum = (c: string) => rec.filter((x) => x.c === c).reduce((a, x) => a + x.a, 0)
  const kpis: Kpi[] = [
    { label: 'Committed inflows', value: EG(sum('committed')), sub: 'Counted on Safety path', icon: 'check', tint: '#0d6a50' },
    { label: 'Likely inflows', value: EG(sum('likely')), sub: 'Expected path only', icon: 'trend', tint: '#8a6a10' },
    { label: 'Uncertain', value: EG(sum('uncertain')), sub: 'Not counted', icon: 'alert', tint: '#4a35a8' },
    { label: 'Gap to buffer', value: EG(b.gap), sub: b.bd < 0 ? 'Buffer holds' : 'breach ' + DT(b.bd), icon: 'target', tint: '#8a2a1f' },
    { label: 'Recovery moves', value: R.length, sub: 'Open opportunities', icon: 'recovery', tint: '#1a4fb8' },
  ]
  return (
    <Workspace
      kpis={kpis}
      rightKey={cur?.a.id}
      right={
        cur && (
          <div>
            <InspectorHead eyebrow={'Opportunity · ' + cur.a.cat} title={cur.a.n} sub={cur.a.owner} icon="recovery" />
            <div className="mt-3 flex gap-1.5"><Chip tone={evTone(cur.a.ev)}>{cur.a.ev} evidence</Chip><Chip tone={cur.ok ? 'green' : 'yellow'}>{cur.ok ? 'Clears buffer' : 'Partial'}</Chip></div>
            <Section title={'Closes ' + cur.cl + '% of gap'}><Bar v={Math.min(100, cur.cl)} /></Section>
            <Section title="If executed">
              <Row k="Relief" v={EG(cur.a.rel)} vc="#34e0a0" />
              <Row k="New lowest cash" v={EG(cur.r.mn)} />
              <Row k="Cost" v={cur.a.cost} />
              <Row k="Risk" v={cur.a.risk} />
            </Section>
            <Section title="Preconditions">{cur.a.pre.map((p) => <div key={p} className="text-[11.5px] text-sub">• {p}</div>)}</Section>
            <div className="mt-3 flex gap-2">
              <Btn primary small onClick={() => { simAction(cur.a.id); goto('scen') }}>Simulate</Btn>
              <Btn small onClick={() => goto('actions', cur.a.id)}>Open in Actions</Btn>
            </div>
          </div>
        )
      }
      main={
        <div className="flex h-full flex-col">
          <PanelTitle title="Receivables pipeline" sub="Upcoming inflows by certainty — only committed cash protects the buffer" />
          <div className="scroll min-h-0 flex-1">
            {rec.map((x) => (
              <div key={x.id} className="flex items-center gap-3 border-t border-line2 px-4 py-2 text-[12px]">
                <i className="h-2 w-2 rounded-full" style={{ background: CERT_C[x.c] }} />
                <span className="flex-1">{x.n} <span className="text-mu">· {x.src}</span></span>
                <span className="w-[70px] text-sub">{DT(x.d)}</span>
                <Chip tone={certTone(x.c)}>{x.c}</Chip>
                <b className="w-[110px] text-right text-[#34e0a0]">+{EG(x.a)}</b>
              </div>
            ))}
          </div>
        </div>
      }
      bottomH={210}
      bottom={
        <div className="flex h-full flex-col">
          <PanelTitle title="Ranked recovery opportunities" sub="Deterministic ranking: clears buffer → evidence → relief" />
          <div className="scroll flex flex-1 gap-3 px-4 py-2">
            {R.map((r) => (
              <div key={r.a.id} onClick={() => setSel(r.a.id)} className={'w-[280px] shrink-0 cursor-pointer rounded-[10px] ' + (cur?.a.id === r.a.id ? 'ring-1 ring-[#2f7bff]' : '')}>
                <ActionCard a={r.a} compact />
              </div>
            ))}
          </div>
        </div>
      }
    />
  )
}
