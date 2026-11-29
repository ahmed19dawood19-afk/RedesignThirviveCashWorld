import { useSyncExternalStore } from 'react'
import {
  ACT0, BASE, BUF, DT, EG, H, kk, type Act, type EntityKey, type Item, type Sim, type Stats,
  SIM0, STG, cashAt, eff, hs, lvl, nextB, rank, stats, type Level, evidenceFor, LC,
} from './engine'

export type Screen =
  | 'world' | 'cashnow' | 'ahead' | 'outlook' | 'evidence' | 'health' | 'audit'
  | 'scen' | 'recovery' | 'prot' | 'actions' | 'outc' | 'conn' | 'mcp'

export interface Run {
  id: number
  type: string
  its: Item[]
  o: Sim | null
  r: Stats
  hash: string
  note?: string
  t: number
}
export interface Fork {
  a: Act
  k: string
  p: number
  done?: boolean
}
export interface AuditEv {
  id: number
  t: number // simulated minutes since Mar 19 00:00 (negative = past)
  kind: 'Import' | 'Sync' | 'Scenario run' | 'Assumption' | 'Action' | 'Execution' | 'Outcome' | 'Replay' | 'Mode' | 'Analyst'
  actor: string
  source: string
  title: string
  prior?: string
  next?: string
  objects: string[]
  run?: number
}
export interface ToolCall {
  id: number
  t: number
  tool: string
  cls: 'read' | 'scenario' | 'prepare'
  q: string
  ok: boolean
}

export const S = {
  items: [] as Item[],
  ACT: [] as Act[],
  day: 0,
  mode: 0,
  sel: null as EntityKey | null,
  playing: false,
  sim: SIM0(),
  LOG: [] as string[],
  runs: [] as Run[],
  hl: { k: 78, m: 12, s: 6, c: 4 },
  qa: null as null | { q: string; a: string; t: string[] },
  warn: -1,
  FK: [] as Fork[],
  AP: false,
  nav: 'world' as Screen,
  toast: null as null | { m: string; id: number },
  audit: [] as AuditEv[],
  tools: [] as ToolCall[],
  clock: 9 * 60 + 40, // 09:40 local, advances with real time
  focus: 0, // incremented to ask the camera to re-fly
  focusKey: 'wide' as string,
  pick: null as null | { s: Screen; id: string },
  plan: { ids: [] as string[], base: '', saved: null as null | number },
  fund: 0, // funding status index for the facility
}

let ver = 0
const ls = new Set<() => void>()
export const emit = () => {
  ver++
  ls.forEach((l) => l())
}
const sub = (l: () => void) => {
  ls.add(l)
  return () => ls.delete(l)
}
export function useS() {
  useSyncExternalStore(sub, () => ver)
  return S
}

export const so = (): Sim | null => (S.mode === 1 ? S.sim : null)
export const statsNow = (o: Sim | null = null, h = H) => stats(o, S.items, h)
export const cash = (d: number, o: Sim | null = null, exp = false) => cashAt(d, o, exp, S.items)
export const levelAt = (d = S.day, o: Sim | null = so()): Level => lvl(o, d, S.items)
export const ranked = () => rank(S.ACT, S.items)
export const evidence = () => evidenceFor(S.items)
export const item = (id: string) => S.items.find((x) => x.id === id)!

let aid = 1
export function audit(e: Omit<AuditEv, 'id' | 't'> & { t?: number }) {
  S.audit.push({ id: aid++, t: e.t ?? S.day * 1440 + S.clock, ...e })
}
let tid = 1
const toolLog = (tools: string[], q: string) => {
  tools.forEach((t) => S.tools.push({ id: tid++, t: S.clock, tool: t.replace('()', ''), cls: /run_|compare/.test(t) ? 'scenario' : /prepare/.test(t) ? 'prepare' : 'read', q, ok: true }))
}

export function toast(m: string) {
  S.toast = { m, id: Date.now() }
  emit()
}

export function mkRun(type: string, o: Sim | null, note?: string) {
  const its = S.items.map((x) => ({ ...x }))
  const r = stats(o, its)
  const id = 104 + S.runs.length
  S.runs.push({ id, type, its, o: o ? JSON.parse(JSON.stringify(o)) : null, r, hash: hs(JSON.stringify([its, o])), note, t: S.day * 1440 + S.clock })
  audit({ kind: 'Scenario run', actor: o ? 'Alex Chen' : 'Thirvive Analyst', source: 'Decision engine · policy-14 · cal-7', title: 'Decision run #' + id + ' · ' + type, next: 'min ' + EG(r.mn) + (r.bd < 0 ? ' · no breach' : ' · breach ' + DT(r.bd)), objects: o ? ['Scenario', ...(o.rec || [])] : ['Cash Path'], run: id })
  return id
}

export function reset() {
  S.items = BASE.map((x) => ({ ...x }))
  S.ACT = ACT0.map((a) => ({ ...a, s: 0 }))
  S.sim = SIM0()
  S.LOG = []
  S.hl = { k: 78, m: 12, s: 6, c: 4 }
  S.runs = []
  S.audit = []
  aid = 1
  // Seeded history — actual facts imported before today
  audit({ t: -14 * 1440 + 480, kind: 'Import', actor: 'CIB bank feed', source: 'Bank API', title: 'Opening balance imported', next: EG(235000), objects: ['Cash Core', 'E-0001'] })
  audit({ t: -10 * 1440 + 650, kind: 'Import', actor: 'CIB bank feed', source: 'Bank API', title: 'Customer D payment received', prior: 'Expected', next: 'Actual +EGP 60,000', objects: ['Customer D', 'h1'] })
  audit({ t: -10 * 1440 + 700, kind: 'Outcome', actor: 'System', source: 'Outcome verifier', title: 'Decision verified: Chase Customer D overdue invoice', prior: 'Executed', next: 'Verified · EGP 60,000', objects: ['p1'] })
  audit({ t: -7 * 1440 + 600, kind: 'Import', actor: 'CIB bank feed', source: 'Bank API', title: 'Supplier D payment settled', prior: 'Confirmed obligation', next: 'Actual −EGP 55,000', objects: ['Supplier D', 'h2'] })
  audit({ t: -6 * 1440 + 540, kind: 'Outcome', actor: 'System', source: 'Outcome verifier', title: 'Discrepancy: Supplier D discount 2% vs 3%', prior: 'Expected EGP 1,650', next: 'Realized EGP 1,100', objects: ['p2'] })
  audit({ t: -42 * 1440 + 900, kind: 'Assumption', actor: 'Alex Chen', source: 'Owner input', title: 'New client deposit estimated', next: 'EGP 45,000 · Apr 13 · uncertain', objects: ['dep'] })
  audit({ t: -1 * 1440 + 1290, kind: 'Sync', actor: 'QuickBooks sync', source: 'QuickBooks Online', title: 'Ledger synced · 214 records', next: '2 changes, 1 conflict', objects: ['E-0002'] })
  audit({ t: 9 * 60 + 10, kind: 'Import', actor: 'QuickBooks sync', source: 'QuickBooks Online', title: 'New invoice imported', next: 'INV-1061 · +EGP 60,000', objects: ['cD2'] })
  audit({ t: 9 * 60 + 20, kind: 'Sync', actor: 'CIB bank feed', source: 'Bank API', title: 'Bank feed synced', next: '12 transactions', objects: ['Cash Core'] })
}

export const itemsHash = () => hs(JSON.stringify(S.items))
export function togglePlan(id: string) {
  const p = S.plan
  p.ids = p.ids.includes(id) ? p.ids.filter((x) => x !== id) : [...p.ids, id]
  audit({ kind: 'Assumption', actor: 'Alex Chen', source: 'Recovery + Protection Plan', title: (p.ids.includes(id) ? 'Selected into plan: ' : 'Removed from plan: ') + (S.ACT.find((a) => a.id === id)?.n || id), objects: [id] })
  emit()
}
export function savePlan() {
  S.plan.base = itemsHash()
  S.plan.saved = S.day * 1440 + S.clock
  const id = mkRun('Plan saved', { ...SIM0(), rec: S.plan.ids }, S.plan.ids.length + ' selected moves')
  toast('Plan saved against baseline #' + id + '. Nothing is executed until you approve each action.')
  emit()
}
export const planStale = () => !!S.plan.saved && S.plan.base !== itemsHash()
export function setFund(i: number) {
  const prior = S.fund
  S.fund = i
  audit({ kind: 'Assumption', actor: 'Alex Chen', source: 'Funding intelligence', title: 'Facility status changed', prior: ['Hypothetical', 'In discussion', 'Term sheet', 'Committed', 'Received'][prior], next: ['Hypothetical', 'In discussion', 'Term sheet', 'Committed', 'Received'][i], objects: ['fx'] })
  emit()
}

export function adv(id: string) {
  const a = S.ACT.find((q) => q.id === id)
  if (!a || a.disp || a.s >= 5) return
  if (a.s === 3) {
    dispatch(a)
  } else {
    const prior = STG[a.s]
    a.s++
    audit({ kind: 'Action', actor: a.s === 3 ? 'Alex Chen' : S.AP ? 'Autopilot' : 'Alex Chen', source: 'Action queue', title: a.n, prior, next: STG[a.s], objects: [a.it, a.id] })
  }
  emit()
}
export function dispatch(a: Act) {
  a.disp = true
  const k = S.items.find((q) => q.id === a.it)!.z
  S.FK.push({ a, k, p: 0 })
  fly(k)
  audit({ kind: 'Execution', actor: 'Action Depot', source: 'Dispatch', title: 'Dispatched: ' + a.n, prior: 'Approved', next: 'In execution', objects: [a.it, a.id] })
  toast('Forklift dispatched: ' + a.n)
}
function arrive(f: Fork) {
  const a = f.a,
    x = S.items.find((q) => q.id === a.it)!,
    before = DT(x.d) + ' · ' + x.c + ' · ' + EG(x.a),
    t = { d: x.d, c: x.c, a: x.a }
  a.fx(t)
  x.d = t.d
  x.c = t.c
  x.a = t.a
  a.s = 4
  if (a.id === 'a3') {
    S.hl.m -= 6
    S.hl.k += 6
  }
  S.LOG.push(a.n + ' executed')
  audit({ kind: 'Execution', actor: 'Action Depot', source: 'Execution', title: 'Executed: ' + a.n, prior: before, next: DT(x.d) + ' · ' + x.c + ' · ' + EG(x.a), objects: [x.n, a.id] })
  mkRun('Action executed', null, a.n)
  floatFx.push({ k: f.k, t: '+' + kk(a.rel) + ' relief', c: '#22e0a0', born: performance.now() })
  toast('Executed: ' + a.n + '. Your real Cash Path changed.')
}
function finish(f: Fork) {
  f.a.s = 5
  f.a.disp = false
  S.FK = S.FK.filter((q) => q !== f)
  audit({ kind: 'Outcome', actor: 'Alex Chen', source: 'Outcome record', title: 'Outcome recorded: ' + f.a.n, prior: 'Executed', next: f.a.out, objects: [f.a.id] })
  toast('Outcome recorded: ' + f.a.out)
}
export const floatFx: { k: string; t: string; c: string; born: number }[] = []

export function fly(k: string) {
  S.focusKey = k
  S.focus++
}
export function sel(v: EntityKey | null) {
  S.sel = v
  fly(v || 'wide')
  emit()
}
export function nav(v: Screen) {
  S.nav = v
  emit()
}
export function setMode(m: number) {
  const prior = ['Live', 'Simulate', 'Replay'][S.mode]
  S.mode = m
  const s = S.sim
  if (m === 1 && !s.lateB && !s.lateA && !s.sup && !s.rec.length && !s.rev && !s.disc && !s.hire && s.fund == null) s.lateB = 10
  if (m === 2) {
    S.day = -14
    S.playing = true
  }
  if (m === 0) S.day = 0
  audit({ kind: 'Mode', actor: 'Alex Chen', source: 'Command bar', title: 'Mode changed', prior, next: ['Live', 'Simulate', 'Replay'][m], objects: [] })
  emit()
}
export function setSim(p: Partial<Sim>) {
  Object.assign(S.sim, p)
  emit()
}
export function resetSim() {
  S.sim = SIM0()
  emit()
}
export function simAction(id: string) {
  S.mode = 1
  S.sim = { ...SIM0(), rec: [id] }
  const a = S.ACT.find((q) => q.id === id)
  if (a) fly(S.items.find((x) => x.id === a.it)!.z)
  emit()
}
export function simbest() {
  const r = ranked()[0]
  if (!r) return
  simAction(r.a.id)
}
export function protect() {
  simbest()
  toast('Simulating the strongest recovery action')
}
export function runScenario(note = 'Manual scenario') {
  const id = mkRun('Scenario', so() || S.sim, note)
  toast('Decision run #' + id + ' saved as a private scenario')
  emit()
  return id
}
export function replay(id: number) {
  const r = S.runs.find((x) => x.id === id)
  if (!r) return
  const n = stats(r.o, r.its)
  const same = n.mn === r.r.mn && n.bd === r.r.bd
  audit({ kind: 'Replay', actor: 'Alex Chen', source: 'Audit', title: 'Replayed run #' + id, next: same ? 'Identical · hash ' + r.hash : 'Differs', objects: ['#' + id], run: id })
  toast(same ? 'Run #' + id + ' replayed: identical result, hash ' + r.hash : 'Run #' + id + ' differs')
}
export function play() {
  if (S.day >= H) S.day = 0
  S.playing = !S.playing
  emit()
}
export function step(v: number) {
  S.day = Math.max(-14, Math.min(H, Math.round(S.day) + v))
  S.playing = false
  emit()
}
export function setDay(d: number) {
  S.day = d
  S.playing = false
  emit()
}
export function setAP(v: boolean) {
  S.AP = v
  emit()
}
export function why() {
  mkRun('Why cash is tight', null)
  S.nav = 'recovery'
  emit()
}

// ---------------------------------------------------------------------------
// Thirvive Analyst (ported intent parser)
export function ask(q: string) {
  q = q.trim()
  if (!q) return
  const l = q.toLowerCase(),
    m = l.match(/(\d+)\s*day/),
    n = m ? +m[1] : 10,
    b = statsNow()
  let a: string, t: string[]
  if (/what if|late|delay/.test(l)) {
    const w = /customer a/.test(l) ? 'lateA' : /supplier/.test(l) ? 'sup' : 'lateB'
    S.mode = 1
    S.sim = SIM0()
    ;(S.sim as unknown as Record<string, number>)[w] = n
    fly(w === 'sup' ? 'supp' : 'cust')
    const r = stats(so(), S.items),
      id = mkRun('Scenario', so(), q)
    a = `${w === 'lateA' ? 'Customer A' : w === 'lateB' ? 'Customer B' : 'Supplier A'} ${w === 'sup' ? 'shifts' : 'pays'} ${n} days: lowest cash becomes ${EG(r.mn)} and the buffer ${r.bd < 0 ? 'holds' : r.bd < b.bd || b.bd < 0 ? 'breaks on ' + DT(r.bd) + (b.bd >= 0 ? ' (' + (b.bd - r.bd) + ' days earlier)' : '') : 'breaks on ' + DT(r.bd)}. Decision run #${id}. Scenario only — your real Cash Path is unchanged.`
    t = ['get_cash_ahead()', 'run_scenario()', 'compare_scenarios()']
  } else if (/why|tight|pressure/.test(l)) {
    fly('core')
    S.sel = 'core'
    a = b.bd < 0 ? 'Cash stays above the buffer for 30 days.' : `Payroll, Supplier B and tax leave before Customer A pays. Safe cash reaches ${EG(b.mn)} on ${DT(b.at)}, ${EG(b.gap)} under your buffer.`
    t = ['get_cash_ahead()', 'explain_cash_pressure()']
  } else if (/data|missing|evidence/.test(l)) {
    a = `Known ${S.hl.k}%, missing ${S.hl.m}%, stale ${S.hl.s}%. ${item('dep').c === 'committed' ? 'The new-client deposit is now confirmed and counted.' : 'The new-client deposit has no invoice and is not counted.'}`
    t = ['get_data_health()']
  } else {
    const r = ranked()[0]
    fly('cust')
    S.sel = 'cust'
    a = r ? `${r.a.n} is the strongest response. It closes ${r.cl}% of the ${EG(b.gap)} gap with ${r.a.ev.toLowerCase()} evidence. Nothing changes until you approve it.` : 'All recovery actions are executed.'
    t = ['get_cash_ahead()', 'get_recovery_opportunities()', 'run_scenario()', 'compare_options()']
  }
  toolLog(t, q)
  audit({ kind: 'Analyst', actor: 'Thirvive Analyst', source: 'MCP · governed tools', title: 'Question answered: “' + q + '”', next: t.join(', '), objects: [] })
  S.qa = { q, a, t }
  emit()
}
export const qaClose = () => {
  S.qa = null
  emit()
}

// ---------------------------------------------------------------------------
// Zone summaries used on the map and in inspectors (ported zsum + card logic)
export function zsum(k: string) {
  const v = S.items.filter((x) => x.z === k && x.d >= 0 && x.d <= H && x.c !== 'off' && x.t === (k === 'cust' ? 'in' : 'out') && (k !== 'cust' || x.c === 'committed'))
  return { v, t: v.reduce((a, x) => a + x.a, 0) }
}
export interface ZoneCard {
  k: EntityKey
  v: string
  vc: string
  sub: string
  st: Level
  alert: number
}
export function zoneCards(): ZoneCard[] {
  const o = so(),
    day = S.day,
    L = levelAt(day, o)
  const fx = item('fx'),
    sb = item('sB'),
    risk = eff(sb, o).d - day <= 7 && eff(sb, o).d >= day
  const out: ZoneCard[] = [{ k: 'core', v: EG(cash(day, o)), vc: '#34e0a0', sub: L.toUpperCase(), st: L, alert: L === 'safe' ? 0 : 1 }]
  for (const k of ['cust', 'supp', 'pay', 'tax', 'fin'] as const) {
    const s = zsum(k),
      isOut = k !== 'cust' && k !== 'fin',
      v = k === 'fin' ? (fx.c === 'off' ? 50000 : 0) : s.t
    let sub = '',
      st: Level = 'safe',
      alert = 0
    if (k === 'cust') {
      const atRisk = s.v.filter((x) => x.id === 'cA' && eff(x, o).d > day + 3).length
      sub = s.v.length + ' active · ' + atRisk + ' at risk'
      st = atRisk ? 'watch' : 'safe'
      alert = atRisk
    } else if (k === 'supp') {
      const crit = s.v.filter((x) => eff(x, o).d - day <= 7 && eff(x, o).d >= day).length
      sub = s.v.length + ' active · ' + crit + ' critical'
      st = risk ? 'pressure' : crit ? 'watch' : 'safe'
      alert = risk ? 2 : 0
    } else if (k === 'fin') {
      sub = fx.c === 'off' ? 'Available facility' : 'Facility drawn'
    } else {
      const nx = s.v.filter((x) => eff(x, o).d >= day).sort((a, b) => a.d - b.d)[0]
      const dd = nx ? Math.max(0, Math.round(eff(nx, o).d - day)) : -1
      sub = nx ? 'Next: ' + dd + ' days' : 'Paid'
      st = nx && dd <= 7 ? 'watch' : 'safe'
    }
    out.push({ k, v: (k === 'cust' ? '● ' : isOut ? '−' : '+') + 'EGP ' + kk(v || 0), vc: k === 'tax' ? '#7fe6ff' : isOut ? '#ff7a85' : '#34e0a0', sub, st, alert })
  }
  const pend = S.ACT.filter((a) => a.s < 5),
    awaiting = S.ACT.filter((a) => a.s === 2).length
  out.push({ k: 'depot', v: pend.length + ' open', vc: '#ffd25a', sub: S.FK.length ? S.FK.length + ' forklift en route' : awaiting + ' awaiting owner', st: awaiting ? 'watch' : 'safe', alert: awaiting })
  out.push({ k: 'vault', v: S.hl.k + '% known', vc: '#7fb2ff', sub: S.hl.m + '% missing · ' + S.hl.s + '% stale', st: S.hl.m > 8 ? 'watch' : 'safe', alert: S.hl.m > 8 ? 1 : 0 })
  return out
}
export { LC, BUF, nextB }

// ---------------------------------------------------------------------------
// Global tick: playback, autopilot and forklift progress continue on every screen
let started = false,
  apT = 0,
  lastEmit = 0,
  clockAcc = 0
export function start() {
  if (started) return
  started = true
  reset()
  mkRun('Why cash is tight', null)
  let tick = performance.now()
  const loop = (t: number) => {
    const dt = Math.min(0.1, (t - tick) / 1000)
    tick = t
    let dirty = false
    clockAcc += dt
    if (clockAcc > 60) {
      clockAcc = 0
      S.clock++
      dirty = true
    }
    if (S.playing) {
      const prev = S.day
      S.day = Math.min(H, S.day + dt * (S.mode === 2 ? 4 : 1.8))
      const b = nextB(so(), 0, S.items)
      if (S.mode !== 2 && b >= 0 && prev < b && S.day >= b && S.warn !== b) {
        S.warn = b
        S.playing = false
        toast('Pressure zone appears: cash falls below your buffer on ' + DT(b))
        S.sel = 'core'
        fly('core')
      }
      if (S.mode === 2 && S.day >= 0) {
        S.playing = false
        S.day = 0
        toast('Replay finished at today')
      }
      if (S.day >= H) S.playing = false
      if (t - lastEmit > 90) dirty = true
    }
    apT += dt
    if (S.AP && apT > 2.2) {
      apT = 0
      const r = S.ACT.find((a) => a.s < 2 && !a.disp)
      if (r) adv(r.id)
      else {
        const q = S.ACT.find((a) => a.s === 3 && !a.disp)
        if (q) dispatch(q)
      }
    }
    S.FK.slice().forEach((f) => {
      f.p += dt / 6
      if (!f.done && f.p >= 0.5) {
        f.done = true
        arrive(f)
        dirty = true
      }
      if (f.p >= 1) {
        finish(f)
        dirty = true
      }
    })
    if (dirty) {
      lastEmit = t
      emit()
    }
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
}

export const levelColor = (l: Level) => LC[l]
export const clockStr = (m = S.clock) => {
  const mm = ((m % 1440) + 1440) % 1440
  return String(Math.floor(mm / 60)).padStart(2, '0') + ':' + String(mm % 60).padStart(2, '0')
}
export const auditTime = (t: number) => DT(Math.floor(t / 1440)) + ' · ' + clockStr(t)
export const pendingCount = () => S.ACT.filter((a) => a.s < 4).length
export const BUFFER = BUF
