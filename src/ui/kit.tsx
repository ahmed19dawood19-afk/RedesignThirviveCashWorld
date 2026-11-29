import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Level } from '../model/engine'

export const IC: Record<string, string> = {
  world: 'M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9zM12 9v6M9 12h6',
  cashnow: 'M3 6h18v12H3zM12 9.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5',
  ahead: 'M3 5h18v14H3zM10 9l5 3-5 3z',
  outlook: 'M5 20V10M10 20V4M15 20v-8M20 20V8',
  evidence: 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h3',
  health: 'M12 3a9 9 0 100 18 9 9 0 000-18M12 7v5l3 2',
  audit: 'M6 4h12v17H6zM9 4h6v3H9zM9 14l2 2 4-4',
  scen: 'M12 9a3 3 0 100 6 3 3 0 000-6M12 3v3M12 18v3M3 12h3M18 12h3',
  recovery: 'M12 3a9 9 0 100 18 9 9 0 000-18M8 12l3 3 5-6',
  prot: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  actions: 'M12 3a9 9 0 100 18 9 9 0 000-18M12 7v5h4',
  outc: 'M12 3a9 9 0 100 18 9 9 0 000-18M12 3v9l6 3',
  conn: 'M6 9.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5M18 3.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5M18 15.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5M8 11l8-5M8 13l8 5',
  mcp: 'M7 7h10v10H7zM10 4v3M14 4v3M10 17v3M14 17v3M4 10h3M4 14h3M17 10h3M17 14h3',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14M20 20l-4-4',
  bell: 'M6 9a6 6 0 1112 0c0 6 2 7 2 7H4s2-1 2-7M10 20a2 2 0 004 0',
  chev: 'M6 9l6 6 6-6',
  chevR: 'M9 6l6 6-6 6',
  chevL: 'M15 6l-6 6 6 6',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  rotL: 'M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4',
  rotR: 'M20 12a8 8 0 1 1-2.3-5.7M20 4v4h-4',
  home: 'M4 11l8-6 8 6v8H4zM9 19v-5h6v5',
  focus: 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M12 9a3 3 0 100 6 3 3 0 000-6',
  tilt: 'M3 17l9 4 9-4M3 12l9 4 9-4M12 3l9 4-9 4-9-4z',
  close: 'M6 6l12 12M18 6L6 18',
  pin: 'M12 21s-6-5.6-6-11a6 6 0 1112 0c0 5.4-6 11-6 11zM12 8a2 2 0 100 4 2 2 0 000-4',
  expand: 'M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7',
  panel: 'M3 4h18v16H3zM15 4v16',
  play: 'M8 5l11 7-11 7z',
  pause: 'M7 5h3v14H7zM14 5h3v14h-3z',
  check: 'M5 12l5 5 9-10',
  alert: 'M12 4l9 16H3zM12 10v4M12 17v.5',
  lock: 'M5 11h14v10H5zM8 11V7a4 4 0 018 0v4',
  link: 'M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1',
  spark: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6',
  bolt: 'M13 3L5 13h6l-1 8 8-10h-6z',
  file: 'M6 3h8l4 4v14H6zM14 3v4h4',
  bank: 'M3 9l9-5 9 5M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18',
  users: 'M8 11a3 3 0 100-6 3 3 0 000 6zM2 20c0-3.5 2.7-6 6-6s6 2.5 6 6M16 11a2.5 2.5 0 100-5M17 14c2.5.3 4.5 2.4 4.5 6',
  shield: 'M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6zM9.5 12l2 2 3.5-4',
  truck: 'M3 6h11v10H3zM14 9h4l3 3v4h-7M7 19a2 2 0 100-4 2 2 0 000 4M17 19a2 2 0 100-4 2 2 0 000 4',
  box: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9',
  db: 'M12 4c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3M4 7v10c0 1.7 3.6 3 8 3s8-1.3 8-3V7M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
  trend: 'M4 15l5-5 4 4 7-7M15 7h5v5',
  filter: 'M4 5h16l-6 8v6l-4-2v-4z',
  send: 'M4 12l16-8-6 16-3-7z',
  clock: 'M12 3a9 9 0 100 18 9 9 0 000-18M12 7v5l3 2',
  cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  layers: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5',
  replay: 'M4 12a8 8 0 108-8H8M8 1v6h6',
  target: 'M12 4a8 8 0 100 16 8 8 0 000-16M12 9a3 3 0 100 6 3 3 0 000-6',
  sun: 'M12 8a4 4 0 100 8 4 4 0 000-8M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
}

export function Icon({ n, s = 16, w = 1.7, className = '', style }: { n: string; s?: number; w?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" className={'shrink-0 ' + className} style={style} aria-hidden="true">
      <path d={IC[n] || IC.box} />
    </svg>
  )
}

export const LVC: Record<Level, { bg: string; fg: string }> = {
  safe: { bg: '#0c5a40', fg: '#38f0a8' },
  watch: { bg: '#5a4a0c', fg: '#f5d34a' },
  pressure: { bg: '#5a2a0e', fg: '#ff9a52' },
  critical: { bg: '#5c1418', fg: '#ff6b70' },
}
const TONE: Record<string, [string, string]> = {
  green: ['rgba(34,224,160,.14)', '#38f0a8'],
  cyan: ['rgba(34,211,238,.14)', '#67e8f9'],
  blue: ['rgba(47,123,255,.18)', '#7fb2ff'],
  yellow: ['rgba(245,211,74,.14)', '#f5d34a'],
  orange: ['rgba(255,138,61,.15)', '#ff9a52'],
  red: ['rgba(255,90,95,.15)', '#ff7a80'],
  violet: ['rgba(201,164,255,.14)', '#c9a4ff'],
  gray: ['rgba(142,163,203,.12)', '#a9b9dc'],
}
export type Tone = keyof typeof TONE
export function Chip({ tone = 'gray', children, dot, className = '' }: { tone?: Tone; children: ReactNode; dot?: boolean; className?: string }) {
  const [bg, fg] = TONE[tone]
  return (
    <span className={'inline-flex items-center gap-1.5 whitespace-nowrap rounded-[5px] px-2 py-[2px] text-[10.5px] font-bold ' + className} style={{ background: bg, color: fg }}>
      {dot && <i className="h-1.5 w-1.5 rounded-full" style={{ background: fg }} />}
      {children}
    </span>
  )
}
export const levelTone = (l: Level): Tone => (l === 'safe' ? 'green' : l === 'watch' ? 'yellow' : l === 'pressure' ? 'orange' : 'red')
export const certTone = (c: string): Tone => (c === 'committed' ? 'green' : c === 'likely' ? 'yellow' : c === 'uncertain' ? 'violet' : 'gray')
export const evTone = (s: string): Tone => (({ Verified: 'green', Matched: 'cyan', Partial: 'yellow', Unverified: 'violet', Stale: 'orange', Missing: 'red', Conflicting: 'red', Strong: 'green', Medium: 'yellow', Needed: 'violet' }) as Record<string, Tone>)[s] || 'gray'
export function LevelChip({ l }: { l: Level }) {
  return <Chip tone={levelTone(l)}>{l.toUpperCase()}</Chip>
}

export interface Kpi {
  label: string
  value: ReactNode
  sub?: ReactNode
  icon: string
  tint?: string
  onClick?: () => void
  active?: boolean
}
export function KpiStrip({ items, className = '' }: { items: Kpi[]; className?: string }) {
  return (
    <div className={'grid gap-2.5 ' + className} style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0,1fr))` }}>
      {items.map((k) => (
        <KpiCard key={k.label} {...k} />
      ))}
    </div>
  )
}
export function KpiCard({ label, value, sub, icon, tint = '#1a4fb8', onClick, active }: Kpi) {
  const C = onClick ? 'button' : 'div'
  return (
    <C onClick={onClick} className={'panel flex min-w-0 items-center gap-3 px-3 py-2.5 text-left transition ' + (onClick ? 'hover:border-[#2f63d8] ' : '') + (active ? 'border-[#2f7bff]! shadow-[0_0_14px_#2f7bff44]' : '')}>
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[9px]" style={{ background: tint }}>
        <Icon n={icon} s={16} className="text-white" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[11px] text-sub">{label}</span>
        <span className="block truncate text-[17px] font-semibold leading-tight tracking-tight">{value}</span>
        {sub && <span className="block truncate text-[10.5px] text-mu">{sub}</span>}
      </span>
    </C>
  )
}

export function Btn({ children, onClick, primary, small, className = '', disabled, title, icon }: { children?: ReactNode; onClick?: () => void; primary?: boolean; small?: boolean; className?: string; disabled?: boolean; title?: string; icon?: string }) {
  return (
    <button
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={
        'inline-flex items-center justify-center gap-1.5 rounded-lg border font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ' +
        (small ? 'h-7 px-2.5 text-[11.5px] ' : 'h-8 px-3 text-[12.5px] ') +
        (primary ? 'border-[#4a8bff] bg-gradient-to-b from-[#2a74ff] to-[#1c55d6] text-white shadow-[0_0_12px_#2f7bff55] hover:brightness-110 ' : 'border-[#2a56b8] bg-[#0a1836] text-[#dbe6ff] hover:bg-[#10224a] ') +
        className
      }
    >
      {icon && <Icon n={icon} s={14} />}
      {children}
    </button>
  )
}

export function Seg<T extends string | number>({ value, options, onChange, size = 'md' }: { value: T; options: { v: T; l: ReactNode }[]; onChange: (v: T) => void; size?: 'sm' | 'md' }) {
  return (
    <div className="inline-flex rounded-[9px] border border-line bg-[#07132e] p-0.5">
      {options.map((o) => (
        <button
          key={String(o.v)}
          onClick={() => onChange(o.v)}
          className={
            'rounded-[7px] font-medium transition ' +
            (size === 'sm' ? 'h-6 px-2.5 text-[11px] ' : 'h-7 px-3.5 text-[12.5px] ') +
            (value === o.v ? 'bg-gradient-to-b from-[#2358d8] to-[#1a43ab] text-white shadow-[0_0_12px_#2f7bff77,inset_0_0_0_1px_#3d6fe8]' : 'text-[#cfdcff] hover:text-white')
          }
        >
          {o.l}
        </button>
      ))}
    </div>
  )
}

export function Tabs<T extends string>({ value, tabs, onChange }: { value: T; tabs: { v: T; l: string; n?: number | string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex items-center gap-1">
      {tabs.map((t) => (
        <button key={t.v} onClick={() => onChange(t.v)} className={'flex items-center gap-1.5 rounded-md px-2 py-1 text-[11.5px] font-semibold transition ' + (value === t.v ? 'bg-[#14306e] text-white' : 'text-mu hover:text-tx')}>
          {t.l}
          {t.n !== undefined && <span className={'rounded px-1 text-[10px] ' + (value === t.v ? 'bg-[#2f7bff] text-white' : 'bg-[#12285a] text-sub')}>{t.n}</span>}
        </button>
      ))}
    </div>
  )
}

export function Bar({ v, col = 'linear-gradient(90deg,#22e0a0,#22d3ee)', className = '' }: { v: number; col?: string; className?: string }) {
  return (
    <div className={'h-1.5 flex-1 overflow-hidden rounded-full bg-[#14254a] ' + className}>
      <i className="block h-full rounded-full transition-all duration-500" style={{ width: Math.max(0, Math.min(100, v)) + '%', background: col }} />
    </div>
  )
}

export function Row({ k, v, vc, sub }: { k: ReactNode; v: ReactNode; vc?: string; sub?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-line2 py-[6px] text-[11.5px] last:border-0">
      <span className="text-sub">
        {k}
        {sub && <span className="block text-[10px] text-mu">{sub}</span>}
      </span>
      <b className="text-right font-semibold" style={{ color: vc }}>
        {v}
      </b>
    </div>
  )
}

export function Section({ title, right, children, className = '' }: { title: ReactNode; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={'mt-3.5 ' + className}>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="eyebrow">{title}</span>
        {right}
      </div>
      {children}
    </div>
  )
}

/** WareTrack-style tracking stepper */
export function Stepper({ steps, at, className = '' }: { steps: { l: string; s?: string }[]; at: number; className?: string }) {
  return (
    <div className={'flex items-start ' + className}>
      {steps.map((s, i) => {
        const done = i < at,
          cur = i === at
        return (
          <div key={i} className="relative flex min-w-0 flex-1 flex-col items-center">
            {i > 0 && <span className="absolute top-[9px] right-1/2 left-[-50%] h-[2px]" style={{ background: i <= at ? 'linear-gradient(90deg,#2f7bff,#22d3ee)' : '#17306b' }} />}
            <span className={'relative z-10 grid h-5 w-5 place-items-center rounded-full border-2 ' + (cur ? 'border-[#22d3ee] bg-[#1d63ee] shadow-[0_0_12px_#22d3ee]' : done ? 'border-[#2f7bff] bg-[#1747b8]' : 'border-[#2a4a8a] bg-[#0a1836]')}>
              {done ? <Icon n="check" s={10} w={3} className="text-white" /> : cur ? <i className="h-1.5 w-1.5 rounded-full bg-white" /> : null}
            </span>
            <span className={'mt-1 w-full truncate px-0.5 text-center text-[10.5px] ' + (cur ? 'font-semibold text-white' : done ? 'text-sub' : 'text-mu')}>{s.l}</span>
            {s.s && <span className="w-full truncate text-center text-[9.5px] text-mu">{s.s}</span>}
          </div>
        )
      })}
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="grid place-items-center rounded-lg border border-dashed border-line px-4 py-6 text-center text-[12px] text-mu">{children}</div>
}

export function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [s, setS] = useState({ w: 0, h: 0 })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setS({ w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height) }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, s] as const
}

/** Inspector header in the WareTrack style: eyebrow, title, subtitle, close */
export function InspectorHead({ eyebrow, title, sub, icon, tint = '#14306e', onClose, right }: { eyebrow: string; title: ReactNode; sub?: ReactNode; icon: string; tint?: string; onClose?: () => void; right?: ReactNode }) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px]" style={{ background: tint }}>
        <Icon n={icon} s={18} className="text-white" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="eyebrow text-[9.5px]! text-[#7fb2ff]!">{eyebrow}</div>
        <div className="truncate text-[15px] font-semibold leading-tight">{title}</div>
        {sub && <div className="truncate text-[11px] text-mu">{sub}</div>}
      </div>
      {right}
      {onClose && (
        <button onClick={onClose} aria-label="Close" className="grid h-7 w-7 place-items-center rounded-md text-mu hover:bg-[#12285a] hover:text-white">
          <Icon n="close" s={14} />
        </button>
      )}
    </div>
  )
}

export function MiniStat({ l, v, sub, bar, col }: { l: string; v: ReactNode; sub?: ReactNode; bar?: number; col?: string }) {
  return (
    <div className="rounded-lg border border-line2 bg-[#081633] px-2.5 py-2">
      <div className="text-[10px] text-mu">{l}</div>
      <div className="text-[14px] font-semibold" style={{ color: col }}>
        {v}
        {sub && <span className="ml-1 text-[10.5px] font-normal text-mu">{sub}</span>}
      </div>
      {bar !== undefined && <Bar v={bar} className="mt-1.5" />}
    </div>
  )
}
