import { S, resetSim, runScenario, setSim, useS } from '../model/store'
import { ACT0, BUF, DT, EG, FUND_STAGES, H13, series, stats } from '../model/engine'
import { Btn, Chip, InspectorHead, Row, Section, type Kpi } from '../ui/kit'
import { Chart, Legend } from '../ui/fin'
import { PanelTitle, Workspace } from '../ui/shell'

const SL: [keyof typeof S.sim, string, number, number, string][] = [
  ['lateA', 'Customer A pays late', 0, 30, 'days'],
  ['lateB', 'Customer B pays late', 0, 30, 'days'],
  ['sup', 'Shift Supplier A payment', -7, 14, 'days'],
  ['rev', 'Receivables change', -30, 30, '%'],
  ['disc', 'Cut discretionary spend', 0, 100, '%'],
  ['hire', 'Delay planned hire', 0, 60, 'days'],
]

export default function Scenarios() {
  const s = useS()
  const o = s.sim
  const b = stats(null, s.items, H13)
  const r = stats(o, s.items, H13)
  const bs = series(null, s.items, 0, H13)
  const rs = series(o, s.items, 0, H13)
  const kpis: Kpi[] = [
    { label: 'Scenario low (13 wk)', value: EG(r.mn), sub: 'on ' + DT(r.at) + ' · base ' + EG(b.mn), icon: 'trend', tint: '#1a4fb8' },
    { label: 'Buffer breach', value: r.bd < 0 ? 'None' : DT(r.bd), sub: b.bd < 0 ? 'Base: none' : 'Base: ' + DT(b.bd), icon: 'alert', tint: r.bd < 0 ? '#0d6a50' : '#8a2a1f' },
    { label: 'Days under buffer', value: r.days, sub: 'base ' + b.days, icon: 'clock', tint: '#b8581a' },
    { label: 'Saved runs', value: s.runs.length, sub: 'Private until shared', icon: 'replay', tint: '#4a35a8' },
  ]
  return (
    <Workspace
      kpis={kpis}
      right={
        <div>
          <InspectorHead eyebrow="Scenario" title="Assumptions" sub="Scenarios never change your real Cash Path" icon="scen" />
          {SL.map(([k, l, mn, mx, u]) => (
            <label key={k} className="mt-3 block text-[11.5px]">
              <div className="flex justify-between text-sub"><span>{l}</span><b className="text-tx">{o[k] as number} {u}</b></div>
              <input type="range" min={mn} max={mx} value={o[k] as number} onChange={(e) => setSim({ [k]: +e.target.value })} className="w-full accent-[#2f7bff]" />
            </label>
          ))}
          <Section title="Funding facility">
            <label className="flex items-center gap-2 text-[11.5px]">
              <input type="checkbox" checked={o.fund != null} onChange={(e) => setSim({ fund: e.target.checked ? 14 : null })} />
              Draw facility (assumption: {FUND_STAGES[0]})
            </label>
            {o.fund != null && <input type="range" min={0} max={60} value={o.fund} onChange={(e) => setSim({ fund: +e.target.value })} className="w-full" />}
          </Section>
          <Section title="Include moves">
            {ACT0.map((a) => (
              <label key={a.id} className="flex items-center gap-2 py-0.5 text-[11.5px]">
                <input type="checkbox" checked={o.rec.includes(a.id)} onChange={() => setSim({ rec: o.rec.includes(a.id) ? o.rec.filter((x) => x !== a.id) : [...o.rec, a.id] })} />
                {a.n}
              </label>
            ))}
          </Section>
          <div className="mt-4 flex gap-2">
            <Btn primary onClick={() => runScenario('Scenario workspace')}>Save run</Btn>
            <Btn onClick={resetSim}>Reset</Btn>
          </div>
        </div>
      }
      main={
        <div className="flex h-full flex-col">
          <PanelTitle title="Scenario vs baseline · 13 weeks" sub="Safety path: all outflows, committed inflows only" right={<Legend items={[{ l: 'Baseline', col: '#8ea3cb', dash: true }, { l: 'Scenario', col: '#22d3ee' }, { l: 'Buffer', col: '#ff8a3d', dash: true }]} />} />
          <div className="min-h-0 flex-1 p-3">
            <Chart className="h-full" buffer={BUF} xLabel={(i: number) => DT(i)} tickEvery={14} lines={[{ v: bs.map((x) => x.safe), col: '#8ea3cb', dash: '4 4' }, { v: rs.map((x) => x.safe), col: '#22d3ee', w: 2, area: true }]} />
          </div>
        </div>
      }
      bottomH={130}
      bottom={
        <div className="flex h-full flex-col">
          <PanelTitle title="Comparison" />
          <div className="grid flex-1 grid-cols-3 gap-3 px-4 py-2 text-[12px]">
            <div className="rounded-lg border border-line2 p-2"><Row k="Lowest cash" v={EG(r.mn)} sub={'Δ ' + EG(r.mn - b.mn)} /></div>
            <div className="rounded-lg border border-line2 p-2"><Row k="Expected-path low" v={EG(r.emn)} sub={'Δ ' + EG(r.emn - b.emn)} /></div>
            <div className="rounded-lg border border-line2 p-2"><Row k="Status" v={<Chip tone={r.bd < 0 ? 'green' : 'red'}>{r.bd < 0 ? 'Buffer holds' : 'Breach ' + DT(r.bd)}</Chip>} /></div>
          </div>
        </div>
      }
    />
  )
}
