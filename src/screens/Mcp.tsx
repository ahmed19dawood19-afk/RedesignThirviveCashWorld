import { useState } from 'react'
import { ask, clockStr, useS } from '../model/store'
import { Btn, Chip, InspectorHead, Row, Section, type Kpi } from '../ui/kit'
import { PanelTitle, Workspace } from '../ui/shell'

const TOOLS: [string, 'read' | 'scenario' | 'prepare', string][] = [
  ['get_cash_ahead', 'read', 'Read Safety & Expected paths'],
  ['explain_cash_pressure', 'read', 'Explain drivers of the low point'],
  ['get_data_health', 'read', 'Read evidence coverage'],
  ['get_recovery_opportunities', 'read', 'List ranked moves'],
  ['run_scenario', 'scenario', 'Run a private what-if'],
  ['compare_scenarios', 'scenario', 'Compare runs'],
  ['prepare_action', 'prepare', 'Draft an action for owner approval'],
]

export default function Mcp() {
  const s = useS()
  const [q, setQ] = useState('')
  const kpis: Kpi[] = [
    { label: 'Tool calls', value: s.tools.length, sub: 'This session', icon: 'mcp', tint: '#1a4fb8' },
    { label: 'Governed tools', value: TOOLS.length, sub: 'Read · scenario · prepare', icon: 'shield', tint: '#0d6a50' },
    { label: 'Execute permission', value: 'None', sub: 'AI can never move money', icon: 'lock', tint: '#8a2a1f' },
  ]
  const go = (v = q) => { ask(v); setQ('') }
  return (
    <Workspace
      kpis={kpis}
      right={
        <div>
          <InspectorHead eyebrow="MCP server" title="Tool permissions" sub="Every call is logged to the audit trail" icon="mcp" />
          <Section title="Tools">
            {TOOLS.map(([t, c, d]) => <Row key={t} k={<span className="font-mono text-[11px]">{t}</span>} sub={d} v={<Chip tone={c === 'read' ? 'blue' : c === 'scenario' ? 'violet' : 'yellow'}>{c}</Chip>} />)}
            <Row k={<span className="font-mono text-[11px]">execute_payment</span>} sub="Not exposed" v={<Chip tone="red">denied</Chip>} />
          </Section>
        </div>
      }
      main={
        <div className="flex h-full flex-col">
          <PanelTitle title="Thirvive Analyst" sub="Answers come only from the deterministic Cash Engine — the AI explains, it does not calculate" />
          <div className="flex gap-2 border-b border-line2 p-3">
            <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()} placeholder="Ask: why is cash tight? what if Customer B pays 10 days late?" className="h-8 flex-1 rounded-md border border-line bg-[#07132e] px-2 text-[12px] outline-none" />
            <Btn primary onClick={() => go()}>Ask</Btn>
          </div>
          <div className="flex flex-wrap gap-1.5 px-3 pt-2">
            {['Why is cash tight?', 'What if Customer B pays 10 days late?', 'How healthy is my data?', 'What should I do first?'].map((x) => <button key={x} onClick={() => go(x)} className="rounded-full border border-line px-2.5 py-0.5 text-[11px] text-sub hover:border-[#2f7bff]">{x}</button>)}
          </div>
          <div className="scroll min-h-0 flex-1 p-3">
            {s.qa ? (
              <div className="rounded-[10px] border border-line2 bg-[#081633] p-3">
                <div className="text-[11px] text-mu">You asked</div>
                <div className="text-[13px] font-semibold">{s.qa.q}</div>
                <p className="mt-2 text-[12.5px] leading-relaxed text-sub">{s.qa.a}</p>
                <div className="mt-2 flex flex-wrap gap-1">{s.qa.t.map((t) => <Chip key={t} tone="blue">{t}</Chip>)}</div>
              </div>
            ) : <p className="text-[12px] text-mu">Ask a question to see which governed tools are called.</p>}
          </div>
        </div>
      }
      bottomH={160}
      bottom={
        <div className="flex h-full flex-col">
          <PanelTitle title="Tool call log" />
          <div className="scroll flex-1 px-4 text-[11.5px]">
            {[...s.tools].reverse().map((t) => (
              <div key={t.id} className="flex gap-3 border-t border-line2 py-1"><span className="font-mono text-mu">{clockStr(t.t)}</span><span className="font-mono">{t.tool}</span><Chip tone={t.cls === 'read' ? 'blue' : t.cls === 'scenario' ? 'violet' : 'yellow'}>{t.cls}</Chip><span className="flex-1 truncate text-sub">{t.q}</span></div>
            ))}
          </div>
        </div>
      }
    />
  )
}
