import { useState } from 'react'
import { S, emit, evidence, audit, toast, useS } from '../model/store'
import { DT, EG, STATE_C, ZONES, freshOf, provOf, type EntityKey } from '../model/engine'
import { Bar, Btn, Chip, InspectorHead, MiniStat, Row, Section, evTone, type Kpi } from '../ui/kit'
import { PanelTitle, Workspace, goto } from '../ui/shell'

const FIX: Record<string, string> = { Stale: 'Refresh from source', Missing: 'Request document', Unverified: 'Ask owner to confirm', Conflicting: 'Reconcile sources', Partial: 'Attach supporting record' }

export default function Health() {
  const s = useS()
  const E = evidence()
  const issues = E.filter((e) => FIX[e.state])
  const [selId, setSel] = useState(issues[0]?.id || '')
  const cur = issues.find((e) => e.id === selId) || issues[0]
  const atRisk = issues.reduce((a, e) => a + (e.item ? e.amount : 0), 0)
  const kpis: Kpi[] = [
    { label: 'Known', value: s.hl.k + '%', sub: 'Source-linked & verified', icon: 'check', tint: '#0d6a50' },
    { label: 'Missing', value: s.hl.m + '%', sub: 'No supporting record', icon: 'alert', tint: '#8a2a1f' },
    { label: 'Stale', value: s.hl.s + '%', sub: 'Older than 30 days', icon: 'clock', tint: '#b8581a' },
    { label: 'Conflicting', value: s.hl.c + '%', sub: 'Sources disagree', icon: 'link', tint: '#6a1f3a' },
    { label: 'Cash value at risk', value: EG(atRisk), sub: issues.length + ' open issues', icon: 'shield', tint: '#4a35a8' },
  ]
  const zones = (['core', 'cust', 'supp', 'pay', 'tax', 'fin'] as EntityKey[]).map((z) => {
    const r = E.filter((e) => e.z === z)
    const ok = r.filter((e) => e.state === 'Verified' || e.state === 'Matched').length
    return { z, n: r.length, ok, pct: r.length ? Math.round((ok / r.length) * 100) : 100 }
  })
  const resolve = () => {
    if (!cur) return
    audit({ kind: 'Sync', actor: 'Alex Chen', source: 'Data Health', title: FIX[cur.state] + ': ' + cur.ref, prior: cur.state, next: 'Request sent · pending source', objects: [cur.id] })
    toast('Request logged for ' + cur.ref + '. Figures change only when the source record arrives.')
    emit()
  }
  return (
    <Workspace
      kpis={kpis}
      rightKey={cur?.id}
      right={
        cur ? (
          <div>
            <InspectorHead eyebrow={'Issue · ' + cur.id} title={cur.type} sub={cur.source + ' · ' + cur.ref} icon="alert" tint={STATE_C[cur.state] + '44'} />
            <div className="mt-3 flex gap-1.5">
              <Chip tone={evTone(cur.state)}>{cur.state}</Chip>
              <Chip tone="blue">{provOf(cur)}</Chip>
            </div>
            <p className="mt-2.5 text-[12px] leading-snug text-sub">{cur.note}</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <MiniStat l="Amount affected" v={EG(cur.amount)} />
              <MiniStat l="Freshness" v={freshOf(cur.age)} />
            </div>
            <Section title="Effect on the numbers">
              <Row k="Counted on Safety path" v={cur.state === 'Missing' || cur.state === 'Unverified' ? 'No — excluded until verified' : 'Yes, flagged'} />
              {cur.item && <Row k="Linked event" v={s.items.find((x) => x.id === cur.item)?.n + ' · ' + DT(s.items.find((x) => x.id === cur.item)!.d)} />}
            </Section>
            <Section title="Recommended fix">
              <p className="text-[12px] text-sub">{FIX[cur.state]}</p>
              <div className="mt-2 flex gap-2">
                <Btn primary small onClick={resolve}>{FIX[cur.state]}</Btn>
                <Btn small onClick={() => goto('evidence', cur.id)}>Open evidence</Btn>
              </div>
            </Section>
          </div>
        ) : null
      }
      main={
        <div className="flex h-full flex-col">
          <PanelTitle title="Data health issues" sub="Weak data never silently becomes fact — it is excluded or flagged" />
          <div className="scroll min-h-0 flex-1">
            {issues.map((e) => (
              <button key={e.id} onClick={() => setSel(e.id)} className={'flex w-full items-center gap-3 border-t border-line2 px-4 py-2 text-left text-[12px] hover:bg-[#0c1a3c] ' + (cur?.id === e.id ? 'bg-[#12306e]' : '')}>
                <i className="h-2 w-2 rounded-full" style={{ background: STATE_C[e.state] }} />
                <span className="w-[70px] font-mono text-[10.5px] text-mu">{e.id}</span>
                <span className="flex-1 truncate">{e.type} · <span className="text-sub">{e.ref}</span></span>
                <span className="w-[100px] text-sub">{ZONES[e.z].n}</span>
                <Chip tone={evTone(e.state)}>{e.state}</Chip>
                <span className="w-[150px] text-right text-cy">{FIX[e.state]}</span>
              </button>
            ))}
          </div>
        </div>
      }
      bottomH={150}
      bottom={
        <div className="flex h-full flex-col">
          <PanelTitle title="Coverage by entity" sub="Share of source records verified or matched" />
          <div className="grid flex-1 grid-cols-6 gap-3 px-4 py-2">
            {zones.map((z) => (
              <div key={z.z} className="rounded-lg border border-line2 bg-[#081633] p-2.5">
                <div className="flex items-center gap-1.5 text-[11px] text-sub"><i className="h-1.5 w-1.5 rounded-full" style={{ background: ZONES[z.z].c }} />{ZONES[z.z].n}</div>
                <div className="mt-1 text-[16px] font-semibold">{z.pct}%</div>
                <Bar v={z.pct} className="mt-1" />
                <div className="mt-1 text-[10px] text-mu">{z.ok}/{z.n} records</div>
              </div>
            ))}
          </div>
        </div>
      }
    />
  )
}
void S
