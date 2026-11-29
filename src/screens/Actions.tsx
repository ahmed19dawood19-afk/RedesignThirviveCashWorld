import { setAP, useS } from '../model/store'
import { STG } from '../model/engine'
import { Chip, type Kpi } from '../ui/kit'
import { ActionCard } from '../ui/fin'
import { PanelTitle, Workspace } from '../ui/shell'

export default function Actions() {
  const s = useS()
  const kpis: Kpi[] = STG.map((g, i) => ({ label: g, value: s.ACT.filter((a) => a.s === i).length, sub: i === 2 ? 'Needs your approval' : i >= 4 ? 'Changed real cash' : 'In pipeline', icon: i >= 4 ? 'check' : i === 2 ? 'lock' : 'actions', tint: i >= 4 ? '#0d6a50' : i === 2 ? '#b8581a' : '#1a4fb8' }))
  return (
    <Workspace
      kpis={kpis}
      main={
        <div className="flex h-full flex-col">
          <PanelTitle
            title="Action pipeline"
            sub="Detected → Prepared → Awaiting owner → Approved → Executed → Outcome. Nothing executes without owner approval."
            right={<label className="flex items-center gap-2 text-[11.5px] text-sub"><input type="checkbox" checked={s.AP} onChange={(e) => setAP(e.target.checked)} />Autopilot preparation <Chip tone="yellow">approval still required</Chip></label>}
          />
          <div className="scroll grid min-h-0 flex-1 grid-cols-6 gap-2 p-3">
            {STG.map((g, i) => (
              <div key={g} className="flex min-w-[170px] flex-col rounded-[10px] border border-line2 bg-[#061129] p-2">
                <div className="mb-2 flex justify-between text-[11px] font-semibold text-sub">{g}<span className="text-mu">{s.ACT.filter((a) => a.s === i).length}</span></div>
                <div className="space-y-2">{s.ACT.filter((a) => a.s === i).map((a) => <ActionCard key={a.id} a={a} />)}</div>
              </div>
            ))}
          </div>
        </div>
      }
    />
  )
}
