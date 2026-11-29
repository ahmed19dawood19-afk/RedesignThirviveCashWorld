import { lazy, Suspense, useEffect } from 'react'
import { start, useS, type Screen } from './model/store'
import { Hotkeys, Radial, TopBar, Toast } from './ui/shell'
import CashWorld from './screens/CashWorld'

const L = (f: () => Promise<{ default: React.ComponentType }>) => lazy(f)
const SCREENS: Partial<Record<Screen, React.ComponentType>> = {
  world: CashWorld,
  cashnow: L(() => import('./screens/CashNow')),
  ahead: L(() => import('./screens/CashAhead')),
  outlook: L(() => import('./screens/Outlook')),
  evidence: L(() => import('./screens/Evidence')),
  health: L(() => import('./screens/Health')),
  audit: L(() => import('./screens/Audit')),
  scen: L(() => import('./screens/Scenarios')),
  recovery: L(() => import('./screens/Recovery')),
  prot: L(() => import('./screens/Protection')),
  actions: L(() => import('./screens/Actions')),
  outc: L(() => import('./screens/Outcomes')),
  conn: L(() => import('./screens/Connections')),
  mcp: L(() => import('./screens/Mcp')),
}

start()

export default function App() {
  const s = useS()
  useEffect(() => {
    document.title = 'Thirvive · Cash World'
  }, [])
  const C = SCREENS[s.nav]
  return (
    <div className="flex h-full min-h-0 min-w-[900px] bg-[radial-gradient(1200px_600px_at_60%_-10%,#0a1b40,#030917_70%)]">
      <Hotkeys />
      <Radial />
      <main className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <div className="min-h-0 flex-1">
          <Suspense fallback={null}>{C ? <C key={s.nav} /> : <div className="p-6 text-mu">Coming up…</div>}</Suspense>
        </div>
      </main>
      <Toast />
    </div>
  )
}
