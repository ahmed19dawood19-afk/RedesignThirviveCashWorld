import { useState } from 'react'
import { audit, emit, evidence, toast, useS } from '../model/store'
import { Btn, Chip, InspectorHead, Row, Section, type Kpi } from '../ui/kit'
import { PanelTitle, Workspace } from '../ui/shell'

const SRC = [
  { n: 'CIB bank feed', kind: 'Bank API', icon: 'bank', sync: 'Today 09:20', scope: 'Read-only transactions & balances', status: 'Connected' },
  { n: 'QuickBooks', kind: 'Accounting', icon: 'db', sync: 'Today 09:10', scope: 'Invoices, bills, ledger', status: 'Connected' },
  { n: 'Payroll export', kind: 'CSV import', icon: 'users', sync: '12 days ago', scope: 'Salaries & schedule', status: 'Needs refresh' },
  { n: 'Customer email', kind: 'Email (limited)', icon: 'send', sync: 'Today 08:40', scope: 'Owner-approved threads only', status: 'Connected' },
  { n: 'Owner input', kind: 'Manual', icon: 'file', sync: 'On change', scope: 'Assumptions & estimates', status: 'Connected' },
]

export default function Connections() {
  const s = useS()
  const E = evidence()
  const [sel, setSel] = useState(SRC[0].n)
  const cur = SRC.find((x) => x.n === sel)!
  const cnt = (n: string) => E.filter((e) => e.source.startsWith(n.split(' ')[0])).length
  const sync = () => {
    audit({ kind: 'Sync', actor: 'Alex Chen', source: cur.kind, title: cur.n + ' synced manually', next: cnt(cur.n) + ' records checked · no changes', objects: [cur.n] })
    toast(cur.n + ' synced — no changes to cash events')
    emit()
  }
  const kpis: Kpi[] = [
    { label: 'Sources', value: SRC.length, sub: SRC.filter((x) => x.status === 'Connected').length + ' healthy', icon: 'conn', tint: '#1a4fb8' },
    { label: 'Records', value: E.length, sub: 'Across all sources', icon: 'evidence', tint: '#4a35a8' },
    { label: 'Sync events', value: s.audit.filter((e) => e.kind === 'Sync').length, sub: 'Logged to audit', icon: 'replay', tint: '#0d6a50' },
  ]
  return (
    <Workspace
      kpis={kpis}
      rightKey={sel}
      right={
        <div>
          <InspectorHead eyebrow={cur.kind} title={cur.n} sub={cur.scope} icon={cur.icon} />
          <Section title="Status">
            <Row k="State" v={<Chip tone={cur.status === 'Connected' ? 'green' : 'orange'}>{cur.status}</Chip>} />
            <Row k="Last sync" v={cur.sync} />
            <Row k="Records" v={cnt(cur.n)} />
            <Row k="Write access" v="None" vc="#34e0a0" />
          </Section>
          <Btn primary className="mt-3" onClick={sync}>Sync now</Btn>
        </div>
      }
      main={
        <div className="flex h-full flex-col">
          <PanelTitle title="Data connections" sub="Thirvive reads; it never moves money on its own" />
          <div className="grid grid-cols-3 gap-3 p-4">
            {SRC.map((x) => (
              <button key={x.n} onClick={() => setSel(x.n)} className={'rounded-[10px] border p-3 text-left ' + (sel === x.n ? 'border-[#2f7bff] bg-[#0f2556]' : 'border-line2 bg-[#081633]')}>
                <div className="flex items-center justify-between"><b className="text-[13px]">{x.n}</b><Chip tone={x.status === 'Connected' ? 'green' : 'orange'} dot>{x.status}</Chip></div>
                <div className="mt-1 text-[11px] text-mu">{x.kind} · {cnt(x.n)} records · {x.sync}</div>
              </button>
            ))}
          </div>
        </div>
      }
    />
  )
}
