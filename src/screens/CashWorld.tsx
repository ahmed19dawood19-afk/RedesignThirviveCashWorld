import { useRef, useState } from 'react'
import WorldCanvas from '../world/WorldCanvas'
import type { WorldRenderer } from '../world/renderer'
import { S, cash, item, levelAt, nav, runScenario, sel, setMode, setSim, so, statsNow, useS, zoneCards, ranked } from '../model/store'
import { DT, EG, H, RECUR, STG, ZONES, eff, hs, kk, stats, type EntityKey, type Item } from '../model/engine'
import { Bar, Btn, Chip, Icon, InspectorHead, LevelChip, LVC, MiniStat, Row, Section, Stepper, Tabs, certTone, levelTone } from '../ui/kit'
import { ActionCard, Analyst, Objective, TimeControl, amtC, sign } from '../ui/fin'
import { goto } from '../ui/shell'

const ZI: Record<EntityKey, string> = { core: 'shield', cust: 'users', supp: 'truck', pay: 'users', tax: 'bank', fin: 'bank', depot: 'box', vault: 'db' }

function KpiChip({ l, v, sub, icon, tint, onClick }: { l: string; v: React.ReactNode; sub: React.ReactNode; icon: string; tint: string; onClick: () => void }) {
  return (
    <button data-ui onClick={onClick} className="glass flex min-w-[148px] items-center gap-2.5 px-2.5 py-2 text-left transition hover:border-[#3d86ff]">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[9px]" style={{ background: tint }}>
        <Icon n={icon} s={16} className="text-white" />
      </span>
      <span className="min-w-0 leading-tight">
        <span className="block text-[10.5px] text-sub">{l}</span>
        <span className="block text-[16px] font-semibold whitespace-nowrap">{v}</span>
        <span className="block text-[10px] whitespace-nowrap text-mu">{sub}</span>
      </span>
    </button>
  )
}

function CamBtn({ n, l, onClick, on }: { n: string; l: string; onClick: () => void; on?: boolean }) {
  return (
    <button data-ui onClick={onClick} title={l} aria-label={l} className={'grid h-8 w-8 place-items-center rounded-md transition hover:bg-[#12306e] hover:text-white ' + (on ? 'bg-[#12306e] text-cy' : 'text-[#cfdcff]')}>
      <Icon n={n} s={15} />
    </button>
  )
}

function ItemRow({ x, o }: { x: Item; o: ReturnType<typeof so> }) {
  const e = eff(x, o),
    moved = o && (e.d !== x.d || e.c !== x.c || e.a !== x.a)
  return (
    <div className="flex items-center gap-2 border-b border-line2 py-1.5 text-[11.5px] last:border-0">
      <span className="min-w-0 flex-1">
        <span className="block truncate">{x.n}</span>
        <span className="text-[10px] text-mu">{x.src}</span>
      </span>
      <Chip tone={certTone(e.c)}>{e.c === 'off' ? 'undrawn' : e.c}</Chip>
      <span className="w-[86px] text-right">
        <b style={{ color: amtC(x.t) }}>
          {sign(x.t)}
          {kk(e.a)}
        </b>
        <span className={'block text-[10px] ' + (moved ? 'text-[#7fb2ff]' : 'text-mu')}>{DT(e.d)}{moved ? ' · sim' : ''}</span>
      </span>
    </div>
  )
}

function Inspector({ k }: { k: EntityKey }) {
  const s = useS()
  const o = so(),
    z = ZONES[k],
    card = zoneCards().find((c) => c.k === k)!
  const close = () => sel(null)
  if (k === 'core') {
    const c = cash(s.day, o),
      b = stats(o, s.items)
    return (
      <div>
        <InspectorHead eyebrow="Cash Core · operating position" title="Cash Core" sub={'At ' + DT(s.day) + (o ? ' · scenario' : '')} icon="shield" tint="#1a4fb8" onClose={close} />
        <div className="mt-3 flex items-center gap-2">
          <LevelChip l={card.st} />
          <span className="text-[11px] text-mu">{b.bd < 0 ? 'Buffer holds for 30 days' : 'Buffer breach ' + DT(b.bd)}</span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <MiniStat l="Safe bound (committed)" v={EG(c)} col={c < 150000 ? '#ff7a85' : '#34e0a0'} />
          <MiniStat l="Predicted (expected)" v={EG(cash(s.day, o, true))} />
          <MiniStat l="Headroom vs buffer" v={EG(c - 150000)} col={c < 150000 ? '#ff7a85' : '#34e0a0'} bar={Math.max(0, Math.min(100, (c / 300000) * 100))} />
          <MiniStat l="Lowest safe cash" v={EG(b.mn)} sub={DT(b.at)} />
        </div>
        <Section title="Connected flows">
          {(['cust', 'fin', 'supp', 'pay', 'tax'] as const).map((zk) => {
            const zc = zoneCards().find((q) => q.k === zk)!
            return (
              <button key={zk} onClick={() => sel(zk)} className="flex w-full items-center gap-2 border-b border-line2 py-1.5 text-left text-[11.5px] last:border-0 hover:text-cy">
                <i className="h-2 w-2 rounded-full" style={{ background: ZONES[zk].c }} />
                <span className="flex-1">{ZONES[zk].n}</span>
                <b style={{ color: zc.vc }}>{zc.v}</b>
                <Icon n="chevR" s={12} className="text-mu" />
              </button>
            )
          })}
        </Section>
        <div className="mt-3 flex gap-2">
          <Btn small className="flex-1" onClick={() => goto('cashnow')}>
            Open Cash Now
          </Btn>
          <Btn small primary className="flex-1" onClick={() => setMode(1)}>
            Run Scenario
          </Btn>
        </div>
      </div>
    )
  }
  if (k === 'depot') {
    return (
      <div>
        <InspectorHead eyebrow="Operations · action dispatch" title={z.n} sub={z.role} icon="box" tint="#6b4f0a" onClose={close} />
        <div className="mt-3 grid grid-cols-3 gap-2">
          <MiniStat l="Open" v={s.ACT.filter((a) => a.s < 5).length} />
          <MiniStat l="Awaiting owner" v={s.ACT.filter((a) => a.s === 2).length} col="#f5d34a" />
          <MiniStat l="En route" v={s.FK.length} col="#22d3ee" />
        </div>
        <Section title="Action queue" right={<button className="text-[11px] text-cy" onClick={() => nav('actions')}>Open Actions →</button>}>
          <div className="space-y-2">
            {s.ACT.filter((a) => a.s < 5).slice(0, 4).map((a) => (
              <ActionCard key={a.id} a={a} compact />
            ))}
          </div>
        </Section>
      </div>
    )
  }
  if (k === 'vault') {
    const seg = [
      ['Known', s.hl.k, '#22e0a0'],
      ['Missing', s.hl.m, '#22d3ee'],
      ['Stale', s.hl.s, '#f5b02e'],
      ['Conflicting', s.hl.c, '#ff5a5f'],
    ] as const
    return (
      <div>
        <InspectorHead eyebrow="Proof · source records" title={z.n} sub={z.role} icon="db" tint="#1d3f8a" onClose={close} />
        <div className="mt-3 flex h-2 overflow-hidden rounded-full">
          {seg.map((g) => (
            <i key={g[0]} style={{ width: g[1] + '%', background: g[2] }} />
          ))}
        </div>
        <div className="mt-1.5 grid grid-cols-4 text-[10.5px]">
          {seg.map((g) => (
            <span key={g[0]}>
              <b style={{ color: g[2] }}>{g[1]}%</b> <span className="text-mu">{g[0]}</span>
            </span>
          ))}
        </div>
        <Section title="Highest-impact issues">
          <Row k="New client deposit has no invoice" sub="Missing · could shift cash by EGP 45K" v={item('dep').c === 'committed' ? 'Resolved' : 'Open'} vc={item('dep').c === 'committed' ? '#34e0a0' : '#ff7a85'} />
          <Row k="Customer C date from owner estimate" sub="Stale · changes week 4–5 expected path" v="Open" vc="#f5b02e" />
          <Row k="Bank vs QuickBooks mismatch EGP 2K" sub="Conflicting · small" v="Review" vc="#f5d34a" />
        </Section>
        <Section title="Sources">
          <Row k="QuickBooks" v="● synced today" vc="#34e0a0" />
          <Row k="Bank feed (CIB)" v="● synced 12h ago" vc="#34e0a0" />
          <Row k="Customer email" v="● partial scope" vc="#f5b02e" />
        </Section>
        <div className="mt-3 flex gap-2">
          <Btn small className="flex-1" onClick={() => nav('evidence')}>
            Evidence
          </Btn>
          <Btn small primary className="flex-1" onClick={() => nav('health')}>
            Data Health
          </Btn>
        </div>
      </div>
    )
  }
  const l = s.items.filter((x) => x.z === k && ((x.d >= 0 && x.d <= H && x.c !== 'off') || x.id === 'fx'))
  const later = s.items.filter((x) => x.z === k && x.d > H)
  const acts = s.ACT.filter((a) => s.items.some((x) => x.id === a.it && x.z === k))
  const tot = l.filter((x) => x.c !== 'off').reduce((a, x) => a + eff(x, o).a, 0)
  return (
    <div>
      <InspectorHead eyebrow={'Financial entity · ' + (k === 'cust' || k === 'fin' ? 'money in' : 'money out')} title={z.n} sub={z.role} icon={ZI[k]} tint={z.c + '55'} onClose={close} />
      <div className="mt-3 flex items-center gap-2">
        <Chip tone={levelTone(card.st)} dot>
          {card.st === 'safe' ? 'Healthy' : card.st === 'watch' ? 'Watch' : card.st === 'pressure' ? 'Pressure' : 'Critical'}
        </Chip>
        <span className="text-[11px] text-mu">{card.sub}</span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <MiniStat l="Next 30 days" v={(k === 'cust' || k === 'fin' ? '+' : '−') + 'EGP ' + kk(tot)} col={k === 'cust' || k === 'fin' ? '#34e0a0' : '#ff7a85'} />
        <MiniStat l="Events · beyond 30d" v={l.length} sub={'+' + later.length + ' later'} />
      </div>
      <Section title="Cash events (30 days)" right={<button className="text-[11px] text-cy" onClick={() => goto('cashnow', l[0]?.id)}>Cash Now →</button>}>
        {l.length ? l.map((x) => <ItemRow key={x.id} x={x} o={o} />) : <div className="text-[12px] text-mu">No events in window.</div>}
      </Section>
      <Section title="Available moves">
        <div className="space-y-2">{acts.length ? acts.map((a) => <ActionCard key={a.id} a={a} />) : <div className="text-[12px] text-mu">No action for this zone. Required obligations are not presented as optional.</div>}</div>
      </Section>
      <Btn small className="mt-3 w-full" icon="evidence" onClick={() => goto('evidence', l[0]?.id)}>
        Trace evidence for {z.n}
      </Btn>
    </div>
  )
}

function SimDock() {
  const s = useS()
  const a = stats(null, s.items),
    b = stats(so(), s.items),
    id = 'scn_' + hs(JSON.stringify([s.items, so()])).slice(0, 6)
  const best = ranked()[0]
  const sl = (l: string, v: number, min: number, max: number, k: 'lateA' | 'lateB' | 'sup') => (
    <label className="block min-w-0 text-[10.5px] text-mu">
      <span className="flex justify-between">
        {l}
        <b className="text-tx">
          {v > 0 ? '+' : ''}
          {v}d
        </b>
      </span>
      <input type="range" min={min} max={max} value={v} onChange={(e) => setSim({ [k]: +e.target.value })} className="w-full" />
    </label>
  )
  return (
    <div data-ui className="glass rise absolute bottom-3 left-1/2 z-20 w-[min(620px,calc(100%-24px))] -translate-x-1/2 border-dashed border-[#3a67d6]! p-3">
      <div className="mb-1.5 flex items-center gap-2">
        <Icon n="scen" s={15} className="text-[#7fb2ff]" />
        <b className="text-[12.5px]">Simulation</b>
        <span className="text-[10.5px] text-mu">Scenario only. Does not change your real Cash Path.</span>
        <button className="ml-auto text-[11px] text-cy" onClick={() => nav('scen')}>
          More levers →
        </button>
      </div>
      <div className="grid grid-cols-[1fr_1fr_1fr_128px] items-end gap-3">
        {sl('Customer A pays late', s.sim.lateA, 0, 30, 'lateA')}
        {sl('Customer B pays late', s.sim.lateB, 0, 30, 'lateB')}
        {sl('Supplier A payment', s.sim.sup, -7, 30, 'sup')}
        <div>
          <label className="mb-1 flex items-center gap-1.5 text-[10.5px]">
            <input type="checkbox" checked={s.sim.rec.length > 0} onChange={(e) => setSim({ rec: e.target.checked && best ? [best.a.id] : [] })} />
            Recovery action
          </label>
          <Btn primary small className="w-full" onClick={() => runScenario()}>
            Run Scenario
          </Btn>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-3 text-[11px]">
        <span>
          Baseline min <b>{EG(a.mn)}</b>
        </span>
        <Icon n="chevR" s={12} className="text-mu" />
        <span>
          Scenario min <b style={{ color: b.mn < 150000 ? '#ff7a85' : '#34e0a0' }}>{EG(b.mn)}</b>
        </span>
        <span className="text-mu">{b.bd < 0 ? 'no breach' : 'breach ' + DT(b.bd)}</span>
        <span className="ml-auto font-mono text-[10px] text-dim">{id}</span>
      </div>
    </div>
  )
}

const IN_ST = ['Invoiced', 'Acknowledged', 'Due', 'Received', 'Reconciled']
const UN_ST = ['Estimated', 'Evidence', 'Invoiced', 'Due', 'Received']
const OUT_ST = ['Scheduled', 'Confirmed', 'Due', 'Paid', 'Reconciled']
function trackStage(x: Item, d: number, day: number, c: string) {
  const until = d - day
  if (x.t === 'out') return until < 0 ? 3 : until <= 3 ? 2 : c === 'committed' ? 1 : 0
  if (c === 'uncertain') return 0
  if (c === 'likely') return until < 0 ? 3 : 1
  return until < 0 ? 3 : until <= 5 ? 2 : 1
}

function Tracking({ id, setId }: { id: string | null; setId: (v: string) => void }) {
  const s = useS()
  const o = so()
  const f = s.FK[0]
  if (f) {
    return (
      <div className="flex h-full flex-col">
        <div className="flex items-center gap-2">
          <Icon n="truck" s={15} className="text-[#ffc400]" />
          <b className="text-[12.5px]">Action tracking</b>
          <span className="ml-auto font-mono text-[10px] text-mu">ACT-{f.a.id.toUpperCase()}</span>
        </div>
        <div className="mt-1 truncate text-[11.5px] text-sub">{f.a.n}</div>
        <Stepper className="mt-3" steps={STG.map((l) => ({ l }))} at={f.a.s} />
        <div className="mt-auto text-[10.5px] text-mu">Execution ≠ outcome: cash is counted only when the item changes in your records.</div>
      </div>
    )
  }
  const up = s.items.filter((x) => { const e = eff(x, o); return e.d >= s.day && e.c !== 'off' }).sort((a, b) => eff(a, o).d - eff(b, o).d)
  const x = (id && s.items.find((q) => q.id === id)) || up.find((q) => !s.sel || s.sel === 'core' || q.z === s.sel) || up[0]
  if (!x) return null
  const e = eff(x, o),
    st = x.t === 'out' ? OUT_ST : e.c === 'uncertain' ? UN_ST : IN_ST,
    at = trackStage(x, e.d, s.day, e.c)
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2">
        <Icon n="trend" s={15} className="text-cy" />
        <b className="text-[12.5px]">Cash movement tracking</b>
        <span className="ml-auto font-mono text-[10px] text-mu">{x.src.split('· ')[1] || x.id.toUpperCase()}</span>
      </div>
      <div className="mt-1 flex items-center gap-2 text-[11.5px]">
        <span className="truncate text-sub">{x.n}</span>
        <b style={{ color: amtC(x.t) }}>
          {sign(x.t)}
          {EG(e.a)}
        </b>
        <Chip tone={certTone(e.c)} className="ml-auto">
          {e.c}
        </Chip>
      </div>
      <Stepper className="mt-3" steps={st.map((l, i) => ({ l, s: i === 2 ? DT(e.d) : undefined }))} at={at} />
      <div className="mt-auto flex items-center gap-2 text-[10.5px] text-mu">
        <span>{ZONES[x.z].n} → Cash Core</span>
        <span className="ml-auto">{e.d - s.day >= 0 ? 'ETA ' + Math.round(e.d - s.day) + ' days' : 'Settled'}</span>
        <button className="text-cy" onClick={() => setId(up[(up.indexOf(x) + 1) % up.length].id)}>
          Next →
        </button>
      </div>
    </div>
  )
}

function FlowTable({ onPick }: { onPick: (x: Item) => void }) {
  const s = useS()
  const [tab, setTab] = useState<'in' | 'out' | 'act'>('in')
  const o = so()
  const win = s.items.filter((x) => { const e = eff(x, o); return e.d >= s.day && e.d <= s.day + H && e.c !== 'off' }).sort((a, b) => eff(a, o).d - eff(b, o).d)
  const ins = win.filter((x) => x.t === 'in'),
    outs = win.filter((x) => x.t === 'out')
  const rows = tab === 'in' ? ins : outs
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center">
        <Tabs value={tab} onChange={setTab} tabs={[{ v: 'in', l: 'Inflows', n: ins.length }, { v: 'out', l: 'Outflows', n: outs.length }, { v: 'act', l: 'Actions', n: s.ACT.filter((a) => a.s < 5).length }]} />
        <span className="ml-auto text-[10.5px] text-mu">Next 30 days</span>
      </div>
      <div className="scroll mt-1.5 min-h-0 flex-1">
        {tab === 'act'
          ? s.ACT.map((a) => (
              <button key={a.id} onClick={() => goto('actions', a.id)} className="flex w-full items-center gap-2.5 border-b border-line2 py-[5px] text-left text-[11.5px] hover:bg-[#0c1a3c]">
                <span className="w-[54px] font-mono text-[10px] text-mu">ACT-{a.id.toUpperCase()}</span>
                <span className="min-w-0 flex-1 truncate">{a.n}</span>
                <Chip tone={a.s >= 4 ? 'green' : a.s === 3 ? 'blue' : a.s === 2 ? 'orange' : 'gray'}>{a.disp ? 'En route' : STG[a.s]}</Chip>
                <Bar v={(a.s / 5) * 100} className="max-w-[46px]" />
              </button>
            ))
          : rows.map((x) => {
              const e = eff(x, o)
              return (
                <button key={x.id} onClick={() => onPick(x)} className="flex w-full items-center gap-2.5 border-b border-line2 py-[5px] text-left text-[11.5px] hover:bg-[#0c1a3c]">
                  <i className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: ZONES[x.z].c }} />
                  <span className="min-w-0 flex-1 truncate">{x.n}</span>
                  <span className="w-[44px] text-[10.5px] text-mu">{DT(e.d)}</span>
                  <Chip tone={certTone(e.c)}>{e.c}</Chip>
                  <b className="w-[46px] text-right" style={{ color: amtC(x.t) }}>
                    {sign(x.t)}
                    {kk(e.a)}
                  </b>
                  <Icon n="chevR" s={12} className="text-mu" />
                </button>
              )
            })}
      </div>
    </div>
  )
}

export default function CashWorld() {
  const s = useS()
  const r = useRef<WorldRenderer | null>(null)
  const [insOpen, setInsOpen] = useState(true)
  const [track, setTrack] = useState<string | null>(null)
  const [tilted, setTilted] = useState(false)
  const o = so(),
    now = cash(0, o),
    fut = cash(H, o, true),
    b = statsNow(o),
    L = levelAt(0, o)
  const cam = (f: (x: WorldRenderer) => void) => () => r.current && f(r.current)
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="relative mx-3 mt-3 min-h-[360px] flex-1 overflow-hidden rounded-xl border border-line bg-[#050b1a]">
        <WorldCanvas rref={r} />
        {/* KPI chips */}
        <div className="pointer-events-none absolute top-3 left-3 z-10 flex max-w-[calc(100%-420px)] flex-wrap gap-2 max-[1180px]:max-w-[calc(100%-80px)] [&>*]:pointer-events-auto">
          <KpiChip l="Cash Now" v={EG(now)} sub={<span className="inline-flex items-center gap-1"><span className="rounded px-1 text-[9px] font-bold" style={{ background: LVC[L].bg, color: LVC[L].fg }}>{L.toUpperCase()}</span>{s.day !== 0 && ' · ' + DT(s.day) + ' ' + kk(cash(s.day, o))}</span>} icon="trend" tint="#0d6a50" onClick={() => goto('cashnow')} />
          <KpiChip l="Cash Ahead · 30d" v={EG(fut)} sub={(fut >= now ? '+' : '') + Math.round((fut / now - 1) * 100) + '% expected'} icon="home" tint="#1a4fb8" onClick={() => goto('ahead')} />
          <KpiChip l="Next Pressure" v={b.bd < 0 ? 'None' : b.bd + ' days'} sub={b.bd < 0 ? 'In the next 30 days' : 'Buffer breach ' + DT(b.bd)} icon="alert" tint="#b8581a" onClick={() => { sel('core') }} />
          <KpiChip l="Strategic Outlook" v={EG(fut + RECUR)} sub="in 60 days (assumption)" icon="outlook" tint="#4a35a8" onClick={() => goto('outlook')} />
        </div>
        {/* mode banner */}
        {s.mode === 2 && (
          <div data-ui className="glass absolute top-[78px] left-3 z-10 flex items-center gap-2 px-3 py-1.5 text-[11.5px]">
            <Icon n="replay" s={14} className="text-li" /> Replaying what Thirvive believed · {DT(s.day)}
          </div>
        )}
        {/* legend */}
        <div data-ui className="glass absolute bottom-3 left-3 z-10 flex items-center gap-4 px-3 py-2 text-[11px]">
          {[['Healthy', '#22e0a0'], ['Watch', '#f5d34a'], ['Pressure', '#ff8a3d'], ['Critical', '#ff4d5a']].map(([l, c]) => (
            <span key={l} className="flex items-center gap-1.5">
              <i className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />
              {l}
            </span>
          ))}
          <span className="h-3 w-px bg-line" />
          <span className="flex items-center gap-1.5 text-mu">
            <i className="h-2.5 w-4 rounded-full bg-[#22e0a0] opacity-60" /> committed
          </span>
          <span className="flex items-center gap-1.5 text-mu">
            <i className="h-2.5 w-4 rounded-full border border-dashed border-[#7fb2ff]" /> scenario
          </span>
        </div>
        {/* camera controls */}
        <div data-ui className="glass absolute top-3 z-10 flex flex-col p-1 transition-all" style={{ right: insOpen ? 368 : 12 }}>
          <CamBtn n="plus" l="Zoom in (+)" onClick={cam((x) => x.zoomAt(1.3))} />
          <CamBtn n="minus" l="Zoom out (−)" onClick={cam((x) => x.zoomAt(1 / 1.3))} />
          <i className="mx-1.5 my-0.5 h-px bg-line" />
          <CamBtn n="rotL" l="Rotate left (Q)" onClick={cam((x) => x.rotate(Math.PI / 4))} />
          <CamBtn n="rotR" l="Rotate right (E)" onClick={cam((x) => x.rotate(-Math.PI / 4))} />
          <CamBtn n="tilt" l="Toggle tilt" on={tilted} onClick={cam((x) => { x.tgt.pitch = tilted ? (31 * Math.PI) / 180 : (48 * Math.PI) / 180; setTilted(!tilted) })} />
          <i className="mx-1.5 my-0.5 h-px bg-line" />
          <CamBtn n="focus" l="Focus selection" onClick={cam((x) => x.focus(S.sel || 'core'))} />
          <CamBtn n="home" l="Reset overview (H)" onClick={cam((x) => { x.home(); setTilted(false) })} />
        </div>
        {/* inspector */}
        {insOpen ? (
          <aside data-ui className="glass rise scroll absolute top-3 right-3 bottom-3 z-20 w-[344px] p-3.5" style={{ bottom: s.mode === 1 ? 12 : 12 }}>
            {s.sel ? (
              <Inspector k={s.sel} />
            ) : (
              <InspectorPanelDefault onCollapse={() => setInsOpen(false)} />
            )}
            {s.sel && (
              <button onClick={() => setInsOpen(false)} className="absolute top-3.5 right-11 grid h-7 w-7 place-items-center rounded-md text-mu hover:bg-[#12285a] hover:text-white" aria-label="Collapse inspector" title="Collapse inspector">
                <Icon n="chevR" s={14} />
              </button>
            )}
          </aside>
        ) : (
          <button data-ui onClick={() => setInsOpen(true)} className="glass absolute top-3 right-3 z-20 flex items-center gap-2 px-3 py-2 text-[12px] font-semibold hover:border-[#3d86ff]">
            <Icon n="panel" s={15} /> {s.sel ? ZONES[s.sel].n : 'Analyst'}
          </button>
        )}
        {s.mode === 1 && <SimDock />}
        <div className="pointer-events-none absolute right-3 bottom-3 z-10 text-[10px] text-dim" style={{ right: insOpen ? 368 : 12 }}>
          Drag pan · Right-drag rotate · Scroll zoom · Q/E · H
        </div>
      </div>
      {/* bottom dock */}
      <div className="grid h-[178px] shrink-0 grid-cols-[1.4fr_1fr_1.1fr] gap-3 p-3 max-[1180px]:grid-cols-[1.3fr_1fr]">
        <div className="panel flex min-w-0 flex-col px-4 py-3">
          <div className="flex items-center gap-2">
            <b className="text-[12.5px]">Time Control</b>
            <Chip tone={s.mode === 0 ? 'green' : s.mode === 1 ? 'blue' : 'violet'}>{['Live', 'Simulate', 'Replay'][s.mode]}</Chip>
            <span className="ml-auto text-[10.5px] text-mu">Past 14 days · next 30 days</span>
          </div>
          <TimeControl className="mt-1.5" />
          <div className="mt-auto grid grid-cols-3 gap-2 text-[11px]">
            <span>
              <span className="text-mu">Safe cash · {DT(s.day)}</span>
              <b className="block" style={{ color: cash(s.day, o) < 150000 ? '#ff7a85' : '#34e0a0' }}>{EG(cash(s.day, o))}</b>
            </span>
            <span>
              <span className="text-mu">Expected</span>
              <b className="block">{EG(cash(s.day, o, true))}</b>
            </span>
            <span>
              <span className="text-mu">Lowest · 30d</span>
              <b className="block">
                {EG(b.mn)} <span className="font-normal text-mu">{DT(b.at)}</span>
              </b>
            </span>
          </div>
        </div>
        <div className="panel min-w-0 px-4 py-3">
          <Tracking id={track} setId={setTrack} />
        </div>
        <div className="panel min-w-0 px-4 py-3 max-[1180px]:hidden">
          <FlowTable onPick={(x) => { setTrack(x.id); sel(x.z); setInsOpen(true) }} />
        </div>
      </div>
    </div>
  )
}

function InspectorPanelDefault({ onCollapse }: { onCollapse: () => void }) {
  const [tab, setTab] = useState<'analyst' | 'objective'>('analyst')
  return (
    <div>
      <div className="mb-3 flex items-center">
        <Tabs value={tab} onChange={setTab} tabs={[{ v: 'analyst', l: 'Analyst' }, { v: 'objective', l: 'Objective' }]} />
        <button onClick={onCollapse} className="ml-auto grid h-7 w-7 place-items-center rounded-md text-mu hover:bg-[#12285a] hover:text-white" aria-label="Collapse inspector">
          <Icon n="chevR" s={14} />
        </button>
      </div>
      {tab === 'analyst' ? <Analyst /> : <Objective />}
      <div className="mt-4 rounded-lg border border-dashed border-line px-3 py-2 text-[11px] text-mu">Select any building or flow on the map to inspect it. Highlighted routes show where its cash travels.</div>
    </div>
  )
}
