import { useEffect, useRef } from 'react'
import { WorldRenderer } from './renderer'
import { S, sel, useS, zoneCards } from '../model/store'
import { ZONES, type EntityKey } from '../model/engine'
import { Icon, LVC } from '../ui/kit'

const ZICON: Record<EntityKey, string> = { core: 'shield', cust: 'users', supp: 'truck', pay: 'users', tax: 'bank', fin: 'bank', depot: 'box', vault: 'db' }

export default function WorldCanvas({ rref }: { rref: React.MutableRefObject<WorldRenderer | null> }) {
  const wrap = useRef<HTMLDivElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)
  const labels = useRef<Record<string, HTMLButtonElement | null>>({})
  const s = useS()
  const cards = zoneCards()

  useEffect(() => {
    const r = new WorldRenderer(cv.current!)
    rref.current = r
    const el = wrap.current!
    const ro = new ResizeObserver(([e]) => r.resize(e.contentRect.width, e.contentRect.height))
    ro.observe(el)
    let raf = 0,
      last = performance.now(),
      focus = -1
    const loop = (t: number) => {
      const dt = Math.min(0.1, (t - last) / 1000)
      last = t
      if (S.focus !== focus) {
        focus = S.focus
        if (focus > 0) r.focus(S.focusKey)
      }
      if (r.W > 0) {
        r.frame(dt)
        const compact = r.scale < 15
        for (const k of Object.keys(labels.current)) {
          const n = labels.current[k]
          if (!n) continue
          const [x, y] = r.anchor(k as EntityKey)
          const vis = x > -80 && x < r.W + 80 && y > -40 && y < r.H + 140
          n.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`
          n.style.visibility = vis ? 'visible' : 'hidden'
          n.dataset.compact = compact ? '1' : '0'
        }
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    // pointer: drag = pan, right/shift drag = rotate, alt drag = tilt, wheel = zoom at cursor
    let drag: null | { x: number; y: number; m: number; mode: 'pan' | 'rot' | 'tilt'; id: number } = null
    const pts = new Map<number, [number, number]>()
    let pinch = 0
    const down = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest('[data-ui]')) return
      pts.set(e.pointerId, [e.clientX, e.clientY])
      if (pts.size === 2) {
        const [a, b] = [...pts.values()]
        pinch = Math.hypot(a[0] - b[0], a[1] - b[1])
      }
      drag = { x: e.clientX, y: e.clientY, m: 0, id: e.pointerId, mode: e.button === 2 || e.shiftKey ? 'rot' : e.altKey || e.ctrlKey ? 'tilt' : 'pan' }
      el.setPointerCapture(e.pointerId)
    }
    const move = (e: PointerEvent) => {
      const rc = el.getBoundingClientRect()
      if (pts.has(e.pointerId)) pts.set(e.pointerId, [e.clientX, e.clientY])
      if (pts.size === 2) {
        const [a, b] = [...pts.values()]
        const d = Math.hypot(a[0] - b[0], a[1] - b[1])
        if (pinch) r.zoomAt(d / pinch)
        pinch = d
        if (drag) drag.m = 99
        return
      }
      if (drag && drag.id === e.pointerId) {
        const dx = e.clientX - drag.x,
          dy = e.clientY - drag.y
        drag.x = e.clientX
        drag.y = e.clientY
        drag.m += Math.abs(dx) + Math.abs(dy)
        if (drag.mode === 'pan') r.pan(dx, dy)
        else if (drag.mode === 'rot') {
          r.rotate(-dx * 0.008)
          r.tilt(dy * 0.004)
        } else r.tilt(dy * 0.006)
        el.style.cursor = 'grabbing'
      } else {
        const h = r.hit(e.clientX - rc.left, e.clientY - rc.top)
        r.hover = h
        el.style.cursor = h ? 'pointer' : 'grab'
      }
    }
    const up = (e: PointerEvent) => {
      pts.delete(e.pointerId)
      if (pts.size < 2) pinch = 0
      if (drag && drag.id === e.pointerId && drag.m < 5 && e.button !== 2) {
        const rc = el.getBoundingClientRect()
        const h = r.hit(e.clientX - rc.left, e.clientY - rc.top)
        sel(h)
      }
      if (drag && drag.id === e.pointerId) drag = null
      el.style.cursor = 'grab'
    }
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      const rc = el.getBoundingClientRect()
      r.zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - rc.left, e.clientY - rc.top)
    }
    const ctx = (e: Event) => e.preventDefault()
    const key = (e: KeyboardEvent) => {
      if (document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return
      const k = e.key
      if (k === 'q' || k === 'Q') r.rotate(Math.PI / 4)
      else if (k === 'e' || k === 'E') r.rotate(-Math.PI / 4)
      else if (k === '+' || k === '=') r.zoomAt(1.25)
      else if (k === '-') r.zoomAt(0.8)
      else if (k === 'ArrowLeft') r.pan(60, 0)
      else if (k === 'ArrowRight') r.pan(-60, 0)
      else if (k === 'ArrowUp') r.pan(0, 60)
      else if (k === 'ArrowDown') r.pan(0, -60)
      else if (k === 'h' || k === 'H') r.home()
      else if (k === 'Escape') sel(null)
      else return
      e.preventDefault()
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('wheel', wheel, { passive: false })
    el.addEventListener('contextmenu', ctx)
    window.addEventListener('keydown', key)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('wheel', wheel)
      el.removeEventListener('contextmenu', ctx)
      window.removeEventListener('keydown', key)
      rref.current = null
    }
  }, [rref])

  return (
    <div ref={wrap} className="absolute inset-0 touch-none overflow-hidden select-none" style={{ cursor: 'grab' }} role="application" aria-label="Interactive isometric Cash World. Drag to pan, right-drag or shift-drag to rotate, scroll to zoom, Q/E rotate, H resets.">
      <canvas ref={cv} className="absolute inset-0 h-full w-full" />
      {cards.map((c) => {
        const z = ZONES[c.k],
          on = s.sel === c.k,
          lv = LVC[c.st]
        return (
          <button
            key={c.k}
            data-ui
            ref={(n) => { labels.current[c.k] = n }}
            onClick={() => sel(on ? null : c.k)}
            className={'group absolute top-0 left-0 mb-2 flex items-center gap-2 rounded-[10px] border px-2 py-1.5 text-left whitespace-nowrap shadow-[0_4px_18px_#000a] backdrop-blur-[6px] transition-colors data-[compact=1]:px-1.5 data-[compact=1]:py-1 ' + (on ? 'border-[#22d3ee] bg-[rgba(12,32,72,.95)] shadow-[0_0_18px_#22d3ee55]' : 'border-[#1c3a78] bg-[rgba(6,15,36,.86)] hover:border-[#3d86ff]')}
            style={{ visibility: 'hidden', willChange: 'transform' }}
          >
            <span className="relative grid h-7 w-7 shrink-0 place-items-center rounded-full group-data-[compact=1]:h-5 group-data-[compact=1]:w-5" style={{ background: z.c + '33', boxShadow: 'inset 0 0 0 1.5px ' + z.c }}>
              <Icon n={ZICON[c.k]} s={14} className="text-white group-data-[compact=1]:hidden" />
              {c.alert > 0 && <i className="pulse absolute -top-1 -right-1 grid h-3.5 w-3.5 place-items-center rounded-full bg-rd text-[8.5px] font-extrabold text-white not-italic">!</i>}
            </span>
            <span className="leading-tight">
              <b className="block text-[12px] font-semibold">{z.n}</b>
              <span className="block text-[12.5px] font-bold group-data-[compact=1]:hidden" style={{ color: c.vc }}>
                {c.v}
              </span>
              <span className="flex items-center gap-1 text-[10px] text-[#aebce0] group-data-[compact=1]:hidden">
                {c.k === 'core' ? (
                  <span className="rounded px-1.5 py-px text-[9.5px] font-bold" style={{ background: lv.bg, color: lv.fg }}>
                    {c.sub}
                  </span>
                ) : (
                  <>
                    <i className="h-1.5 w-1.5 rounded-full" style={{ background: lv.fg }} />
                    {c.sub}
                  </>
                )}
              </span>
            </span>
          </button>
        )
      })}
    </div>
  )
}
