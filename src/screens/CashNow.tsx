import { useMemo, useState } from 'react'
import { S, ranked, so, statsNow, useS } from '../model/store'
import { BUF, CERT_C, DT, EG, H13, ZONES, eff, kk, stats, weeks, type Item } from '../model/engine'
import { Chip, Icon, InspectorHead, MiniStat, Row, Section, Seg, certTone, type Kpi } from '../ui/kit'
import { ActionCard, Chart, Legend, amtC, sign } from '../ui/fin'
import { PanelTitle, Workspace, goto, usePick } from '../ui/shell'
import CashVault from '../iso/CashVault'

const ZONE_OF = (w: number) => (w < 4 ? 'Operational' : w < 8 ? 'Early warning' : 'Preparation')

export default function CashNow() {
  const s = useS()
  const o = so()
  const W = useMemo(() => weeks(o, s.items), [o, s.items, s.sim, s.mode]) // eslint-disable-line
  const st13 = stats(o, s.items, H13),
    st30 = statsNow(o)
  const [path, setPath] = useState<'both' | 'safe' | 'exp'>('both')
  const [pick, setPick] = usePick('cashnow', null)
  const pickedItem = pick ? s.items.find((x) => x.id === pick) : null
  const lowW = W.reduce((a, w) => (w.low < a.low ? w : a), W[0])
  const firstBreach = W.find((w) => w.breach)
  const [selW, setSelW] = useState<number>(() => (pickedItem ? Math.min(12, Math.max(0, Math.floor((eff(pickedItem, o).d - 1) / 7))) : firstBreach ? firstBreach.w : 0))
  const wk = W[selW]
  const base = s.runs[0]
  const baseSt = base ? stats(null, base.its, H13) : null
  const inSum = s.items.filter((x) => x.t === 'in' && x.d > 0 && x.d <= H13 && x.c !== 'off')
  const cov = Math.round((inSum.filter((x) => eff(x, o).c === 'committed').reduce((a, x) => a + x.a, 0) / Math.max(1, inSum.reduce((a, x) => a + x.a, 0))) * 100)
  const kpis: Kpi[] = [
    { label: 'Opening cash · today', value: EG(st30.mn === 0 ? 0 : W[0].open), sub: 'Bank-verified · Mar 19', icon: 'cashnow', tint: '#0d6a50' },
    { label: 'Lowest point · 13 weeks', value: EG(st13.mn), sub: 'Safety path · ' + DT(st13.at), icon: 'trend', tint: st13.mn < BUF ? '#8a2a1f' : '#0d6a50', onClick: () => setSelW(lowW.w) },
    { label: 'First buffer breach', value: st13.bd < 0 ? 'None' : DT(st13.bd), sub: st13.bd < 0 ? 'Buffer holds' : 'Week ' + (Math.floor((st13.bd - 1) / 7) + 1) + ' · ' + st13.bd + ' days', icon: 'alert', tint: '#b8581a', onClick: () => firstBreach && setSelW(firstBreach.w) },
    { label: 'Weeks below buffer', value: W.filter((w) => w.breach).length + ' / 13', sub: 'Expected path low ' + kk(st13.emn), icon: 'cal', tint: '#4a35a8' },
    { label: 'Inflows backed by evidence', value: cov + '%', sub: 'Committed share of 13-week inflows', icon: 'evidence', tint: '#1a4fb8', onClick: () => goto('evidence') },
  ]
  const safe = W.map((w) => w.closeSafe),
    exp = W.map((w) => w.closeExp)
  const lines = [
    ...(path !== 'exp' ? [{ v: safe, col: '#22d3ee', w: 2.6, label: 'Safety path', area: true }] : []),
    ...(path !== 'safe' ? [{ v: exp, col: '#22e0a0', w: 2, dash: '5 4', label: 'Expected path' }] : []),
  ]
  const R = ranked()
  const ints = s.ACT.filter((a) => a.s < 4 && wk.items.some((i) => i.x.id === a.it))
  const drivers = [...wk.items].sort((a, b) => b.e.a - a.e.a)
  const upcoming = s.items.filter((x) => { const e = eff(x, o); return e.d >= 0 && e.d <= H13 && e.c !== 'off' }).sort((a, b) => eff(a, o).d - eff(b, o).d)

  const right = pickedItem ? (
    <EventDetail x={pickedItem} onClose={() => setPick(null)} />
  ) : (
    <div>
      <InspectorHead eyebrow={'Week ' + (wk.w + 1) + ' · ' + ZONE_OF(wk.w)} title={DT(wk.from) + ' – ' + DT(wk.to)} sub={wk.breach ? 'Below safety buffer on the Safety path' : 'Above safety buffer'} icon="cal" tint={wk.breach ? '#8a2a1f' : '#14306e'} />
      <CashVault W={W} sel={selW} onSel={setSelW} />
      <div className="mt-3 grid grid-cols-2 gap-2">
        <MiniStat l="What changes (safe)" v={(wk.closeSafe - wk.open >= 0 ? '+' : '−') + 'EGP ' + kk(Math.abs(wk.closeSafe - wk.open))} col={wk.closeSafe >= wk.open ? '#34e0a0' : '#ff7a85'} />
        <MiniStat l="Week low (safe)" v={EG(wk.low)} sub={DT(wk.lowAt)} col={wk.low < BUF ? '#ff7a85' : undefined} />
        <MiniStat l="Close · Safety path" v={EG(wk.closeSafe)} />
        <MiniStat l="Close · Expected path" v={EG(wk.closeExp)} />
      </div>
      <Section title="Why — drivers this week">
        {drivers.length ? drivers.map(({ x, e }) => (
          <button key={x.id} onClick={() => setPick(x.id)} className="w-full border-b border-line2 py-1.5 text-left last:border-0 hover:bg-[#0c1a3c]">
            <div className="flex items-center gap-2 text-[11.5px]">
              <i className="h-1.5 w-1.5 rounded-full" style={{ background: ZONES[x.z].c }} />
              <span className="flex-1 truncate">{x.n}</span>
              <b style={{ color: amtC(x.t) }}>
                {sign(x.t)}
                {kk(e.a)}
              </b>
            </div>
            <div className="pl-3.5 text-[10.5px] text-mu">
              {x.t === 'out' ? (x.k === 'required' ? 'Required obligation · counted on both paths' : 'Scheduled outflow · counted on both paths') : e.c === 'committed' ? 'Committed · counted on Safety path' : 'Excluded from Safety path — evidence is ' + (e.c === 'likely' ? 'partial' : 'weak') + ' (' + e.c + ')'}
            </div>
          </button>
        )) : <div className="text-[12px] text-mu">No cash events this week.</div>}
      </Section>
      <Section title="Evidence quality">
        <div className="flex gap-1.5">
          {(['committed', 'likely', 'uncertain'] as const).map((c) => {
            const n = wk.items.filter((i) => i.e.c === c).length
            return (
              <Chip key={c} tone={certTone(c)}>
                {n} {c}
              </Chip>
            )
          })}
        </div>
      </Section>
      <Section title="Available interventions">
        <div className="space-y-2">
          {ints.length ? ints.map((a) => <ActionCard key={a.id} a={a} compact />) : R[0] && wk.breach ? (
            <>
              <div className="text-[11px] text-mu">No move targets this week directly. Strongest response for the pressure:</div>
              <ActionCard a={R[0].a} compact />
            </>
          ) : <div className="text-[12px] text-mu">No intervention needed.</div>}
        </div>
      </Section>
      {baseSt && (
        <Section title={'Change since run #' + base.id}>
          <Row k="13-week low" v={EG(baseSt.mn) + ' → ' + EG(st13.mn)} vc={st13.mn >= baseSt.mn ? '#34e0a0' : '#ff7a85'} />
          <Row k="First breach" v={(baseSt.bd < 0 ? 'none' : DT(baseSt.bd)) + ' → ' + (st13.bd < 0 ? 'none' : DT(st13.bd))} />
          <Row k="Mode" v={o ? 'Scenario (not real)' : 'Live'} vc={o ? '#7fb2ff' : undefined} />
        </Section>
      )}
    </div>
  )

  return (
    <Workspace
      kpis={kpis}
      rightKey={pick ?? selW}
      right={right}
      main={
        <div className="flex h-full flex-col">
          <PanelTitle
            title="13-week cash command center"
            sub="Click a week to investigate it · every number traces to items and evidence"
            right={
              <>
                <Legend items={[{ l: 'Safety path', col: '#22d3ee' }, { l: 'Expected path', col: '#22e0a0', dash: true }, { l: 'Inflows', col: '#22e0a0', box: true }, { l: 'Outflows', col: '#ff5a5f', box: true }]} />
                <Seg size="sm" value={path} onChange={setPath} options={[{ v: 'both', l: 'Both' }, { v: 'safe', l: 'Safety' }, { v: 'exp', l: 'Expected' }]} />
              </>
            }
          />
          <div className="min-h-0 flex-1 px-2 pt-2">
            <Chart
              lines={lines}
              bars={{ up: W.map((w) => w.inC + (path === 'safe' ? 0 : w.inE)), dn: W.map((w) => w.out) }}
              buffer={BUF}
              sel={selW}
              onSel={(i) => { setSelW(i); setPick(null) }}
              xLabel={(i) => 'W' + (i + 1) + ' · ' + DT(W[i].from)}
              zones={[{ from: 0, to: 3, label: 'Weeks 1–4 · Operational', col: '#22e0a0' }, { from: 4, to: 7, label: 'Weeks 5–8 · Early warning', col: '#f5d34a' }, { from: 8, to: 12, label: 'Weeks 9–13 · Preparation', col: '#c9a4ff' }]}
              markers={[{ i: lowW.w, label: 'LOW ' + kk(lowW.low), col: '#ff8a3d', v: lowW.closeSafe }, ...(firstBreach ? [{ i: firstBreach.w, label: 'BREACH ' + DT(st13.bd), col: '#ff5a5f' }] : [])]}
              colBg={(i) => (W[i].breach && path !== 'exp' ? 'rgba(255,90,95,.06)' : null)}
            />
          </div>
          <div className="grid shrink-0 grid-cols-13 gap-1 border-t border-line2 px-3 py-2" style={{ gridTemplateColumns: 'repeat(13,minmax(0,1fr))' }}>
            {W.map((w) => (
              <button key={w.w} onClick={() => { setSelW(w.w); setPick(null) }} className={'rounded-md border px-1.5 py-1 text-left text-[10px] transition ' + (selW === w.w ? 'border-[#2f7bff] bg-[#12306e]' : 'border-line2 hover:border-line')}>
                <div className="flex items-center justify-between font-semibold">
                  W{w.w + 1}
                  <i className="h-1.5 w-1.5 rounded-full" style={{ background: w.breach ? '#ff5a5f' : w.low < BUF * 1.15 ? '#f5d34a' : '#22e0a0' }} />
                </div>
                <div className="text-gr">+{kk(w.inC + w.inE)}</div>
                <div className="text-[#ff7a85]">−{kk(w.out)}</div>
                <div className="text-sub">{kk(w.closeSafe)}</div>
              </button>
            ))}
          </div>
        </div>
      }
      bottomH={176}
      bottom={
        <div className="flex h-full flex-col">
          <PanelTitle title="Upcoming cash events" sub="13-week horizon · click an event to inspect evidence" right={<span className="text-[11px] text-mu">{upcoming.length} events</span>} />
          <div className="scroll min-h-0 flex-1 px-4">
            <table className="w-full text-[11.5px]">
              <thead className="sticky top-0 bg-[#0a1636] text-left text-[10px] text-mu">
                <tr>
                  <th className="py-1 font-semibold">Date</th>
                  <th className="font-semibold">Event</th>
                  <th className="font-semibold">Entity</th>
                  <th className="font-semibold">Certainty</th>
                  <th className="font-semibold">Status</th>
                  <th className="font-semibold">Source</th>
                  <th className="text-right font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody>
                {upcoming.map((x) => {
                  const e = eff(x, o),
                    dd = e.d - s.day
                  return (
                    <tr key={x.id} onClick={() => setPick(x.id)} className={'cursor-pointer border-t border-line2 hover:bg-[#0c1a3c] ' + (pick === x.id ? 'bg-[#12306e]' : '')}>
                      <td className="py-1">{DT(e.d)}</td>
                      <td>{x.n}</td>
                      <td className="text-sub">{ZONES[x.z].n}</td>
                      <td>
                        <Chip tone={certTone(e.c)}>{e.c}</Chip>
                      </td>
                      <td className="text-sub">{dd < 0 ? 'Settled' : dd <= 3 ? 'Due soon' : x.t === 'out' ? 'Scheduled' : 'Expected'}</td>
                      <td className="truncate text-mu">{x.src}</td>
                      <td className="text-right font-semibold" style={{ color: amtC(x.t) }}>
                        {sign(x.t)}
                        {EG(e.a).replace('EGP ', '')}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      }
    />
  )
}

export function EventDetail({ x, onClose }: { x: Item; onClose: () => void }) {
  const s = useS()
  const o = so(),
    e = eff(x, o)
  const acts = s.ACT.filter((a) => a.it === x.id)
  const without = stats(o, s.items.filter((q) => q.id !== x.id), H13)
  const withIt = stats(o, s.items, H13)
  return (
    <div>
      <InspectorHead eyebrow={'Cash event · ' + ZONES[x.z].n} title={x.n} sub={x.src} icon={x.t === 'in' ? 'trend' : 'file'} tint={ZONES[x.z].c + '55'} onClose={onClose} />
      <div className="mt-3 flex items-center gap-2">
        <Chip tone={certTone(e.c)}>{e.c}</Chip>
        <span className="text-[11px] text-mu">{x.d < 0 ? 'Actual fact' : x.t === 'out' ? (x.k === 'required' ? 'Confirmed obligation' : x.k === 'discretionary' ? 'Discretionary outflow' : 'Scheduled outflow') : e.c === 'committed' ? 'Expected cash event' : 'Uncertain assumption'}</span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <MiniStat l="Amount" v={sign(x.t) + EG(e.a)} col={amtC(x.t)} />
        <MiniStat l="Expected date" v={DT(e.d)} sub={o && e.d !== x.d ? 'sim (was ' + DT(x.d) + ')' : ''} />
      </div>
      <Section title="Impact on the 13-week Safety path">
        <Row k="Lowest point with this event" v={EG(withIt.mn)} />
        <Row k="Lowest point without it" v={EG(without.mn)} />
        <Row k="Counted on Safety path" v={x.t === 'out' || e.c === 'committed' ? 'Yes' : 'No — evidence too weak'} vc={x.t === 'out' || e.c === 'committed' ? '#34e0a0' : '#c9a4ff'} />
        <Row k="Counted on Expected path" v={e.c === 'off' ? 'No' : 'Yes'} />
      </Section>
      <Section title="Evidence chain" right={<button className="text-[11px] text-cy" onClick={() => goto('evidence', x.id)}>Open in Evidence →</button>}>
        <div className="rounded-lg border border-line2 p-2.5 text-[11px] leading-relaxed">
          <div className="text-sub">
            Source <b className="text-tx">{x.src}</b>
          </div>
          <div className="text-sub">
            Economic event <b className="font-mono text-tx">EVT-{x.id.toUpperCase()}</b>
          </div>
          <div className="mt-1 flex items-center gap-1.5">
            <i className="h-1.5 w-1.5 rounded-full" style={{ background: CERT_C[e.c] }} />
            {e.c === 'committed' ? 'Document on file and acknowledged' : e.c === 'likely' ? 'Document exists; date projected from history' : 'Assumption or estimate — missing support'}
          </div>
        </div>
      </Section>
      {acts.length > 0 && (
        <Section title="Moves for this event">
          <div className="space-y-2">{acts.map((a) => <ActionCard key={a.id} a={a} />)}</div>
        </Section>
      )}
      <button onClick={onClose} className="mt-3 flex items-center gap-1 text-[11px] text-cy">
        <Icon n="chevL" s={12} /> Back to week view
      </button>
      <span className="hidden">{S.day}</span>
    </div>
  )
}
