// Thirvive financial engine — ported from the Cash World prototype and extended.
// Every derived view (map, KPIs, charts, tables) is computed from these functions.

export const H = 30 // live decision horizon (days)
export const H13 = 91 // 13-week horizon
export const OPEN = 235000
export const BUF = 150000
export const RECUR = 90000

export const fm = (n: number) => Math.round(n).toLocaleString('en-US')
export const kk = (n: number) => (n < 0 ? '−' : '') + Math.round(Math.abs(n) / 1000) + 'K'
export const EG = (n: number) => (n < 0 ? '−EGP ' : 'EGP ') + fm(Math.abs(n))
export const dateOf = (d: number) => new Date(2026, 2, 19 + Math.round(d))
export const DT = (d: number) => dateOf(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
export const MON = (d: number) => dateOf(d).toLocaleDateString('en-US', { month: 'short' })
export const MY = (d: number) => dateOf(d).toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
export const hs = (s: string) => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0).toString(16).padStart(8, '0')
}

export type Cert = 'committed' | 'likely' | 'uncertain' | 'off'
export type ZoneKey = 'cust' | 'supp' | 'pay' | 'tax' | 'fin'
export type EntityKey = ZoneKey | 'core' | 'depot' | 'vault'
export type Kind = 'receivable' | 'required' | 'negotiable' | 'discretionary' | 'hire' | 'financing'
export type Level = 'safe' | 'watch' | 'pressure' | 'critical'

export interface Item {
  id: string
  z: ZoneKey
  n: string
  t: 'in' | 'out'
  a: number
  d: number
  c: Cert
  k: Kind
  src: string
}

export const ZONES: Record<EntityKey, { n: string; c: string; role: string }> = {
  core: { n: 'Cash Core', c: '#2f7bff', role: 'Operating cash position' },
  cust: { n: 'Customers', c: '#22e0a0', role: 'Receivables & collections' },
  supp: { n: 'Suppliers', c: '#ff5a5f', role: 'Vendors, bills & discretionary spend' },
  pay: { n: 'Payroll', c: '#22d3ee', role: 'Salaries & planned hires' },
  tax: { n: 'Taxes', c: '#f5b02e', role: 'VAT & statutory obligations' },
  fin: { n: 'Financing', c: '#8b5cf6', role: 'Facility & loan instalments' },
  depot: { n: 'Action Depot', c: '#ffc400', role: 'Prepares & dispatches owner-approved actions' },
  vault: { n: 'Evidence Vault', c: '#7fb2ff', role: 'Source records & data health' },
}

type Row = [string, ZoneKey, string, 'in' | 'out', number, number, Cert, Kind, string]
const ROWS: Row[] = [
  // Original prototype items (30-day decision window)
  ['h1', 'cust', 'Customer D payment', 'in', 60000, -10, 'committed', 'receivable', 'CIB bank feed · TXN 88412'],
  ['h2', 'supp', 'Supplier D payment', 'out', 55000, -7, 'committed', 'negotiable', 'CIB bank feed · TXN 88530'],
  ['cB', 'cust', 'Customer B', 'in', 35000, 3, 'committed', 'receivable', 'QuickBooks · INV-1047'],
  ['cA', 'cust', 'Customer A', 'in', 80000, 22, 'committed', 'receivable', 'QuickBooks · INV-1032'],
  ['dep', 'cust', 'New client deposit', 'in', 45000, 25, 'uncertain', 'receivable', 'Owner estimate'],
  ['cC', 'cust', 'Customer C', 'in', 85000, 28, 'likely', 'receivable', 'QuickBooks · INV-1051'],
  ['pay', 'pay', 'Payroll', 'out', 65000, 5, 'committed', 'required', 'Payroll register · Mar'],
  ['sB', 'supp', 'Supplier B', 'out', 35000, 5, 'committed', 'negotiable', 'QuickBooks · BILL-2201'],
  ['tax', 'tax', 'VAT & taxes', 'out', 20000, 12, 'committed', 'required', 'ETA VAT return · Q1'],
  ['sA', 'supp', 'Supplier A', 'out', 30000, 19, 'committed', 'negotiable', 'QuickBooks · BILL-2196'],
  ['sC', 'supp', 'Supplier C', 'out', 15000, 25, 'committed', 'negotiable', 'QuickBooks · BILL-2209'],
  ['fx', 'fin', 'Financing facility', 'in', 50000, 2, 'off', 'financing', 'CIB facility agreement'],
  // Extended 13-week horizon (days 31–91)
  ['cD2', 'cust', 'Customer D retainer', 'in', 60000, 33, 'committed', 'receivable', 'QuickBooks · INV-1061'],
  ['pay2', 'pay', 'Payroll', 'out', 65000, 35, 'committed', 'required', 'Payroll register · Apr'],
  ['sB2', 'supp', 'Supplier B', 'out', 35000, 36, 'committed', 'negotiable', 'QuickBooks · PO-2207'],
  ['cB2', 'cust', 'Customer B', 'in', 35000, 40, 'committed', 'receivable', 'QuickBooks · INV-1063'],
  ['disc1', 'supp', 'Marketing campaign (Q2)', 'out', 18000, 40, 'committed', 'discretionary', 'Agency quote · Q-118'],
  ['mil', 'cust', 'Customer F · Milestone 2 (unbilled)', 'in', 28000, 40, 'uncertain', 'receivable', 'Project log · timesheets'],
  ['tax2', 'tax', 'VAT & taxes', 'out', 22000, 42, 'committed', 'required', 'ETA VAT schedule'],
  ['hire1', 'pay', 'New hire · Operations lead', 'out', 18000, 45, 'likely', 'hire', 'Owner hiring plan'],
  ['sA2', 'supp', 'Supplier A', 'out', 30000, 50, 'committed', 'negotiable', 'QuickBooks · PO-2215'],
  ['cA2', 'cust', 'Customer A', 'in', 80000, 52, 'committed', 'receivable', 'Contract · CA-2025-07'],
  ['disc2', 'supp', 'Software renewal', 'out', 12000, 52, 'committed', 'discretionary', 'Vendor renewal notice'],
  ['sC2', 'supp', 'Supplier C', 'out', 15000, 56, 'committed', 'negotiable', 'QuickBooks · PO-2219'],
  ['loan', 'fin', 'Equipment loan instalment', 'out', 10000, 60, 'committed', 'required', 'Loan schedule · EQ-04'],
  ['cE', 'cust', 'Customer E · new contract', 'in', 70000, 60, 'uncertain', 'receivable', 'Draft contract (unsigned)'],
  ['cG', 'cust', 'Customer G', 'in', 55000, 62, 'committed', 'receivable', 'QuickBooks · INV-1066'],
  ['cD3', 'cust', 'Customer D retainer', 'in', 60000, 63, 'likely', 'receivable', 'Retainer agreement'],
  ['pay3', 'pay', 'Payroll', 'out', 65000, 65, 'committed', 'required', 'Payroll register · May'],
  ['sB3', 'supp', 'Supplier B', 'out', 35000, 66, 'committed', 'negotiable', 'Supply agreement SB-12'],
  ['disc3', 'supp', 'Equipment upgrade', 'out', 25000, 70, 'committed', 'discretionary', 'Vendor quote · EQ-77'],
  ['tax3', 'tax', 'VAT & taxes', 'out', 20000, 72, 'committed', 'required', 'ETA VAT schedule'],
  ['cC2', 'cust', 'Customer C', 'in', 85000, 75, 'likely', 'receivable', 'Order pipeline'],
  ['hire2', 'pay', 'New hire · Operations lead', 'out', 18000, 75, 'likely', 'hire', 'Owner hiring plan'],
  ['cH', 'cust', 'Customer H', 'in', 45000, 80, 'committed', 'receivable', 'Signed PO · H-332'],
  ['sA3', 'supp', 'Supplier A', 'out', 30000, 80, 'committed', 'negotiable', 'Supply agreement SA-09'],
  ['loan2', 'fin', 'Equipment loan instalment', 'out', 10000, 90, 'committed', 'required', 'Loan schedule · EQ-04'],
]
export const BASE: Item[] = ROWS.map((a) => ({ id: a[0], z: a[1], n: a[2], t: a[3], a: a[4], d: a[5], c: a[6], k: a[7], src: a[8] }))

export interface Sim {
  lateA: number
  lateB: number
  sup: number
  rec: string[]
  rev: number
  disc: number
  hire: number
  fund: number | null
}
export const SIM0 = (): Sim => ({ lateA: 0, lateB: 0, sup: 0, rec: [], rev: 0, disc: 0, hire: 0, fund: null })

type Fx = { d: number; c: Cert; a: number }
export type Ev = 'Strong' | 'Medium' | 'Needed'
export interface ActDef {
  id: string
  it: string
  n: string
  fx: (t: Fx) => void
  rel: number
  res: string[]
  ev: Ev
  er: number
  out: string
  cat: 'recovery' | 'protection' | 'financing'
  owner: string
  pre: string[]
  cost: string
  risk: string
}
export const ACT0: ActDef[] = [
  { id: 'a1', it: 'cA', n: 'Collect Customer A earlier', fx: (t) => { t.d = Math.min(t.d, 9) }, rel: 80000, res: ['Potential relief +EGP 80K', 'Impact 3–7 days', 'Effort Medium', 'Relationship risk Low'], ev: 'Strong', er: 3, out: 'Customer A agreed to pay on Mar 28 — 13 days sooner.', cat: 'recovery', owner: 'Alex Chen (owner) · AR contact: Mona Adel', pre: ['Invoice INV-1032 issued', 'Customer contact verified'], cost: 'None', risk: 'Low — long-standing customer' },
  { id: 'a2', it: 'sA', n: 'Extend Supplier A by 7 days', fx: (t) => { t.d += 7 }, rel: 30000, res: ['Relief +EGP 30K', 'Impact 1–3 days', 'Effort Low', 'Relationship risk Medium'], ev: 'Medium', er: 2, out: 'Supplier A payment moved 7 days later.', cat: 'protection', owner: 'Alex Chen (owner) · Supplier A accounts', pre: ['Supplier terms allow extension', 'No late-fee clause'], cost: 'Possible goodwill cost', risk: 'Medium — key supplier' },
  { id: 'a3', it: 'dep', n: 'Confirm new-client deposit', fx: (t) => { t.c = 'committed'; t.d = 17 }, rel: 45000, res: ['Relief +EGP 45K', 'Impact 2–5 days', 'Effort Low', 'Relationship risk Low'], ev: 'Needed', er: 1, out: 'Deposit confirmed for Apr 5 and now counted.', cat: 'recovery', owner: 'Alex Chen (owner)', pre: ['Deposit invoice drafted', 'Client signature'], cost: 'None', risk: 'Low' },
  { id: 'a4', it: 'fx', n: 'Draw EGP 50K financing facility', fx: (t) => { t.c = 'committed' }, rel: 50000, res: ['Relief +EGP 50K', 'Impact 1–2 days', 'Effort Low', 'Cost: interest on drawn amount'], ev: 'Strong', er: 3, out: 'Facility drawn; interest applies.', cat: 'financing', owner: 'Alex Chen (owner) · CIB relationship manager', pre: ['Facility available', 'Covenants met'], cost: '≈ EGP 1,100 / month interest', risk: 'Low — adds debt' },
  { id: 'a5', it: 'disc3', n: 'Defer equipment upgrade by 30 days', fx: (t) => { t.d += 30 }, rel: 25000, res: ['Relief +EGP 25K', 'Impact in week 8', 'Effort Low', 'Operational risk Low'], ev: 'Strong', er: 2, out: 'Equipment upgrade rescheduled to late June.', cat: 'protection', owner: 'Alex Chen (owner)', pre: ['Vendor quote still valid'], cost: 'Older equipment for one more month', risk: 'Low' },
  { id: 'a6', it: 'disc1', n: 'Scale Q2 marketing campaign to 50%', fx: (t) => { t.a = Math.round(t.a * 0.5) }, rel: 9000, res: ['Relief +EGP 9K', 'Impact in week 6', 'Effort Low', 'Growth risk Medium'], ev: 'Medium', er: 2, out: 'Campaign budget reduced to EGP 9,000.', cat: 'protection', owner: 'Alex Chen (owner) · Agency', pre: ['Agency accepts reduced scope'], cost: 'Fewer new leads in Q2', risk: 'Medium — pipeline impact' },
  { id: 'a7', it: 'mil', n: 'Invoice Customer F · Milestone 2', fx: (t) => { t.c = 'likely'; t.d = 34 }, rel: 28000, res: ['Potential +EGP 28K', 'Impact week 5', 'Effort Low', 'Relationship risk Low'], ev: 'Medium', er: 2, out: 'Invoice INV-1068 issued; payment expected Apr 22 (not yet received).', cat: 'recovery', owner: 'Alex Chen (owner) · Project lead', pre: ['Timesheets approved', 'Milestone sign-off'], cost: 'None', risk: 'Low' },
]
export const STG = ['Detected', 'Prepared', 'Awaiting owner', 'Approved', 'Executed', 'Outcome'] as const
export const BT = ['Prepare', 'Send for approval', 'Approve', 'Execute', 'Record outcome', 'Done']

export interface Act extends ActDef {
  s: number
  disp?: boolean
}

export function eff(x: Item, o: Sim | null): Fx {
  let d = x.d,
    c = x.c,
    a = x.a
  if (o) {
    if (x.id === 'cA') d += o.lateA || 0
    if (x.id === 'cB') d += o.lateB || 0
    if (x.id === 'sA') d += o.sup || 0
    if (o.rev && x.t === 'in' && x.k === 'receivable' && x.d >= 0) a = Math.round(a * (1 + o.rev / 100))
    if (o.disc && x.k === 'discretionary') a = Math.round(a * (1 - o.disc / 100))
    if (o.hire && x.k === 'hire') d += o.hire
    if (o.fund != null && x.id === 'fx' && c === 'off') {
      c = 'committed'
      d = o.fund
    }
    ;(o.rec || []).forEach((id) => {
      const A = ACT0.find((q) => q.id === id)
      if (A && A.it === x.id) {
        const t = { d, c, a }
        A.fx(t)
        d = t.d
        c = t.c
        a = t.a
      }
    })
  }
  return { d, c, a }
}

/** Cash at day d. Safe bound counts every outflow but only committed inflows; exp adds likely + uncertain inflows. */
export const cashAt = (d: number, o: Sim | null, exp = false, its: Item[]) => {
  let c = OPEN
  its.forEach((x) => {
    const e = eff(x, o)
    if (e.d <= d && (x.t === 'out' || e.c === 'committed' || (exp && (e.c === 'uncertain' || e.c === 'likely')))) c += (x.t === 'in' ? 1 : -1) * e.a
  })
  return c
}
export const nextB = (o: Sim | null, f = 0, its: Item[], h = H) => {
  for (let d = Math.ceil(f); d <= h; d++) if (cashAt(d, o, false, its) < BUF) return d
  return -1
}
export interface Stats {
  mn: number
  at: number
  bd: number
  gap: number
  emn: number
  eat: number
  days: number
}
export const stats = (o: Sim | null, its: Item[], h = H): Stats => {
  let mn = 1e12,
    at = 0,
    emn = 1e12,
    eat = 0,
    days = 0
  for (let d = 0; d <= h; d++) {
    const c = cashAt(d, o, false, its)
    if (c < mn) { mn = c; at = d }
    if (c < BUF) days++
    const e = cashAt(d, o, true, its)
    if (e < emn) { emn = e; eat = d }
  }
  return { mn, at, bd: nextB(o, 0, its, h), gap: Math.max(0, BUF - mn), emn, eat, days }
}
export const lvl = (o: Sim | null, at: number, its: Item[]): Level => {
  if (cashAt(at, o, false, its) < 0) return 'critical'
  const b = nextB(o, at, its)
  return b < 0 || b - at > 14 ? 'safe' : b - at > 5 ? 'watch' : 'pressure'
}
export const LC: Record<Level, string> = { safe: '#22e0a0', watch: '#f5d34a', pressure: '#ff8a3d', critical: '#ff4d5a' }

export function rank(ACT: Act[], its: Item[]) {
  const b = stats(null, its)
  return ACT.filter((a) => a.s < 4)
    .map((a) => {
      const r = stats({ ...SIM0(), rec: [a.id] }, its)
      return { a, cl: b.gap ? Math.min(100, Math.round(((r.mn - b.mn) / b.gap) * 100) + (r.bd < 0 ? 100 : 0)) : 100, ok: r.bd < 0, r }
    })
    .sort((x, y) => +y.ok - +x.ok || y.a.er - x.a.er || y.a.rel - x.a.rel)
}

/** Daily series for charts */
export const series = (o: Sim | null, its: Item[], from: number, to: number) => {
  const r: { d: number; safe: number; exp: number }[] = []
  for (let d = from; d <= to; d++) r.push({ d, safe: cashAt(d, o, false, its), exp: cashAt(d, o, true, its) })
  return r
}

/** Weekly aggregation for the 13-week Cash Now workspace */
export interface Week {
  w: number
  from: number
  to: number
  open: number
  inC: number
  inE: number
  out: number
  closeSafe: number
  closeExp: number
  low: number
  lowAt: number
  breach: boolean
  items: { x: Item; e: Fx }[]
}
export function weeks(o: Sim | null, its: Item[]): Week[] {
  const r: Week[] = []
  for (let w = 0; w < 13; w++) {
    const from = w * 7 + 1,
      to = w * 7 + 7
    const open = cashAt(from - 1, o, false, its)
    let inC = 0,
      inE = 0,
      out = 0
    const list: { x: Item; e: Fx }[] = []
    its.forEach((x) => {
      const e = eff(x, o)
      if (e.d >= from && e.d <= to && e.c !== 'off') {
        list.push({ x, e })
        if (x.t === 'out') out += e.a
        else if (e.c === 'committed') inC += e.a
        else inE += e.a
      }
      if (x.id === 'fx' && e.c === 'committed' && e.d >= from && e.d <= to && !list.some((l) => l.x.id === 'fx')) list.push({ x, e })
    })
    let low = 1e12,
      lowAt = from
    for (let d = from; d <= to; d++) {
      const c = cashAt(d, o, false, its)
      if (c < low) { low = c; lowAt = d }
    }
    r.push({ w, from, to, open, inC, inE, out, closeSafe: cashAt(to, o, false, its), closeExp: cashAt(to, o, true, its), low, lowAt, breach: low < BUF, items: list.sort((a, b) => a.e.d - b.e.d) })
  }
  return r
}

// ---------------------------------------------------------------------------
// Planning model (Cash Ahead 12 months, Strategic Outlook 36 months)
// Periods 0–2 come from item-level evidence; later periods from explicit plan assumptions.

export interface PlanParams {
  id: string
  name: string
  growth: number // annual revenue growth %
  expand: number[] // periods in which a new branch opens
  hires: number // additional hires from period 6
  funding: 'none' | 'facility' | 'loan'
}
export const PLANS: PlanParams[] = [
  { id: 'cons', name: 'Conservative', growth: 0, expand: [], hires: 0, funding: 'none' },
  { id: 'base', name: 'Base plan', growth: 12, expand: [6], hires: 1, funding: 'none' },
  { id: 'grow', name: 'Expansion', growth: 25, expand: [6, 18], hires: 3, funding: 'loan' },
]
export const SEASON = [1.0, 0.98, 0.92, 0.86, 0.84, 0.97, 1.04, 1.08, 1.16, 1.18, 0.95, 0.9] // indexed by calendar month offset from April
const REV0 = 284000
export interface PlanEvent {
  n: string
  a: number
  t: 'in' | 'out'
  tag: 'evidence' | 'plan' | 'hypothetical'
  kind: string
}
export interface Period {
  i: number
  from: number
  label: string
  src: 'items' | 'plan' | 'hypothetical'
  inSafe: number
  inExp: number
  out: number
  netExp: number
  closeSafe: number
  closeExp: number
  lo: number
  hi: number
  events: PlanEvent[]
  season: number
  uncertainty: number
}
export function plan(o: Sim | null, its: Item[], p: PlanParams, n: number): Period[] {
  const r: Period[] = []
  let cs = cashAt(0, o, false, its),
    ce = cashAt(0, o, true, its),
    band = 0
  const rev = o ? o.rev : 0,
    disc = o ? o.disc : 0,
    hireShiftP = o ? Math.round(o.hire / 30) : 0
  for (let i = 0; i < n; i++) {
    const from = i * 30 + 1,
      to = i * 30 + 30
    const season = SEASON[i % 12]
    const ev: PlanEvent[] = []
    let inSafe = 0,
      inExp = 0,
      out = 0
    if (i < 3) {
      its.forEach((x) => {
        const e = eff(x, o)
        if (e.d >= from && e.d <= to && e.c !== 'off') {
          if (x.t === 'out') out += e.a
          else if (e.c === 'committed') { inSafe += e.a; inExp += e.a }
          else inExp += e.a
          if (e.a >= 25000 || x.k === 'discretionary' || x.k === 'hire') ev.push({ n: x.n, a: e.a, t: x.t, tag: 'evidence', kind: x.k })
        }
      })
      band = inExp - inSafe
    } else {
      const g = Math.pow(1 + p.growth / 100, i / 12)
      const branches = p.expand.filter((m) => m <= i - 2).length // revenue ramps 2 periods after opening
      const revenue = REV0 * season * g * (1 + 0.14 * branches) * (1 + rev / 100)
      inExp = Math.round(revenue)
      inSafe = Math.round(revenue * 0.78)
      const hireOn = i >= 1 + hireShiftP
      const payroll = 130000 + (hireOn ? 18000 : 0) + (i >= 6 ? p.hires * 18000 : 0)
      const suppliers = Math.round(80000 * season * g * (1 + 0.1 * branches))
      const vat = 21000 + (i % 3 === 0 ? 25000 : 0)
      const marketing = Math.round(9000 * (1 - disc / 100))
      const rent = 14000 * p.expand.filter((m) => m <= i).length
      const loanInst = 10000 + (p.funding === 'loan' && i >= 5 ? 14500 : 0)
      out = payroll + suppliers + vat + marketing + rent + loanInst
      const tag: PlanEvent['tag'] = i < 12 ? 'plan' : 'hypothetical'
      ev.push({ n: 'Recurring revenue (seasonal ×' + season.toFixed(2) + ')', a: inExp, t: 'in', tag, kind: 'revenue' })
      ev.push({ n: 'Payroll' + (hireOn ? ' incl. ops lead' : '') + (i >= 6 && p.hires ? ' + ' + p.hires + ' hire' + (p.hires > 1 ? 's' : '') : ''), a: payroll, t: 'out', tag, kind: 'hire' })
      if (i % 3 === 0) ev.push({ n: 'Quarterly tax true-up', a: 25000, t: 'out', tag, kind: 'required' })
      if (p.expand.includes(i)) {
        out += 140000
        ev.push({ n: 'New branch fit-out (capex)', a: 140000, t: 'out', tag, kind: 'capex' })
      }
      if (i % 12 === 8) {
        out += 24000
        ev.push({ n: 'Annual insurance renewal', a: 24000, t: 'out', tag, kind: 'required' })
      }
      if (p.funding === 'loan' && i === 5) {
        inExp += 400000
        inSafe += 400000
        ev.push({ n: 'Term loan drawdown (hypothetical)', a: 400000, t: 'in', tag: 'hypothetical', kind: 'financing' })
      }
      if (rent) ev.push({ n: 'Branch rent', a: rent, t: 'out', tag, kind: 'required' })
      band += revenue * (0.035 + 0.004 * i)
    }
    // Funding alternative: revolving facility covers breaches of the safety buffer
    if (p.funding === 'facility' && i >= 3 && ce + inExp - out < BUF) {
      inExp += 50000
      inSafe += 50000
      out += 1100
      ev.push({ n: 'Facility draw (hypothetical)', a: 50000, t: 'in', tag: 'hypothetical', kind: 'financing' })
    }
    cs += inSafe - out
    ce += inExp - out
    r.push({ i, from, label: MY(from + 14), src: i < 3 ? 'items' : i < 12 ? 'plan' : 'hypothetical', inSafe, inExp, out, netExp: inExp - out, closeSafe: cs, closeExp: ce, lo: ce - band, hi: ce + band * 0.6, events: ev, season, uncertainty: Math.round((band / Math.max(1, ce)) * 100) })
  }
  return r
}

// ---------------------------------------------------------------------------
// Evidence records (source documents behind each cash figure)

export type EvState = 'Verified' | 'Matched' | 'Partial' | 'Unverified' | 'Stale' | 'Missing' | 'Conflicting'
export interface EvRec {
  id: string
  item: string | null
  type: string
  source: string
  ref: string
  age: number // days since last refresh
  state: EvState
  amount: number
  z: EntityKey
  note: string
}
export function evidenceFor(its: Item[]): EvRec[] {
  const r: EvRec[] = [
    { id: 'E-0001', item: null, type: 'Bank statement', source: 'CIB bank feed', ref: 'STMT-2026-03-05', age: 0.5, state: 'Verified', amount: OPEN, z: 'core', note: 'Opening balance for the 30-day window (Mar 5).' },
    { id: 'E-0002', item: null, type: 'Ledger balance', source: 'QuickBooks', ref: 'GL-1000 Cash', age: 0.2, state: 'Conflicting', amount: OPEN - 2000, z: 'core', note: 'QuickBooks shows EGP 2,000 less than the bank. Unreconciled bank fee suspected.' },
    { id: 'E-0003', item: 'fx', type: 'Facility agreement', source: 'Owner upload', ref: 'CIB-RCF-50', age: 64, state: 'Verified', amount: 50000, z: 'fin', note: 'Revolving facility, EGP 50,000 limit, undrawn.' },
  ]
  let n = 4
  const id = () => 'E-' + String(n++).padStart(4, '0')
  its.forEach((x) => {
    if (x.id === 'fx') return
    const ageH = parseInt(hs(x.id).slice(0, 2), 16) % 9
    if (x.d < 0) {
      r.push({ id: id(), item: x.id, type: 'Bank transaction', source: 'CIB bank feed', ref: x.src.split('· ')[1] || x.id, age: 0.5, state: 'Verified', amount: x.a, z: x.z, note: 'Settled. Matched to QuickBooks ' + (x.t === 'in' ? 'receipt' : 'payment') + '.' })
      r.push({ id: id(), item: x.id, type: x.t === 'in' ? 'Invoice' : 'Bill', source: 'QuickBooks', ref: x.t === 'in' ? 'INV-1019' : 'BILL-2188', age: 14, state: 'Matched', amount: x.a, z: x.z, note: 'Closed document matched to the bank transaction.' })
      return
    }
    if (x.t === 'in') {
      if (x.c === 'committed') {
        r.push({ id: id(), item: x.id, type: 'Invoice', source: 'QuickBooks', ref: x.src.split('· ')[1] || x.id, age: ageH, state: 'Verified', amount: x.a, z: x.z, note: 'Issued and acknowledged by customer.' })
        r.push({ id: id(), item: x.id, type: 'Payment history', source: 'QuickBooks', ref: 'AR aging', age: ageH, state: 'Verified', amount: x.a, z: x.z, note: 'Customer paid the last 6 invoices on time.' })
      } else if (x.c === 'likely') {
        r.push({ id: id(), item: x.id, type: x.src.startsWith('QuickBooks') ? 'Invoice' : x.src.split(' · ')[0], source: x.src.startsWith('QuickBooks') ? 'QuickBooks' : 'Owner upload', ref: x.src.split('· ')[1] || x.id, age: ageH + 3, state: 'Partial', amount: x.a, z: x.z, note: 'Document exists; payment date is projected from history.' })
        r.push({ id: id(), item: x.id, type: 'Payment history', source: 'QuickBooks', ref: 'AR aging', age: ageH + 3, state: x.id.startsWith('cC') ? 'Partial' : 'Verified', amount: x.a, z: x.z, note: x.id.startsWith('cC') ? '2 late payments in the last 6 invoices.' : 'Regular payer within terms.' })
      } else {
        const missing = x.id === 'dep' || x.id === 'mil'
        r.push({ id: id(), item: x.id, type: x.id === 'mil' ? 'Timesheets' : x.id === 'cE' ? 'Draft contract' : 'Owner estimate', source: x.id === 'cE' ? 'Customer email' : 'Owner input', ref: x.src, age: x.id === 'dep' ? 42 : 11, state: x.id === 'dep' ? 'Stale' : 'Unverified', amount: x.a, z: x.z, note: x.id === 'dep' ? 'Owner estimate 42 days old. No invoice yet.' : x.id === 'mil' ? 'Work delivered; timesheets not approved, no invoice issued.' : 'Contract not signed. Amount and date are uncertain.' })
        if (missing) r.push({ id: id(), item: x.id, type: 'Invoice', source: '—', ref: 'not issued', age: 0, state: 'Missing', amount: x.a, z: x.z, note: 'Required document does not exist yet.' })
      }
    } else {
      const type = x.z === 'pay' ? (x.k === 'hire' ? 'Hiring plan' : 'Payroll register') : x.z === 'tax' ? 'Tax schedule' : x.z === 'fin' ? 'Loan schedule' : x.k === 'discretionary' ? 'Vendor quote' : 'Bill'
      const src = x.z === 'pay' ? (x.k === 'hire' ? 'Owner input' : 'Payroll upload') : x.z === 'tax' ? 'Owner upload' : x.z === 'fin' ? 'Owner upload' : x.k === 'discretionary' ? 'Customer email' : 'QuickBooks'
      const st: EvState = x.k === 'hire' ? 'Unverified' : x.z === 'pay' ? 'Stale' : x.d > 45 && x.z === 'supp' && x.k !== 'discretionary' ? 'Partial' : 'Verified'
      r.push({ id: id(), item: x.id, type, source: src, ref: x.src.split('· ')[1] || x.src, age: x.z === 'pay' && x.k !== 'hire' ? 9 : ageH + 1, state: st, amount: x.a, z: x.z, note: st === 'Stale' ? 'Payroll provider not connected; register uploaded manually 9 days ago.' : st === 'Unverified' ? 'Planning assumption from owner; no signed offer yet.' : st === 'Partial' ? 'Recurring purchase order; amount based on last 3 cycles.' : 'Document on file with due date and amount.' })
    }
  })
  return r
}

export const STATE_C: Record<EvState, string> = { Verified: '#22e0a0', Matched: '#22d3ee', Partial: '#f5d34a', Unverified: '#c9a4ff', Stale: '#ff8a3d', Missing: '#ff5a5f', Conflicting: '#ff5a5f' }
export const CERT_C: Record<Cert, string> = { committed: '#22e0a0', likely: '#f5d34a', uncertain: '#c9a4ff', off: '#8ea3cb' }

// Seeded historical decisions for outcome verification
export interface PastDecision {
  id: string
  n: string
  plan: string
  expected: number
  realized: number
  expDay: number
  actDay: number
  steps: { s: string; d: number }[]
  note: string
}
export const PAST: PastDecision[] = [
  { id: 'p1', n: 'Chase Customer D overdue invoice', plan: 'Recover EGP 60K before Supplier D payment', expected: 60000, realized: 60000, expDay: -9, actDay: -10, steps: [{ s: 'Detected', d: -16 }, { s: 'Approved', d: -15 }, { s: 'Executed', d: -14 }, { s: 'Outcome', d: -10 }], note: 'Paid one day early. Matched to CIB TXN 88412.' },
  { id: 'p2', n: 'Pay Supplier D early for discount', plan: 'Capture 3% early-payment discount', expected: 1650, realized: 1100, expDay: -7, actDay: -7, steps: [{ s: 'Detected', d: -12 }, { s: 'Approved', d: -11 }, { s: 'Executed', d: -7 }, { s: 'Outcome', d: -6 }], note: 'Supplier applied 2% instead of 3%. Discrepancy EGP 550 flagged.' },
]

// ---------------------------------------------------------------------------
// Provenance & freshness (spec: Evidence Layer)
export type Prov = 'Source-linked' | 'Document-supported' | 'Owner-confirmed' | 'Imported' | 'Derived' | 'Assumption'
export const provOf = (e: EvRec): Prov =>
  e.source === 'CIB bank feed' ? 'Source-linked' : e.source === 'QuickBooks' ? (e.type === 'Payment history' ? 'Derived' : 'Imported') : e.source === 'Owner input' ? 'Assumption' : e.source === '—' ? 'Assumption' : e.state === 'Verified' ? 'Document-supported' : 'Owner-confirmed'
export type Fresh = 'Current' | 'Needs review' | 'Stale'
export const freshOf = (age: number): Fresh => (age <= 7 ? 'Current' : age <= 30 ? 'Needs review' : 'Stale')
/** Economic event id: several source records describing one real-world event resolve to one cash event (no double counting). */
export const econOf = (e: EvRec) => (e.item ? 'EVT-' + e.item.toUpperCase() : e.z === 'core' ? 'EVT-OPENING' : 'EVT-' + e.id)

// ---------------------------------------------------------------------------
// Funding status ladder (spec: Funding Intelligence). Approved funding is not cash received.
export const FUND_STAGES = ['Hypothetical', 'In discussion', 'Term sheet', 'Committed', 'Received'] as const

// ---------------------------------------------------------------------------
// Optimization engine: best feasible combination of available moves under constraints.
export interface OptConstraints {
  allowFunding: boolean
  allowSupplier: boolean
  allowDiscretionary: boolean
  maxActions: number
}
export interface OptResult {
  ids: string[]
  s30: Stats
  s13: Stats
  feasible: boolean
  relief: number
  cost: number
}
export function optimize(ACT: Act[], its: Item[], c: OptConstraints): OptResult[] {
  const cand = ACT.filter((a) => a.s < 4 && (c.allowFunding || a.cat !== 'financing') && (c.allowSupplier || a.id !== 'a2') && (c.allowDiscretionary || (a.id !== 'a5' && a.id !== 'a6')))
  const out: OptResult[] = []
  for (let m = 0; m < 1 << cand.length; m++) {
    const ids = cand.filter((_, i) => m & (1 << i)).map((a) => a.id)
    if (ids.length > c.maxActions) continue
    const o = { ...SIM0(), rec: ids }
    const s30 = stats(o, its),
      s13 = stats(o, its, H13)
    const cost = ids.reduce((a, id) => a + (id === 'a4' ? 3 : id === 'a2' || id === 'a6' ? 2 : 1), 0)
    out.push({ ids, s30, s13, feasible: s30.bd < 0, relief: ids.reduce((a, id) => a + (ACT0.find((q) => q.id === id)?.rel || 0), 0), cost })
  }
  // feasible first, then highest 13-week low, then fewest/cheapest moves
  return out.sort((a, b) => +b.feasible - +a.feasible || b.s13.mn - a.s13.mn || a.cost - b.cost).slice(0, 6)
}
