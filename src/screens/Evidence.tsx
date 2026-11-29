import { useState } from 'react'
import { evidence, so, useS } from '../model/store'
import { DT, EG, OPEN, STATE_C, ZONES, econOf, eff, freshOf, provOf, type EvRec } from '../model/engine'
import { Chip, Icon, InspectorHead, MiniStat, Row, Section, evTone, type Kpi } from '../ui/kit'
import { PanelTitle, Workspace, goto, usePick } from '../ui/shell'

export default function Evidence() {
  const s = useS()
  const E = evidence()
  const [pick, setPick] = usePick('evidence', 'E-0001')
  const initial = pick && !pick.startsWith('E-') ? E.find((e) => e.item === pick)?.id ?? 'E-0001' : pick
  const [selId, setSelId] = useState<string>(initial || 'E-0001')
  const [q, setQ] = useState('')
  const [fState, setFState] = useState('All')
  const [fSrc, setFSrc] = useState('All')
  const [fEnt, setFEnt] = useState('All')
  const cur = E.find((e) => e.id === selId) || E[0]
  const list = E.filter((e) => (fState === 'All' || e.state === fState) && (fSrc === 'All' || e.source === fSrc) && (fEnt === 'All' || e.z === fEnt) && (!q || (e.type + e.ref + e.note + e.id + (e.item ? s.items.find((x) => x.id === e.item)?.n : '')).toLowerCase().includes(q.toLowerCase())))
  const ver = E.filter((e) => e.state === 'Verified' || e.state === 'Matched')
  const weak = E.filter((e) => ['Stale', 'Missing', 'Unverified'].includes(e.state))
  const valueBacked = s.items.filter((x) => x.d >= 0 && x.c !== 'off' && E.some((e) => e.item === x.id && (e.state === 'Verified' || e.state === 'Matched')))
  const allValue = s.items.filter((x) => x.d >= 0 && x.c !== 'off').reduce((a, x) => a + x.a, 0)
  const kpis: Kpi[] = [
    { label: 'Source records', value: E.length, sub: new Set(E.map(econOf)).size + ' economic events', icon: 'evidence', tint: '#1a4fb8' },
    { label: 'Verified or matched', value: Math.round((ver.length / E.length) * 100) + '%', sub: ver.length + ' records', icon: 'check', tint: '#0d6a50', onClick: () => setFState('Verified') },
    { label: 'Weak evidence', value: weak.length, sub: 'Stale, missing or unverified', icon: 'alert', tint: '#b8581a', onClick: () => setFState('Stale') },
    { label: 'Conflicts', value: E.filter((e) => e.state === 'Conflicting').length, sub: 'Bank vs QuickBooks', icon: 'link', tint: '#8a2a1f', onClick: () => setFState('Conflicting') },
    { label: 'Cash value backed', value: Math.round((valueBacked.reduce((a, x) => a + x.a, 0) / allValue) * 100) + '%', sub: 'of future cash events by amount', icon: 'shield', tint: '#4a35a8' },
  ]
  const sel = (id: string) => {
    setSelId(id)
    setPick(id)
  }
  const Sel = ({ v, set, opts, label }: { v: string; set: (x: string) => void; opts: string[]; label: string }) => (
    <label className="flex items-center gap-1.5 text-[11px] text-mu">
      {label}
      <select value={v} onChange={(e) => set(e.target.value)} className="h-7 rounded-md border border-line bg-[#07132e] px-1.5 text-[11.5px] text-tx outline-none">
        {['All', ...opts].map((o) => (
          <option key={o} value={o}>
            {o === 'All' ? 'All' : ZONES[o as keyof typeof ZONES]?.n || o}
          </option>
        ))}
      </select>
    </label>
  )
  return (
    <Workspace
      kpis={kpis}
      rightKey={selId}
      right={<EvInspector e={cur} all={E} onSel={sel} />}
      main={
        <div className="flex h-full flex-col">
          <PanelTitle
            title="Evidence explorer"
            sub="Every cash figure resolves to source records · duplicates resolve to one economic event"
            right={
              <div className="flex h-7 w-[220px] items-center gap-2 rounded-md border border-line bg-[#07132e] px-2 text-mu">
                <Icon n="search" s={13} />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search refs, documents…" className="min-w-0 flex-1 bg-transparent text-[11.5px] text-tx outline-none" aria-label="Search evidence" />
              </div>
            }
          />
          <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-line2 px-4 py-2">
            <Icon n="filter" s={14} className="text-mu" />
            <Sel label="State" v={fState} set={setFState} opts={['Verified', 'Matched', 'Partial', 'Unverified', 'Stale', 'Missing', 'Conflicting']} />
            <Sel label="Source" v={fSrc} set={setFSrc} opts={[...new Set(E.map((e) => e.source))]} />
            <Sel label="Entity" v={fEnt} set={setFEnt} opts={['core', 'cust', 'supp', 'pay', 'tax', 'fin']} />
            <span className="ml-auto text-[11px] text-mu">{list.length} records</span>
          </div>
          <div className="scroll min-h-0 flex-1">
            <table className="w-full text-[11.5px]">
              <thead className="sticky top-0 z-10 bg-[#0a1636] text-left text-[10px] text-mu">
                <tr>
                  {['ID', 'Type', 'Source', 'Reference', 'Entity', 'Linked cash event', 'Provenance', 'Freshness', 'State', 'Amount'].map((h) => (
                    <th key={h} className={'px-2 py-1.5 font-semibold first:pl-4 ' + (h === 'Amount' ? 'pr-4 text-right' : '')}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {list.map((e) => {
                  const it = e.item ? s.items.find((x) => x.id === e.item) : null
                  const fr = freshOf(e.age)
                  return (
                    <tr key={e.id} onClick={() => sel(e.id)} className={'cursor-pointer border-t border-line2 hover:bg-[#0c1a3c] ' + (cur.id === e.id ? 'bg-[#12306e]' : '')}>
                      <td className="py-1.5 pl-4 font-mono text-[10.5px] text-mu">{e.id}</td>
                      <td className="px-2">{e.type}</td>
                      <td className="px-2 text-sub">{e.source}</td>
                      <td className="px-2 font-mono text-[10.5px]">{e.ref}</td>
                      <td className="px-2">
                        <span className="flex items-center gap-1.5">
                          <i className="h-1.5 w-1.5 rounded-full" style={{ background: ZONES[e.z].c }} />
                          {ZONES[e.z].n}
                        </span>
                      </td>
                      <td className="max-w-[180px] truncate px-2 text-sub">{it ? it.n + ' · ' + DT(it.d) : e.z === 'core' ? 'Opening balance' : '—'}</td>
                      <td className="px-2 text-sub">{provOf(e)}</td>
                      <td className="px-2">
                        <span style={{ color: fr === 'Current' ? '#34e0a0' : fr === 'Stale' ? '#ff9a52' : '#f5d34a' }}>{fr}</span>
                      </td>
                      <td className="px-2">
                        <Chip tone={evTone(e.state)}>{e.state}</Chip>
                      </td>
                      <td className="px-2 pr-4 text-right font-semibold">{EG(e.amount).replace('EGP ', '')}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      }
      bottomH={150}
      bottom={<Trace E={E} onSel={sel} />}
    />
  )
}

/** Trace Cash Now back to its source records */
function Trace({ E, onSel }: { E: EvRec[]; onSel: (id: string) => void }) {
  const s = useS()
  const hist = s.items.filter((x) => x.d <= 0 && x.c !== 'off' && (x.t === 'out' || eff(x, so()).c === 'committed'))
  const total = OPEN + hist.reduce((a, x) => a + (x.t === 'in' ? x.a : -x.a), 0)
  const node = (l: string, v: number, id: string | undefined, col: string) => (
    <button onClick={() => id && onSel(id)} className="rounded-lg border border-line2 bg-[#081633] px-3 py-1.5 text-left hover:border-[#2f7bff]">
      <div className="text-[10px] text-mu">{l}</div>
      <div className="text-[13px] font-semibold" style={{ color: col }}>
        {EG(v)}
      </div>
      {id && <div className="font-mono text-[9.5px] text-[#7fb2ff]">{id}</div>}
    </button>
  )
  return (
    <div className="flex h-full flex-col">
      <PanelTitle title="Trace a cash figure" sub="Cash Now · Mar 19 — deterministic arithmetic, each term linked to its source" />
      <div className="scroll flex min-h-0 flex-1 items-center gap-2 px-4">
        {node('Cash Now · Mar 19', total, undefined, '#22d3ee')}
        <span className="text-[16px] text-mu">=</span>
        {node('Opening balance · bank statement', OPEN, 'E-0001', '#e8f0ff')}
        {hist.map((x) => (
          <span key={x.id} className="flex items-center gap-2">
            <span className="text-[16px] text-mu">{x.t === 'in' ? '+' : '−'}</span>
            {node(x.n + ' · ' + DT(x.d), x.a, E.find((e) => e.item === x.id)?.id, x.t === 'in' ? '#34e0a0' : '#ff7a85')}
          </span>
        ))}
        <span className="ml-3 max-w-[260px] text-[10.5px] text-mu">QuickBooks reports EGP 2,000 less (E-0002, conflicting). The bank-verified figure is used.</span>
      </div>
    </div>
  )
}

function EvInspector({ e, all, onSel }: { e: EvRec; all: EvRec[]; onSel: (id: string) => void }) {
  const s = useS()
  const it = e.item ? s.items.find((x) => x.id === e.item) : null
  const group = all.filter((x) => econOf(x) === econOf(e))
  return (
    <div>
      <InspectorHead eyebrow={'Evidence · ' + e.id} title={e.type} sub={e.source + ' · ' + e.ref} icon="file" tint={STATE_C[e.state] + '44'} />
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <Chip tone={evTone(e.state)}>{e.state}</Chip>
        <Chip tone="blue">{provOf(e)}</Chip>
        <Chip tone={freshOf(e.age) === 'Current' ? 'green' : freshOf(e.age) === 'Stale' ? 'orange' : 'yellow'}>{freshOf(e.age)}</Chip>
      </div>
      <p className="mt-2.5 text-[12px] leading-snug text-sub">{e.note}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <MiniStat l="Amount" v={EG(e.amount)} />
        <MiniStat l="Last refreshed" v={e.age < 1 ? 'Today' : Math.round(e.age) + ' days ago'} />
      </div>
      <Section title="Economic event">
        <div className="rounded-lg border border-line2 p-2.5">
          <div className="flex items-center justify-between text-[11.5px]">
            <b className="font-mono">{econOf(e)}</b>
            <span className="text-mu">{group.length} source record{group.length > 1 ? 's' : ''} · counted once</span>
          </div>
          {group.map((g) => (
            <button key={g.id} onClick={() => onSel(g.id)} className={'mt-1 flex w-full items-center gap-2 rounded px-1 py-0.5 text-left text-[11px] hover:bg-[#12285a] ' + (g.id === e.id ? 'text-cy' : 'text-sub')}>
              <span className="font-mono text-[10px]">{g.id}</span>
              <span className="flex-1 truncate">
                {g.type} · {g.source}
              </span>
              <i className="h-1.5 w-1.5 rounded-full" style={{ background: STATE_C[g.state] }} />
            </button>
          ))}
        </div>
      </Section>
      {it ? (
        <Section title="Linked cash event">
          <Row k={it.n} sub={ZONES[it.z].n + ' · ' + it.c} v={(it.t === 'in' ? '+' : '−') + EG(it.a)} vc={it.t === 'in' ? '#34e0a0' : '#ff7a85'} />
          <Row k="Date" v={DT(it.d)} />
          <Row k="Week" v={it.d < 0 ? 'Actual (past)' : 'Week ' + (Math.floor((it.d - 1) / 7) + 1)} />
          <Row k="Counted on Safety path" v={it.t === 'out' || it.c === 'committed' ? 'Yes' : 'No'} vc={it.t === 'out' || it.c === 'committed' ? '#34e0a0' : '#c9a4ff'} />
          <div className="mt-2 flex gap-2">
            <button className="text-[11px] text-cy" onClick={() => goto('cashnow', it.id)}>
              Open in Cash Now →
            </button>
            {['Stale', 'Missing', 'Unverified', 'Conflicting'].includes(e.state) && (
              <button className="ml-auto text-[11px] text-cy" onClick={() => goto('health', it.id)}>
                Data Health →
              </button>
            )}
          </div>
        </Section>
      ) : (
        <Section title="Used for">
          <Row k="Opening cash balance" v={EG(OPEN)} />
          <Row k="Cash Now (today)" v="Trace below ↓" />
        </Section>
      )}
      <Section title="Access">
        <Row k="Cash Engine use" v="Allowed" vc="#34e0a0" />
        <Row k="AI evidence access" v={e.source === 'Customer email' ? 'Owner-limited' : 'Allowed'} vc={e.source === 'Customer email' ? '#f5b02e' : '#34e0a0'} />
        <Row k="Shared externally" v="No" />
      </Section>
    </div>
  )
}
