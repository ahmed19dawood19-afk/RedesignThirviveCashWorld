import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { S, clockStr, emit, levelAt, nav, setMode, statsNow, useS, type Screen, evidence, item } from '../model/store'
import { DT, EG, ZONES } from '../model/engine'
import { Btn, Chip, Icon, KpiStrip, Seg, type Kpi } from './kit'

export const NAV: [string, [Screen, string][]][] = [
  ['OPERATE', [['world', 'Cash World'], ['cashnow', 'Cash Now'], ['ahead', 'Cash Ahead'], ['outlook', 'Strategic Outlook']]],
  ['PROVE', [['evidence', 'Evidence'], ['health', 'Data Health'], ['audit', 'Audit']]],
  ['GROW', [['scen', 'Scenarios'], ['recovery', 'Revenue Recovery'], ['prot', 'Protection']]],
  ['MANAGE', [['actions', 'Actions'], ['outc', 'Outcomes'], ['conn', 'Connections'], ['mcp', 'AI / MCP']]],
]
export const TITLE: Record<Screen, string> = Object.fromEntries(NAV.flatMap((g) => g[1])) as Record<Screen, string>
const MODE_SCREENS: Screen[] = ['world', 'cashnow', 'ahead', 'outlook', 'scen', 'prot', 'recovery']

/** Cross-workspace selection hand-off (search, notifications, deep links) */
export function goto(screen: Screen, id?: string) {
  S.nav = screen
  S.pick = id ? { s: screen, id } : null
  emit()
}
export function usePick(screen: Screen, init: string | null): [string | null, (v: string | null) => void] {
  const s = useS()
  const [v, setV] = useState<string | null>(() => (s.pick && s.pick.s === screen ? s.pick.id : init))
  const pk = s.pick
  useEffect(() => {
    if (pk && pk.s === screen) {
      setV(pk.id)
      s.pick = null
    }
  }, [pk, screen, s])
  return [v, setV]
}

export function Logo({ s = 30 }: { s?: number }) {
  return (
    <svg width={s} height={s * 1.1} viewBox="0 0 38 42" aria-hidden="true">
      <path d="M3 8l10-6 10 6v10L13 24 3 18z" fill="#2f7bff" />
      <path d="M13 24l10-6 10 6v10l-10 6-10-6z" fill="#22d3ee" />
      <path d="M13 2v22" stroke="#0b1d3f" strokeWidth="2" />
    </svg>
  )
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'Q', 'W', 'E', 'R']

/** Screen hotkeys (1–9, 0, Q, W, E, R). Navigation UI itself is pending a new placement. */
export function Hotkeys() {
  useEffect(() => {
    const flat = NAV.flatMap(([, it]) => it.map(([k]) => k))
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return
      const i = KEYS.indexOf(e.key.toUpperCase())
      if (i >= 0 && flat[i]) nav(flat[i])
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])
  return null
}

const REALMS: Record<string, { n: string; c: string; glyph: string }> = {
  OPERATE: { n: 'Cash City', c: '#22d3ee', glyph: 'world' },
  PROVE: { n: 'Truth Vault', c: '#7fb2ff', glyph: 'shield' },
  GROW: { n: 'Growth Forge', c: '#22e0a0', glyph: 'spark' },
  MANAGE: { n: 'Command Keep', c: '#f5b02e', glyph: 'target' },
}
const realmOf = (k: Screen) => NAV.find(([, it]) => it.some(([x]) => x === k))![0]

/** Game-style radial menu (weapon wheel). Tab or the launcher opens it; hotkeys work inside. */
export function Radial() {
  const s = useS()
  const [open, setOpen] = useState(false)
  const [hv, setHv] = useState<Screen | null>(null)
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (/INPUT|TEXTAREA|SELECT/.test(t.tagName)) return
      if (e.key === 'Tab') {
        e.preventDefault()
        setOpen((o) => !o)
      } else if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])
  useEffect(() => setOpen(false), [s.nav])
  // Layout: 14 screens + one gap slot between realms
  const R = 210, IN = 118
  const slots: { k: Screen; l: string; g: string; a: number; key: string }[] = []
  const arcs: { g: string; a0: number; a1: number }[] = []
  const step = 360 / (14 + NAV.length)
  let slot = 0, n = 0
  NAV.forEach(([g, it]) => {
    const a0 = slot * step - 90 - step / 2
    it.forEach(([k, l]) => slots.push({ k, l, g, a: slot++ * step - 90, key: KEYS[n++] }))
    arcs.push({ g, a0, a1: (slot - 1) * step - 90 + step / 2 })
    slot++
  })
  const P = (a: number, r: number) => [Math.cos((a * Math.PI) / 180) * r, Math.sin((a * Math.PI) / 180) * r]
  const arc = (a0: number, a1: number, r: number) => {
    const [x0, y0] = P(a0, r), [x1, y1] = P(a1, r)
    return `M${x0} ${y0}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`
  }
  const cur = slots.find((x) => x.k === s.nav)!
  const focus = slots.find((x) => x.k === hv) || cur
  const pend = s.ACT.filter((a) => a.s === 2).length
  const quest: Partial<Record<Screen, boolean>> = { actions: pend > 0, health: s.hl.m > 8 }
  return (
    <>
      <button onClick={() => setOpen(true)} className="fixed bottom-4 left-4 z-40 flex items-center gap-2.5 rounded-full border bg-[#071027ee] py-1.5 pr-3.5 pl-1.5 shadow-[0_10px_30px_#000a] backdrop-blur hover:scale-[1.03]" style={{ borderColor: REALMS[cur.g].c + '99' }} title="Open realm wheel (Tab)">
        <span className="wheel-spin grid h-9 w-9 place-items-center rounded-full" style={{ background: 'conic-gradient(#22d3ee 0 28%,#7fb2ff 0 50%,#22e0a0 0 72%,#f5b02e 0)' }}>
          <span className="grid h-7 w-7 place-items-center rounded-full bg-[#071027]" style={{ color: REALMS[cur.g].c }}>
            <Icon n={cur.k} s={15} w={1.9} />
          </span>
        </span>
        <span className="text-left leading-tight">
          <span className="block text-[9px] font-bold tracking-[.14em]" style={{ color: REALMS[cur.g].c }}>{REALMS[cur.g].n.toUpperCase()}</span>
          <span className="block text-[12px] font-semibold">{cur.l}</span>
        </span>
        <kbd className="ml-1 rounded border border-[#2a4c9a] px-1.5 font-mono text-[9.5px] text-[#9fb3e0]">Tab</kbd>
        {pend > 0 && <span className="absolute -top-1 left-8 grid h-4 w-4 place-items-center rounded-full bg-[#ffc400] text-[9px] font-black text-[#2a1600]">!</span>}
      </button>
      {open && (
        <div className="wheel-fade fixed inset-0 z-50 grid place-items-center bg-[radial-gradient(circle,#061433cc,#020610f2_70%)] backdrop-blur-[3px]" onClick={() => setOpen(false)}>
          <div className="wheel-pop relative h-[520px] w-[520px]" onClick={(e) => e.stopPropagation()}>
            <svg viewBox="-260 -260 520 520" className="absolute inset-0">
              <circle r={R} fill="none" stroke="#12285a" strokeWidth="1" strokeDasharray="2 6" />
              {arcs.map((a) => {
                const on = a.g === focus.g
                return (
                  <g key={a.g} opacity={on ? 1 : 0.45}>
                    <path d={arc(a.a0 + 2, a.a1 - 2, IN)} fill="none" stroke={REALMS[a.g].c} strokeWidth={on ? 30 : 24} strokeOpacity={on ? 0.28 : 0.14} />
                    <path d={arc(a.a0 + 2, a.a1 - 2, R + 44)} fill="none" stroke={REALMS[a.g].c} strokeWidth="2" strokeLinecap="round" />
                  </g>
                )
              })}
            </svg>
            {arcs.map((a) => {
              const [x, y] = P((a.a0 + a.a1) / 2, IN)
              return (
                <div key={a.g} className="pointer-events-none absolute flex -translate-1/2 flex-col items-center text-[8.5px] font-bold tracking-[.12em]" style={{ left: 260 + x, top: 260 + y, color: REALMS[a.g].c }}>
                  <Icon n={REALMS[a.g].glyph} s={13} w={2} />
                  {REALMS[a.g].n.split(' ')[1].toUpperCase()}
                </div>
              )
            })}
            {slots.map((x) => {
              const [px, py] = P(x.a, R)
              const c = REALMS[x.g].c
              const on = x.k === s.nav, h = x.k === hv
              return (
                <button key={x.k} onMouseEnter={() => setHv(x.k)} onMouseLeave={() => setHv(null)} onFocus={() => setHv(x.k)} onClick={() => nav(x.k)} aria-label={x.l} className="absolute grid h-[62px] w-[62px] -translate-1/2 place-items-center rounded-full border-2 transition-transform duration-150" style={{ left: 260 + px, top: 260 + py, borderColor: on || h ? c : c + '55', background: on ? 'radial-gradient(circle at 50% 35%,' + c + '77,#0a1a40 75%)' : h ? '#10265a' : '#081633', color: on ? '#fff' : c, transform: `translate(-50%,-50%) scale(${h ? 1.18 : 1})`, boxShadow: on || h ? '0 0 22px ' + c + '88' : 'none' }}>
                  <Icon n={x.k} s={22} w={1.7} />
                  <span className="absolute -bottom-1.5 rounded bg-[#050b1c] px-1 font-mono text-[8.5px] text-[#8ea3cb] ring-1 ring-[#1a3270]">{x.key}</span>
                  {quest[x.k] && <span className="quest-bob absolute -top-1 -right-1 grid h-[17px] w-[17px] place-items-center rounded-full bg-[#ffc400] text-[10px] font-black text-[#2a1600] shadow-[0_0_10px_#ffc400]">!</span>}
                </button>
              )
            })}
            {/* hub */}
            <div className="absolute top-1/2 left-1/2 grid h-[150px] w-[150px] -translate-1/2 place-items-center rounded-full border text-center" style={{ borderColor: REALMS[focus.g].c + '88', background: 'radial-gradient(circle,#0d2357,#050b1c)', boxShadow: '0 0 40px ' + REALMS[focus.g].c + '33 inset' }}>
              <div>
                <div className="text-[9px] font-bold tracking-[.16em]" style={{ color: REALMS[focus.g].c }}>{REALMS[focus.g].n.toUpperCase()}</div>
                <div className="mt-1 px-3 text-[15px] leading-tight font-semibold">{focus.l}</div>
                <div className="mt-1.5 text-[10px] text-[#8ea3cb]">{focus.k === s.nav ? 'You are here' : 'Press ' + focus.key + ' or click'}</div>
              </div>
            </div>
            <div className="absolute -bottom-6 left-0 w-full text-center text-[10.5px] text-[#6f84b4]">Tab / Esc to close · number keys jump directly</div>
          </div>
        </div>
      )}
    </>
  )
}
void realmOf

function useAlerts() {
  const s = useS()
  const b = statsNow()
  const a: { t: string; d: string; tone: 'red' | 'orange' | 'yellow' | 'violet' | 'blue'; go: () => void }[] = []
  if (b.bd >= 0) a.push({ t: 'Buffer breach projected ' + DT(b.bd), d: 'Safe cash ' + EG(b.mn) + ' · gap ' + EG(b.gap), tone: 'red', go: () => goto('cashnow') })
  s.ACT.filter((x) => x.s === 2).forEach((x) => a.push({ t: 'Awaiting your approval', d: x.n, tone: 'orange', go: () => goto('actions', x.id) }))
  if (item('dep').c !== 'committed') a.push({ t: 'Missing evidence', d: 'New client deposit has no invoice', tone: 'violet', go: () => goto('health', 'dep') })
  a.push({ t: 'Ledger conflict', d: 'Bank vs QuickBooks differ by EGP 2,000', tone: 'yellow', go: () => goto('evidence', 'E-0002') })
  return a
}

export function TopBar() {
  const s = useS()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<'search' | 'bell' | null>(null)
  const inp = useRef<HTMLInputElement>(null)
  const alerts = useAlerts()
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault()
        inp.current?.focus()
        setOpen('search')
      }
      if (e.key === 'Escape') setOpen(null)
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])
  const results = useMemo(() => {
    const l = q.trim().toLowerCase()
    if (!l) return []
    const r: { k: string; t: string; sub: string; icon: string; go: () => void }[] = []
    NAV.flatMap((g) => g[1]).forEach(([k, n]) => n.toLowerCase().includes(l) && r.push({ k: 'w' + k, t: n, sub: 'Workspace', icon: k, go: () => goto(k) }))
    ;(Object.keys(ZONES) as (keyof typeof ZONES)[]).forEach((k) => ZONES[k].n.toLowerCase().includes(l) && r.push({ k: 'z' + k, t: ZONES[k].n, sub: 'Entity · Cash World', icon: 'world', go: () => { goto('world'); S.sel = k; S.focusKey = k; S.focus++; emit() } }))
    s.items.forEach((x) => (x.n.toLowerCase().includes(l) || x.src.toLowerCase().includes(l)) && r.push({ k: 'i' + x.id, t: x.n + ' · ' + (x.t === 'in' ? '+' : '−') + EG(x.a), sub: DT(x.d) + ' · ' + x.c + ' · ' + x.src, icon: 'cashnow', go: () => goto('cashnow', x.id) }))
    s.ACT.forEach((a) => a.n.toLowerCase().includes(l) && r.push({ k: 'a' + a.id, t: a.n, sub: 'Action', icon: 'actions', go: () => goto('actions', a.id) }))
    evidence().forEach((e) => (e.ref.toLowerCase().includes(l) || e.id.toLowerCase().includes(l)) && r.push({ k: 'e' + e.id, t: e.type + ' · ' + e.ref, sub: 'Evidence ' + e.id + ' · ' + e.state, icon: 'evidence', go: () => goto('evidence', e.id) }))
    return r.slice(0, 9)
  }, [q, s.items, s.ACT])
  const L = levelAt(0, null)
  return (
    <header className="relative z-40 flex h-[54px] shrink-0 items-center gap-3 border-b border-line2 bg-deep px-4">
      <div className="flex min-w-0 items-center gap-2.5">
        <i className="grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full" style={{ background: L === 'safe' ? '#1d6b4f' : '#6b3a1d' }}>
          <i className="h-2 w-2 rounded-full" style={{ background: L === 'safe' ? '#34e0a0' : '#ff9a52' }} />
        </i>
        <h1 className="truncate text-[16px] font-semibold">{TITLE[s.nav]}</h1>
      </div>
      {MODE_SCREENS.includes(s.nav) && (
        <div className="ml-2 flex items-center gap-2">
          <Seg value={s.mode} onChange={(v) => setMode(v)} options={[{ v: 0, l: 'Live' }, { v: 1, l: 'Simulate' }, { v: 2, l: 'Replay' }]} />
          {s.mode === 1 && <Chip tone="blue" dot>Scenario only · real Cash Path unchanged</Chip>}
          {s.mode === 2 && <Chip tone="violet" dot>Replaying {DT(s.day)}</Chip>}
        </div>
      )}
      <div className="ml-auto flex items-center gap-2.5">
        <div className="relative max-[1100px]:hidden">
          <div className="flex h-8 w-[260px] items-center gap-2 rounded-lg border border-line bg-[#07132e] px-2.5 text-mu focus-within:border-[#2f7bff]">
            <Icon n="search" s={14} />
            <input
              ref={inp}
              value={q}
              onChange={(e) => { setQ(e.target.value); setOpen('search') }}
              onFocus={() => setOpen('search')}
              onKeyDown={(e) => { if (e.key === 'Enter' && results[0]) { results[0].go(); setOpen(null); setQ('') } }}
              placeholder="Search entities, invoices, actions…"
              aria-label="Search"
              className="min-w-0 flex-1 bg-transparent text-[12px] text-tx outline-none placeholder:text-dim"
            />
            <kbd className="rounded border border-line px-1 text-[10px]">/</kbd>
          </div>
          {open === 'search' && q && (
            <div className="glass rise absolute top-10 right-0 w-[360px] p-1.5">
              {results.length ? results.map((r) => (
                <button key={r.k} onClick={() => { r.go(); setOpen(null); setQ('') }} className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left hover:bg-[#12285a]">
                  <Icon n={r.icon} s={15} className="text-[#7fb2ff]" />
                  <span className="min-w-0">
                    <span className="block truncate text-[12px]">{r.t}</span>
                    <span className="block truncate text-[10.5px] text-mu">{r.sub}</span>
                  </span>
                </button>
              )) : <div className="px-2 py-3 text-[12px] text-mu">No matches</div>}
            </div>
          )}
        </div>
        <div className="relative">
          <button onClick={() => setOpen(open === 'bell' ? null : 'bell')} aria-label="Notifications" className="relative grid h-8 w-8 place-items-center rounded-lg text-[#cfdcff] hover:bg-[#0e1c40]">
            <Icon n="bell" s={17} />
            {alerts.length > 0 && <i className="absolute top-1 right-1 grid h-3.5 min-w-3.5 place-items-center rounded-full bg-rd px-0.5 text-[9px] font-bold text-white not-italic">{alerts.length}</i>}
          </button>
          {open === 'bell' && (
            <div className="glass rise absolute top-10 right-0 w-[320px] p-2">
              <div className="eyebrow px-1.5 pb-1.5">Needs attention</div>
              {alerts.map((a, i) => (
                <button key={i} onClick={() => { a.go(); setOpen(null) }} className="flex w-full items-start gap-2.5 rounded-md px-1.5 py-1.5 text-left hover:bg-[#12285a]">
                  <Chip tone={a.tone}>{a.tone === 'red' ? '!' : '•'}</Chip>
                  <span className="min-w-0">
                    <span className="block text-[12px] font-semibold">{a.t}</span>
                    <span className="block truncate text-[11px] text-mu">{a.d}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="h-7 w-px bg-line" />
        <div className="flex items-center gap-2 rounded-lg border border-line bg-[#07132e] py-1 pr-2.5 pl-1 max-[1300px]:hidden">
          <span className="grid h-6 w-7 place-items-center rounded-md bg-[#1d4fc4] text-[9.5px] font-bold">EGP</span>
          <span className="leading-tight">
            <span className="block text-[11.5px] font-semibold">Main business · Cairo</span>
            <span className="block text-[9.5px] text-mu">3 sources · buffer EGP 150K</span>
          </span>
        </div>
        <span className="flex items-center gap-1.5 rounded-md bg-[rgba(34,224,160,.12)] px-2 py-1 text-[11px] font-semibold text-[#38f0a8]">
          <i className="pulse h-1.5 w-1.5 rounded-full bg-gr" />
          {s.mode === 0 ? 'Live' : s.mode === 1 ? 'Sim' : 'Replay'} {clockStr()}
        </span>
        <span className="flex items-center gap-1 text-[11px] text-sub max-[1400px]:hidden" title="Cairo · 28°C sunny">
          <Icon n="sun" s={14} className="text-[#ffc94a]" />
          28°C
        </span>
        <div className="h-7 w-px bg-line" />
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-full border border-[#2a56b8] bg-[#16306d] text-[12px] font-semibold">AC</span>
          <span className="leading-tight max-[1240px]:hidden">
            <span className="block text-[12px] font-medium">Alex Chen</span>
            <span className="block text-[10px] text-mu">Business Owner</span>
          </span>
          <Icon n="chev" s={14} className="text-mu" />
        </div>
      </div>
      {open && <div className="fixed inset-0 -z-10" onClick={() => setOpen(null)} />}
    </header>
  )
}

/** Shared command-center layout: KPI strip, central workspace, bottom tracking, collapsible inspector. */
export function Workspace({ kpis, main, bottom, right, rightKey, bottomH = 196, rightW = 352 }: { kpis?: Kpi[]; main: ReactNode; bottom?: ReactNode; right?: ReactNode; rightKey?: unknown; bottomH?: number; rightW?: number }) {
  const [open, setOpen] = useState(true)
  useEffect(() => {
    if (rightKey !== undefined && rightKey !== null) setOpen(true)
  }, [rightKey])
  return (
    <div className="relative flex h-full min-h-0 gap-3 p-3">
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        {kpis && <KpiStrip items={kpis} />}
        <div className="panel relative min-h-[280px] flex-1 overflow-hidden">{main}</div>
        {bottom && (
          <div className="panel shrink-0 overflow-hidden" style={{ height: bottomH }}>
            {bottom}
          </div>
        )}
      </div>
      {right && (open ? (
        <aside className="panel rise scroll relative shrink-0 p-3.5 max-[1180px]:absolute max-[1180px]:top-3 max-[1180px]:right-3 max-[1180px]:bottom-3 max-[1180px]:z-30 max-[1180px]:shadow-2xl" style={{ width: rightW }}>
          <button onClick={() => setOpen(false)} aria-label="Collapse panel" title="Collapse panel" className="absolute top-3 right-3 z-10 grid h-7 w-7 place-items-center rounded-md text-mu hover:bg-[#12285a] hover:text-white">
            <Icon n="chevR" s={14} />
          </button>
          {right}
        </aside>
      ) : (
        <button onClick={() => setOpen(true)} className="panel flex w-9 shrink-0 flex-col items-center gap-2 py-3 text-mu hover:text-white" aria-label="Open details panel">
          <Icon n="panel" s={16} />
          <span className="text-[10.5px] font-semibold [writing-mode:vertical-rl]">Details</span>
        </button>
      ))}
    </div>
  )
}

export function Toast() {
  const s = useS()
  const [vis, setVis] = useState(false)
  const id = s.toast?.id
  useEffect(() => {
    if (!id) return
    setVis(true)
    const t = setTimeout(() => setVis(false), 3400)
    return () => clearTimeout(t)
  }, [id])
  if (!s.toast) return null
  return (
    <div className={'pointer-events-none fixed top-[64px] left-1/2 z-[60] max-w-[680px] -translate-x-1/2 rounded-[10px] border border-[#2f7bff] bg-[#14306e] px-4 py-2.5 text-[12.5px] shadow-[0_10px_30px_#000a] transition duration-300 ' + (vis ? 'translate-y-0 opacity-100' : '-translate-y-3 opacity-0')}>
      {s.toast.m}
    </div>
  )
}

export function PanelTitle({ title, sub, right }: { title: ReactNode; sub?: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex shrink-0 items-center gap-3 border-b border-line2 px-4 py-2.5">
      <div className="min-w-0">
        <div className="truncate text-[13.5px] font-semibold">{title}</div>
        {sub && <div className="truncate text-[11px] text-mu">{sub}</div>}
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-2">{right}</div>
    </div>
  )
}
export { Btn }
