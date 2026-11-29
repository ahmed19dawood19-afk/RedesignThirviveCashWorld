import { useState } from 'react'
import { auditTime, replay, useS, type AuditEv } from '../model/store'
import { Btn, Chip, InspectorHead, Row, Section, type Kpi, type Tone } from '../ui/kit'
import { PanelTitle, Workspace } from '../ui/shell'

const KT: Record<string, Tone> = { Import: 'blue', Sync: 'cyan', 'Scenario run': 'violet', Assumption: 'yellow', Action: 'orange', Execution: 'green', Outcome: 'green', Replay: 'cyan', Mode: 'gray', Analyst: 'violet' }

export default function Audit() {
  const s = useS()
  const [k, setK] = useState('All')
  const [sel, setSel] = useState<number | null>(null)
  const list = [...s.audit].sort((a, b) => b.t - a.t).filter((e) => k === 'All' || e.kind === k)
  const cur: AuditEv | undefined = list.find((e) => e.id === sel) || list[0]
  const kinds = [...new Set(s.audit.map((e) => e.kind))]
  const kpis: Kpi[] = [
    { label: 'Audit events', value: s.audit.length, sub: 'Append-only log', icon: 'file', tint: '#1a4fb8' },
    { label: 'Decision runs', value: s.runs.length, sub: 'Replayable, hashed', icon: 'replay', tint: '#4a35a8' },
    { label: 'Owner approvals', value: s.audit.filter((e) => e.next === 'Approved').length, sub: 'Human-in-the-loop', icon: 'check', tint: '#0d6a50' },
    { label: 'Executions', value: s.audit.filter((e) => e.kind === 'Execution').length, sub: 'Changed real Cash Path', icon: 'bolt', tint: '#b8581a' },
  ]
  const run = cur?.run ? s.runs.find((r) => r.id === cur.run) : null
  return (
    <Workspace
      kpis={kpis}
      rightKey={cur?.id}
      right={
        cur && (
          <div>
            <InspectorHead eyebrow={'Event #' + cur.id + ' · ' + cur.kind} title={cur.title} sub={auditTime(cur.t)} icon="file" />
            <Section title="Who & where">
              <Row k="Actor" v={cur.actor} />
              <Row k="Source" v={cur.source} />
            </Section>
            {(cur.prior || cur.next) && (
              <Section title="Change">
                <Row k="Before" v={cur.prior || '—'} />
                <Row k="After" v={cur.next || '—'} vc="#22d3ee" />
              </Section>
            )}
            {cur.objects.length > 0 && (
              <Section title="Objects">
                <div className="flex flex-wrap gap-1">{cur.objects.map((o) => <Chip key={o}>{o}</Chip>)}</div>
              </Section>
            )}
            {run && (
              <Section title={'Decision run #' + run.id}>
                <Row k="Type" v={run.type} />
                <Row k="Hash" v={<span className="font-mono">{run.hash}</span>} />
                <Btn small primary className="mt-2" onClick={() => replay(run.id)}>Replay deterministically</Btn>
              </Section>
            )}
          </div>
        )
      }
      main={
        <div className="flex h-full flex-col">
          <PanelTitle
            title="Audit trail"
            sub="Every import, assumption, scenario, approval and outcome — who, when, before and after"
            right={
              <select value={k} onChange={(e) => setK(e.target.value)} className="h-7 rounded-md border border-line bg-[#07132e] px-1.5 text-[11.5px] text-tx">
                {['All', ...kinds].map((x) => <option key={x}>{x}</option>)}
              </select>
            }
          />
          <div className="scroll min-h-0 flex-1">
            <table className="w-full text-[11.5px]">
              <thead className="sticky top-0 bg-[#0a1636] text-left text-[10px] text-mu">
                <tr>{['Time', 'Kind', 'Event', 'Actor', 'Before', 'After'].map((h) => <th key={h} className="px-2 py-1.5 first:pl-4">{h}</th>)}</tr>
              </thead>
              <tbody>
                {list.map((e) => (
                  <tr key={e.id} onClick={() => setSel(e.id)} className={'cursor-pointer border-t border-line2 hover:bg-[#0c1a3c] ' + (cur?.id === e.id ? 'bg-[#12306e]' : '')}>
                    <td className="whitespace-nowrap py-1.5 pl-4 font-mono text-[10.5px] text-mu">{auditTime(e.t)}</td>
                    <td className="px-2"><Chip tone={KT[e.kind]}>{e.kind}</Chip></td>
                    <td className="max-w-[300px] truncate px-2">{e.title}</td>
                    <td className="px-2 text-sub">{e.actor}</td>
                    <td className="max-w-[140px] truncate px-2 text-mu">{e.prior || '—'}</td>
                    <td className="max-w-[180px] truncate px-2 text-sub">{e.next || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      }
      bottomH={140}
      bottom={
        <div className="flex h-full flex-col">
          <PanelTitle title="Decision runs" sub="Replay any run to prove the result is identical" />
          <div className="scroll flex flex-1 items-center gap-2 px-4">
            {s.runs.length === 0 && <span className="text-[12px] text-mu">No runs yet — run a scenario to create one.</span>}
            {s.runs.map((r) => (
              <button key={r.id} onClick={() => replay(r.id)} className="shrink-0 rounded-lg border border-line2 bg-[#081633] px-3 py-1.5 text-left hover:border-[#2f7bff]">
                <div className="text-[11px] font-semibold">#{r.id} · {r.type}</div>
                <div className="font-mono text-[9.5px] text-mu">{r.hash}</div>
              </button>
            ))}
          </div>
        </div>
      }
    />
  )
}
