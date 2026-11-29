import { buildCity, ENT, EXT, isWater, pathAt, ROADS, ROUTES, type Box } from './city'
import { CERT_C, H, eff, kk, LC, ZONES, type EntityKey } from '../model/engine'
import { S, floatFx, levelAt, so } from '../model/store'

const TAU = Math.PI * 2
const DEG = Math.PI / 180
export interface Cam {
  yaw: number
  pitch: number
  zoom: number
  x: number
  y: number
}
export const HOME: Cam = { yaw: 45 * DEG, pitch: 31 * DEG, zoom: 0.8, x: 0, y: 1.5 }

const rgbCache = new Map<string, [number, number, number]>()
const rgb = (h: string) => {
  let v = rgbCache.get(h)
  if (!v) {
    const n = parseInt(h.slice(1), 16)
    v = [(n >> 16) & 255, (n >> 8) & 255, n & 255]
    rgbCache.set(h, v)
  }
  return v
}
const shCache = new Map<string, string>()
const shade = (h: string, f: number) => {
  const key = h + ((f * 100) | 0)
  let s = shCache.get(key)
  if (!s) {
    const [r, g, b] = rgb(h)
    s = `rgb(${Math.min(255, r * f) | 0},${Math.min(255, g * f) | 0},${Math.min(255, b * f) | 0})`
    shCache.set(key, s)
  }
  return s
}
const rgba = (h: string, a: number) => {
  const [r, g, b] = rgb(h)
  return `rgba(${r},${g},${b},${a})`
}
const hash3 = (a: number, b: number, c: number) => {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}
function glowSprite(col: string) {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  gr.addColorStop(0, rgba(col, 0.95))
  gr.addColorStop(0.18, rgba(col, 0.55))
  gr.addColorStop(1, rgba(col, 0))
  g.fillStyle = gr
  g.fillRect(0, 0, 64, 64)
  return c
}

const FACES: [number, number][] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
]
const LIGHT = (() => {
  const l = Math.hypot(-0.55, -0.35)
  return [-0.55 / l, -0.35 / l]
})()

interface Car {
  axis: 0 | 1
  r: number
  lane: number
  p: number
  v: number
}

export class WorldRenderer {
  cv: HTMLCanvasElement
  g: CanvasRenderingContext2D
  W = 0
  H = 0
  dpr = 1
  cam: Cam = { ...HOME }
  tgt: Cam = { ...HOME }
  city = buildCity()
  hover: EntityKey | null = null
  T = 0
  cars: Car[] = []
  spr = { warm: null as unknown as HTMLCanvasElement, white: null as unknown as HTMLCanvasElement, red: null as unknown as HTMLCanvasElement, cyan: null as unknown as HTMLCanvasElement }
  // per-frame projection constants
  private cy = 1
  private sy = 0
  private sp = 0.5
  private cp = 0.86
  private Sc = 20
  private ox = 0
  private oy = 0
  private order: (Box | { tree: number })[] = []
  private orderYaw = 999

  constructor(cv: HTMLCanvasElement) {
    this.cv = cv
    this.g = cv.getContext('2d')!
    this.spr.warm = glowSprite('#ffc879')
    this.spr.white = glowSprite('#e8f4ff')
    this.spr.red = glowSprite('#ff4d5a')
    this.spr.cyan = glowSprite('#22d3ee')
    let s = 99
    const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
    const inner = ROADS.filter((x) => Math.abs(x) < 40)
    for (let i = 0; i < 70; i++) this.cars.push({ axis: (i % 2) as 0 | 1, r: inner[Math.floor(r() * inner.length)], lane: r() > 0.5 ? 0.45 : -0.45, p: r() * 80 - 40, v: (1.4 + r() * 2.2) * (r() > 0.5 ? 1 : -1) })
  }

  baseScale() {
    return Math.min(this.W / 46, this.H / 29)
  }
  resize(w: number, h: number) {
    this.dpr = Math.min(2, window.devicePixelRatio || 1)
    this.W = w
    this.H = h
    this.cv.width = Math.round(w * this.dpr)
    this.cv.height = Math.round(h * this.dpr)
  }
  private setup(c: Cam) {
    this.cy = Math.cos(c.yaw)
    this.sy = Math.sin(c.yaw)
    this.sp = Math.sin(c.pitch)
    this.cp = Math.cos(c.pitch)
    this.Sc = this.baseScale() * c.zoom
    this.ox = this.W / 2
    this.oy = this.H / 2 + this.Sc * 1.5
  }
  get scale() {
    return this.Sc
  }
  /** world → screen; returns [sx, sy, depth] */
  P(x: number, y: number, z = 0): [number, number, number] {
    const dx = x - this.cam.x,
      dy = y - this.cam.y
    const u = dx * this.cy - dy * this.sy
    const v = dx * this.sy + dy * this.cy
    return [this.ox + u * this.Sc, this.oy + (v * this.sp - z * this.cp) * this.Sc, v]
  }
  unproj(sx: number, sy: number, c: Cam = this.cam): [number, number] {
    const Sc = this.baseScale() * c.zoom
    const u = (sx - this.W / 2) / Sc,
      v = (sy - this.H / 2 - Sc * 1.5) / (Sc * Math.sin(c.pitch))
    const co = Math.cos(c.yaw),
      si = Math.sin(c.yaw)
    return [c.x + u * co + v * si, c.y - u * si + v * co]
  }

  // camera ---------------------------------------------------------------
  pan(dx: number, dy: number) {
    const Sc = this.baseScale() * this.tgt.zoom
    const du = dx / Sc,
      dv = dy / (Sc * Math.sin(this.tgt.pitch))
    const co = Math.cos(this.tgt.yaw),
      si = Math.sin(this.tgt.yaw)
    this.tgt.x -= du * co + dv * si
    this.tgt.y -= -du * si + dv * co
    this.clamp()
    this.cam.x = this.tgt.x
    this.cam.y = this.tgt.y
  }
  zoomAt(f: number, sx = this.W / 2, sy = this.H / 2) {
    const before = this.unproj(sx, sy, this.tgt)
    this.tgt.zoom = Math.max(0.55, Math.min(3.4, this.tgt.zoom * f))
    const after = this.unproj(sx, sy, this.tgt)
    this.tgt.x += before[0] - after[0]
    this.tgt.y += before[1] - after[1]
    this.clamp()
  }
  rotate(d: number) {
    this.tgt.yaw += d
  }
  tilt(d: number) {
    this.tgt.pitch = Math.max(20 * DEG, Math.min(58 * DEG, this.tgt.pitch + d))
  }
  home() {
    const turns = Math.round((this.tgt.yaw - HOME.yaw) / TAU)
    this.tgt = { ...HOME, yaw: HOME.yaw + turns * TAU }
  }
  focus(k: string) {
    if (k === 'wide' || !(k in ENT)) {
      this.tgt.zoom = Math.min(this.tgt.zoom, HOME.zoom)
      this.tgt.x = HOME.x
      this.tgt.y = HOME.y
      return
    }
    const e = ENT[k as EntityKey]
    this.tgt.x = e.x
    this.tgt.y = e.y + (k === 'core' ? 0 : 0)
    this.tgt.zoom = Math.max(this.tgt.zoom, 1.6)
  }
  clamp() {
    this.tgt.x = Math.max(-34, Math.min(34, this.tgt.x))
    this.tgt.y = Math.max(-34, Math.min(34, this.tgt.y))
  }
  get yawDeg() {
    return Math.round(((((this.cam.yaw / DEG) % 360) + 360) % 360))
  }

  // hit test -------------------------------------------------------------
  private facePolys(b: Box): [number, number][][] {
    const z0 = b.z0 || 0,
      z1 = z0 + b.h
    const c: [number, number][] = [
      [b.x, b.y],
      [b.x + b.w, b.y],
      [b.x + b.w, b.y + b.d],
      [b.x, b.y + b.d],
    ]
    const out: [number, number][][] = []
    for (let i = 0; i < 4; i++) {
      const n = FACES[i]
      if (n[0] * this.sy + n[1] * this.cy <= 0) continue
      const A = c[i],
        B = c[(i + 1) % 4]
      out.push([this.P(A[0], A[1], z0), this.P(B[0], B[1], z0), this.P(B[0], B[1], z1), this.P(A[0], A[1], z1)].map((p) => [p[0], p[1]] as [number, number]))
    }
    out.push(c.map((p) => { const q = this.P(p[0], p[1], z1); return [q[0], q[1]] as [number, number] }))
    return out
  }
  hit(sx: number, sy: number): EntityKey | null {
    this.setup(this.cam)
    const cands = this.city.boxes.filter((b) => b.ent).map((b) => ({ b, dep: this.P(b.x + b.w / 2, b.y + b.d / 2)[2] })).sort((a, b) => b.dep - a.dep)
    for (const { b } of cands) for (const poly of this.facePolys(b)) if (inPoly(sx, sy, poly)) return b.ent!
    const [x, y] = this.unproj(sx, sy)
    if (Math.hypot(x, y) < 5) return 'core'
    for (const k of Object.keys(ENT) as EntityKey[]) {
      const e = ENT[k]
      if (k !== 'core' && Math.abs(x - e.x) < 5.2 && Math.abs(y - e.y) < 5.2) return k
    }
    return null
  }
  anchor(k: EntityKey): [number, number] {
    const e = ENT[k]
    const p = this.P(e.x, e.y, e.top + 0.4)
    return [p[0], p[1]]
  }

  // drawing ---------------------------------------------------------------
  frame(dt: number) {
    this.T += dt
    const c = this.cam,
      t = this.tgt,
      k = 1 - Math.pow(0.0008, dt)
    let dyaw = ((((t.yaw - c.yaw + Math.PI) % TAU) + TAU) % TAU) - Math.PI
    c.yaw += dyaw * k
    c.pitch += (t.pitch - c.pitch) * k
    c.zoom += (t.zoom - c.zoom) * k
    c.x += (t.x - c.x) * k
    c.y += (t.y - c.y) * k
    if (Math.abs(dyaw) < 1e-4) c.yaw = t.yaw
    this.setup(c)
    const g = this.g
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    g.clearRect(0, 0, this.W, this.H)
    const bg = g.createRadialGradient(this.W * 0.55, this.H * 0.1, 0, this.W * 0.55, this.H * 0.4, Math.max(this.W, this.H))
    bg.addColorStop(0, '#0b1d45')
    bg.addColorStop(0.6, '#040c1f')
    bg.addColorStop(1, '#030917')
    g.fillStyle = bg
    g.fillRect(0, 0, this.W, this.H)
    this.drawGround()
    this.drawRoutes()
    this.drawLights()
    this.drawObjects()
    this.drawCars(dt)
    this.drawSelection()
    this.drawEvents()
    // vignette
    const vg = g.createRadialGradient(this.W / 2, this.H / 2, Math.min(this.W, this.H) * 0.35, this.W / 2, this.H / 2, Math.max(this.W, this.H) * 0.75)
    vg.addColorStop(0, 'rgba(3,9,23,0)')
    vg.addColorStop(1, 'rgba(3,9,23,.78)')
    g.fillStyle = vg
    g.fillRect(0, 0, this.W, this.H)
  }

  private poly(pts: [number, number][], z = 0) {
    const g = this.g
    g.beginPath()
    pts.forEach((p, i) => {
      const q = this.P(p[0], p[1], z)
      if (i) g.lineTo(q[0], q[1])
      else g.moveTo(q[0], q[1])
    })
    g.closePath()
  }
  private rect(x: number, y: number, w: number, d: number, z = 0) {
    this.poly([[x, y], [x + w, y], [x + w, y + d], [x, y + d]], z)
  }
  private circle(x: number, y: number, r: number, z = 0, n = 40) {
    const g = this.g
    g.beginPath()
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * TAU
      const q = this.P(x + Math.cos(a) * r, y + Math.sin(a) * r, z)
      if (i) g.lineTo(q[0], q[1])
      else g.moveTo(q[0], q[1])
    }
    g.closePath()
  }

  private drawGround() {
    const g = this.g,
      S = this.Sc
    this.rect(-EXT, -EXT, EXT * 2, EXT * 2)
    g.fillStyle = '#060f25'
    g.fill()
    // water
    g.fillStyle = '#041834'
    for (const w of this.city.water) {
      this.rect(w[0], w[1], w[2], w[3])
      g.fill()
    }
    g.save()
    g.strokeStyle = 'rgba(80,160,255,.10)'
    g.lineWidth = 1
    for (let i = 0; i < 26; i++) {
      const y = 8 + i * 1.4,
        off = Math.sin(this.T * 0.6 + i) * 1.5
      for (let j = 0; j < 3; j++) {
        const x = 20 + j * 8 + off + (i % 3) * 2
        if (!isWater(x, y) || !isWater(x + 2.5, y)) continue
        const a = this.P(x, y),
          b = this.P(x + 2.5, y)
        g.beginPath()
        g.moveTo(a[0], a[1])
        g.lineTo(b[0], b[1])
        g.stroke()
      }
    }
    g.restore()
    // quay edge
    g.strokeStyle = 'rgba(34,211,238,.35)'
    g.lineWidth = Math.max(1, S * 0.08)
    this.poly([[EXT, -5], [31, -5], [31, 7], [19, 7], [19, 19], [7, 19], [7, 31], [-5, 31], [-5, EXT]])
    g.stroke()
    // blocks
    for (const b of this.city.ground) {
      this.rect(b.x, b.y, b.w, b.d)
      g.fillStyle = b.col
      g.fill()
      if (b.edge) {
        g.strokeStyle = b.edge
        g.lineWidth = Math.max(0.8, S * 0.07)
        g.stroke()
      }
      if (b.kind === 'lot' && S > 10) {
        g.strokeStyle = 'rgba(120,150,210,.16)'
        g.lineWidth = 1
        g.beginPath()
        for (let i = 1; i < 9; i++) {
          const a = this.P(b.x + i * 1.1, b.y + b.d - 2.2),
            c = this.P(b.x + i * 1.1, b.y + b.d - 0.6)
          g.moveTo(a[0], a[1])
          g.lineTo(c[0], c[1])
        }
        g.stroke()
      }
    }
    // core plaza glow
    const cc = this.P(0, 0)
    g.save()
    g.translate(cc[0], cc[1])
    g.scale(1, this.sp)
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 9 * S)
    gr.addColorStop(0, 'rgba(47,123,255,.35)')
    gr.addColorStop(1, 'rgba(47,123,255,0)')
    g.fillStyle = gr
    g.beginPath()
    g.arc(0, 0, 9 * S, 0, TAU)
    g.fill()
    g.restore()
    // road markings
    g.save()
    g.strokeStyle = 'rgba(70,110,190,.35)'
    g.lineWidth = Math.max(0.6, S * 0.05)
    g.setLineDash([S * 0.6, S * 0.6])
    g.beginPath()
    for (const r of ROADS) {
      if (Math.abs(r) > 40) continue
      for (let s = -42; s < 42; s += 12) {
        for (const ax of [0, 1]) {
          const mx = ax ? r : s + 6,
            my = ax ? s + 6 : r
          if (isWater(mx, my)) continue
          const a = ax ? this.P(r, s) : this.P(s, r),
            b = ax ? this.P(r, s + 12) : this.P(s + 12, r)
          g.moveTo(a[0], a[1])
          g.lineTo(b[0], b[1])
        }
      }
    }
    g.stroke()
    g.restore()
    // core ring (ground)
    const L = levelAt()
    this.circle(0, 0, 4.3, 0.05, 64)
    g.strokeStyle = 'rgba(34,211,238,.25)'
    g.lineWidth = S * 0.7
    g.stroke()
    g.strokeStyle = '#22d3ee'
    g.lineWidth = Math.max(1.5, S * 0.12)
    g.stroke()
    if (L !== 'safe') {
      this.circle(0, 0, 5.1, 0.05, 64)
      g.strokeStyle = LC[L]
      g.globalAlpha = 0.45 + 0.45 * Math.abs(Math.sin(this.T * 2.5))
      g.lineWidth = Math.max(2, S * 0.2)
      g.stroke()
      g.globalAlpha = 1
    }
  }

  private routeHot() {
    const o = so(),
      L = levelAt(),
      day = S.day
    const hot: Record<string, boolean> = {}
    for (const r of ROUTES) hot[r.k] = L !== 'safe' && L !== 'watch' && S.items.some((x) => x.z === r.k && ((x.t === 'out' && eff(x, o).d >= day && eff(x, o).d <= day + 10) || (x.t === 'in' && !!o && eff(x, o).d !== eff(x, null).d)))
    return hot
  }
  private strokeRoute(pts: [number, number][]) {
    const g = this.g
    g.beginPath()
    pts.forEach((p, i) => {
      const q = this.P(p[0], p[1], 0.06)
      if (i) g.lineTo(q[0], q[1])
      else g.moveTo(q[0], q[1])
    })
    g.stroke()
  }
  private drawRoutes() {
    const g = this.g,
      S2 = this.Sc,
      sel = S.sel,
      hot = this.routeHot()
    g.save()
    g.lineCap = 'round'
    g.lineJoin = 'round'
    for (const r of ROUTES) {
      const col = ZONES[r.k].c,
        on = !sel || sel === 'core' || sel === r.k,
        a = on ? 1 : 0.28
      g.globalAlpha = a
      g.strokeStyle = rgba(col, 0.13)
      g.lineWidth = Math.max(5, S2 * 1.1)
      this.strokeRoute(r.pts)
      g.strokeStyle = rgba(col, 0.45)
      g.lineWidth = Math.max(2.5, S2 * 0.32)
      this.strokeRoute(r.pts)
      g.strokeStyle = shade(col, 1.25)
      g.lineWidth = Math.max(1.2, S2 * 0.09)
      this.strokeRoute(r.pts)
      // flow
      g.setLineDash([S2 * 0.35, S2 * 0.9])
      g.lineDashOffset = -this.T * S2 * 2.2 * ENT[r.k].dir
      g.strokeStyle = 'rgba(255,255,255,.85)'
      g.lineWidth = Math.max(1.5, S2 * 0.14)
      this.strokeRoute(r.pts)
      g.setLineDash([])
      if (hot[r.k]) {
        g.globalAlpha = 0.55 + 0.3 * Math.sin(this.T * 5)
        g.strokeStyle = '#ff4d5a'
        g.lineWidth = Math.max(3, S2 * 0.4)
        this.strokeRoute(r.pts)
      }
    }
    g.restore()
  }
  private drawLights() {
    const g = this.g,
      s = Math.max(10, this.Sc * 1.5)
    for (const l of this.city.lights) {
      const p = this.P(l[0], l[1], 0.6)
      if (p[0] < -s || p[0] > this.W + s || p[1] < -s || p[1] > this.H + s) continue
      g.drawImage(this.spr.warm, p[0] - s / 2, p[1] - s / 2, s, s)
    }
  }

  private drawObjects() {
    if (Math.abs(this.orderYaw - this.cam.yaw) > 0.002) {
      const items: { o: Box | { tree: number }; dep: number }[] = []
      this.city.boxes.forEach((b) => items.push({ o: b, dep: this.P(b.x + b.w / 2, b.y + b.d / 2)[2] + (b.bias ?? (b.kind === 'pier' ? -3 : 0)) }))
      this.city.trees.forEach((t, i) => items.push({ o: { tree: i }, dep: this.P(t.x, t.y)[2] }))
      items.sort((a, b) => a.dep - b.dep)
      this.order = items.map((i) => i.o)
      this.orderYaw = this.cam.yaw
    }
    const W = this.W,
      Hh = this.H,
      m = this.Sc * 12
    for (const o of this.order) {
      if ('tree' in o) {
        const t = this.city.trees[o.tree]
        const p = this.P(t.x, t.y, t.r + 0.35)
        if (p[0] < -m || p[0] > W + m || p[1] < -m || p[1] > Hh + m) continue
        this.drawTree(p, t.r)
      } else {
        const p = this.P(o.x, o.y)
        if (p[0] < -m || p[0] > W + m || p[1] < -m || p[1] > Hh + m * 1.5) continue
        this.drawBox(o)
      }
    }
  }
  private drawTree(p: [number, number, number], r: number) {
    const g = this.g,
      R = r * this.Sc
    g.fillStyle = '#0c3326'
    g.beginPath()
    g.arc(p[0], p[1], R, 0, TAU)
    g.fill()
    g.fillStyle = '#145a3f'
    g.beginPath()
    g.arc(p[0] - R * 0.25, p[1] - R * 0.3, R * 0.62, 0, TAU)
    g.fill()
  }

  private drawBox(b: Box) {
    const g = this.g,
      z0 = b.z0 || 0,
      z1 = z0 + b.h
    const c: [number, number][] = [
      [b.x, b.y],
      [b.x + b.w, b.y],
      [b.x + b.w, b.y + b.d],
      [b.x, b.y + b.d],
    ]
    const selE = S.sel && b.ent === S.sel
    const dimmed = S.sel && S.sel !== 'core' && b.ent && b.ent !== S.sel
    for (let i = 0; i < 4; i++) {
      const n = FACES[i]
      if (n[0] * this.sy + n[1] * this.cy <= 0) continue
      const A = c[i],
        B = c[(i + 1) % 4]
      const lit = 0.62 + 0.42 * Math.max(0, -(n[0] * LIGHT[0] + n[1] * LIGHT[1]))
      const a0 = this.P(A[0], A[1], z0),
        b0 = this.P(B[0], B[1], z0),
        b1 = this.P(B[0], B[1], z1),
        a1 = this.P(A[0], A[1], z1)
      g.beginPath()
      g.moveTo(a0[0], a0[1])
      g.lineTo(b0[0], b0[1])
      g.lineTo(b1[0], b1[1])
      g.lineTo(a1[0], a1[1])
      g.closePath()
      g.fillStyle = shade(b.col, lit * (dimmed ? 0.8 : 1))
      g.fill()
      this.drawWindows(b, A, B, i, z0)
    }
    // roof
    g.beginPath()
    c.forEach((p, i) => {
      const q = this.P(p[0], p[1], z1)
      if (i) g.lineTo(q[0], q[1])
      else g.moveTo(q[0], q[1])
    })
    g.closePath()
    g.fillStyle = shade(b.col, b.kind === 'truck' || b.kind === 'container' ? 1.2 : 1.12)
    g.fill()
    if (b.main && b.accent) {
      g.strokeStyle = b.accent
      g.lineWidth = selE ? 2.2 : 1.4
      g.stroke()
    } else if (b.h > 1.5) {
      g.strokeStyle = 'rgba(140,175,255,.16)'
      g.lineWidth = 1
      g.stroke()
    }
    if (b.kind === 'warehouse' && this.Sc > 9) {
      // roof ribs
      g.strokeStyle = 'rgba(160,190,240,.14)'
      g.beginPath()
      const n = Math.floor(b.w / 0.9)
      for (let i = 1; i < n; i++) {
        const a = this.P(b.x + (i * b.w) / n, b.y, z1),
          e = this.P(b.x + (i * b.w) / n, b.y + b.d, z1)
        g.moveTo(a[0], a[1])
        g.lineTo(e[0], e[1])
      }
      g.stroke()
    }
    if (b.dome) {
      const cx = b.x + b.w / 2,
        cy = b.y + b.d / 2,
        r = Math.min(b.w, b.d) * 0.36
      ;[
        [1, 0, 1.0],
        [0.82, 0.55, 1.12],
        [0.55, 0.95, 1.25],
        [0.22, 1.15, 1.4],
      ].forEach(([f, dz, l]) => {
        this.circle(cx, cy, r * f, z1 + dz * r, 24)
        g.fillStyle = shade('#b9b2a2', l)
        g.fill()
      })
    }
    if (b.kind === 'tower' && b.main) {
      // beacon on top of Cash Core
      const p = this.P(b.x + b.w / 2, b.y + b.d / 2, z1 + 0.2),
        s = this.Sc * (2.4 + Math.sin(this.T * 3) * 0.4)
      g.drawImage(this.spr.cyan, p[0] - s / 2, p[1] - s / 2, s, s)
    }
  }

  private drawWindows(b: Box, A: [number, number], B: [number, number], fi: number, z0: number) {
    const S2 = this.Sc
    if (S2 < 7 || b.win <= 0) return
    const g = this.g,
      L = Math.hypot(B[0] - A[0], B[1] - A[1]),
      ux = (B[0] - A[0]) / L,
      uy = (B[1] - A[1]) / L
    const q = (s: number, z: number) => this.P(A[0] + ux * s, A[1] + uy * s, z0 + z)
    const quad = (p: Path2D, s0: number, s1: number, h0: number, h1: number) => {
      const a = q(s0, h0),
        b2 = q(s1, h0),
        c = q(s1, h1),
        d = q(s0, h1)
      p.moveTo(a[0], a[1])
      p.lineTo(b2[0], b2[1])
      p.lineTo(c[0], c[1])
      p.lineTo(d[0], d[1])
      p.closePath()
    }
    const warm = new Path2D(),
      cool = new Path2D(),
      dark = new Path2D()
    const k = b.kind
    if (k === 'warehouse' || k === 'depot') {
      const n = Math.max(1, Math.floor(L / 1.3))
      for (let i = 0; i < n; i++) {
        const s0 = (i + 0.2) * (L / n),
          s1 = s0 + (L / n) * 0.6
        quad(hash3(b.seed, i, fi) < b.win ? warm : dark, s0, s1, 0.05, Math.min(1.3, b.h * 0.55))
      }
      quad(cool, 0.1, L - 0.1, b.h - 0.35, b.h - 0.22)
    } else if (k === 'data') {
      quad(cool, 0.2, L - 0.2, b.h * 0.55, b.h * 0.62)
      quad(cool, 0.2, L - 0.2, b.h * 0.3, b.h * 0.36)
      const n = Math.floor(L / 0.5)
      for (let i = 0; i < n; i++) if (hash3(b.seed, i, fi + Math.floor(this.T * 2)) < 0.25) quad(warm, i * 0.5 + 0.15, i * 0.5 + 0.3, b.h * 0.42, b.h * 0.48)
    } else if (k === 'civic' || k === 'bank') {
      const n = Math.floor(L / 0.7)
      for (let i = 0; i < n; i++) {
        const s0 = i * (L / n) + 0.18,
          s1 = s0 + (L / n) * 0.45
        quad(hash3(b.seed, i, fi) < b.win ? warm : dark, s0, s1, 0.5, b.h - 0.7)
      }
    } else if (k === 'ship') {
      const n = Math.floor(L / 0.45)
      for (let i = 1; i < n - 1; i++) if (hash3(b.seed, i, fi) < b.win) quad(warm, i * 0.45, i * 0.45 + 0.22, b.h * 0.55, b.h * 0.8)
    } else if (k === 'tower' || k === 'office' || k === 'house' || k === 'kiosk') {
      const cw = S2 > 16 ? 0.6 : 1.0,
        ch = S2 > 16 ? 0.6 : 0.95
      const cols = Math.max(1, Math.floor((L - 0.2) / cw)),
        rows = Math.max(1, Math.floor((b.h - 0.35) / ch))
      const pad = (L - cols * cw) / 2
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          const r = hash3(b.seed, i + fi * 97, j)
          const s0 = pad + i * cw + cw * 0.2,
            s1 = s0 + cw * 0.58,
            h0 = 0.3 + j * ch + ch * 0.22,
            h1 = h0 + ch * 0.5
          if (r < b.win) quad(hash3(b.seed, j, i + 7) < b.warm ? warm : cool, s0, s1, h0, h1)
          else if (S2 > 14) quad(dark, s0, s1, h0, h1)
        }
    } else return
    const g2 = g
    g2.fillStyle = 'rgba(6,14,34,.55)'
    g2.fill(dark)
    g2.fillStyle = b.kind === 'data' ? 'rgba(90,170,255,.95)' : '#ffcf7e'
    g2.fill(warm)
    g2.fillStyle = b.kind === 'data' ? '#5fd6ff' : '#9fdcff'
    g2.fill(cool)
  }

  private drawCars(dt: number) {
    const g = this.g,
      s = Math.max(6, this.Sc * 0.7)
    for (const c of this.cars) {
      c.p += c.v * dt
      if (c.p > 42) c.p = -42
      if (c.p < -42) c.p = 42
      const x = c.axis ? c.r + c.lane : c.p,
        y = c.axis ? c.p : c.r + c.lane
      if (isWater(x, y) || Math.abs(x) > 41 || Math.abs(y) > 41) continue
      const dir = Math.sign(c.v)
      const fx = c.axis ? x : x + dir * 0.3,
        fy = c.axis ? y + dir * 0.3 : y
      const bx = c.axis ? x : x - dir * 0.3,
        by = c.axis ? y - dir * 0.3 : y
      const f = this.P(fx, fy, 0.2),
        b = this.P(bx, by, 0.2)
      if (f[0] < -10 || f[0] > this.W + 10 || f[1] < -10 || f[1] > this.H + 10) continue
      g.drawImage(this.spr.white, f[0] - s / 2, f[1] - s / 2, s, s)
      g.drawImage(this.spr.red, b[0] - s / 2.6, b[1] - s / 2.6, s / 1.3, s / 1.3)
    }
  }

  private wire(b: Box, col: string, lw: number) {
    const g = this.g,
      z0 = b.z0 || 0,
      z1 = z0 + b.h + (b.dome ? Math.min(b.w, b.d) * 0.5 : 0)
    const pad = 0.25
    const c: [number, number][] = [
      [b.x - pad, b.y - pad],
      [b.x + b.w + pad, b.y - pad],
      [b.x + b.w + pad, b.y + b.d + pad],
      [b.x - pad, b.y + b.d + pad],
    ]
    g.strokeStyle = col
    g.lineWidth = lw
    g.beginPath()
    for (let i = 0; i < 4; i++) {
      const a = c[i],
        n = c[(i + 1) % 4]
      for (const z of [z0, z1 + pad]) {
        const p = this.P(a[0], a[1], z),
          q = this.P(n[0], n[1], z)
        g.moveTo(p[0], p[1])
        g.lineTo(q[0], q[1])
      }
      const p = this.P(a[0], a[1], z0),
        q = this.P(a[0], a[1], z1 + pad)
      g.moveTo(p[0], p[1])
      g.lineTo(q[0], q[1])
    }
    g.stroke()
  }
  private drawSelection() {
    const g = this.g,
      sel = S.sel
    if (this.hover && this.hover !== sel) {
      const b = this.city.boxes.find((x) => x.ent === this.hover && x.main)
      if (b) this.wire(b, 'rgba(200,225,255,.45)', 1)
    }
    if (!sel) return
    const e = ENT[sel]
    this.circle(e.x, e.y, e.r, 0.08, 64)
    g.save()
    g.strokeStyle = '#22d3ee'
    g.lineWidth = 2.5
    g.setLineDash([8, 6])
    g.lineDashOffset = -this.T * 20
    g.stroke()
    g.restore()
    const b = this.city.boxes.find((x) => x.ent === sel && x.main)
    if (b) {
      g.save()
      g.globalAlpha = 0.9
      this.wire(b, '#3d86ff', 1.6)
      g.restore()
      // translucent selection volume like WareTrack
      g.save()
      g.globalAlpha = 0.08
      this.rect(b.x - 0.25, b.y - 0.25, b.w + 0.5, b.d + 0.5, 0.02)
      g.fillStyle = '#3d86ff'
      g.fill()
      g.restore()
    }
  }

  private pill(x: number, y: number, txt: string, col: string, a = 1, dash = false) {
    const g = this.g,
      sc = Math.max(0.85, Math.min(1.25, this.Sc / 22)),
      w = Math.max(40, txt.length * 6.6 + 12) * sc,
      h = 18 * sc
    g.save()
    g.globalAlpha = a
    g.fillStyle = dash ? 'rgba(10,24,54,.9)' : col
    g.strokeStyle = col
    g.lineWidth = 1.5
    if (dash) g.setLineDash([3, 2])
    g.beginPath()
    g.roundRect(x - w / 2, y - h / 2, w, h, 8 * sc)
    g.fill()
    if (dash) g.stroke()
    else {
      g.globalAlpha = a * 0.35
      g.strokeStyle = '#fff'
      g.stroke()
      g.globalAlpha = a
    }
    g.fillStyle = dash ? col : '#04101f'
    g.font = `800 ${10.5 * sc}px Inter,Arial,sans-serif`
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(txt, x, y + 0.5)
    g.restore()
  }
  private drawEvents() {
    const o = so(),
      day = S.day,
      tt = (d: number) => 1 - (d - day) / H
    const routeZ = new Set(ROUTES.map((r) => r.k as string))
    const lift = 0.5
    S.items.forEach((x) => {
      if (!routeZ.has(x.z)) return
      if (S.sel && S.sel !== 'core' && S.sel !== x.z) return
      const e = eff(x, null),
        txt = (x.t === 'in' ? '+' : '−') + kk(e.a),
        c2 = x.z === 'fin' ? '#4a8bff' : x.t === 'in' ? '#22e0a0' : '#ff8a45'
      if (e.d >= day - 0.02 && e.d <= day + H && e.c !== 'off') {
        const p = pathAt(x.z, tt(e.d)),
          q = this.P(p[0], p[1], lift)
        this.pill(q[0], q[1], txt, c2, e.c === 'committed' ? 1 : 0.55)
      }
      const f = o ? eff(x, o) : e
      if (o && (f.d !== e.d || f.c !== e.c || f.a !== e.a) && f.d >= day - 0.02 && f.d <= day + H && f.c !== 'off') {
        const p = pathAt(x.z, tt(f.d)),
          q = this.P(p[0], p[1], lift)
        this.pill(q[0] + 6, q[1] - 18, (x.t === 'in' ? '+' : '−') + kk(f.a), '#7fb2ff', 1, true)
      }
    })
    S.FK.forEach((f) => {
      const p = pathAt(f.k, f.p < 0.5 ? 1 - f.p * 2 : f.p * 2 - 1),
        q = this.P(p[0], p[1], lift + 0.3)
      const s = this.Sc * 2.4
      this.g.drawImage(this.spr.warm, q[0] - s / 2, q[1] - s / 2, s, s)
      this.pill(q[0], q[1], '⛟ ' + f.a.n.split(' ')[0], '#ffc400')
    })
    // status beams for entities under pressure
    const now = performance.now()
    for (let i = floatFx.length - 1; i >= 0; i--) {
      const f = floatFx[i],
        age = (now - f.born) / 1800
      if (age > 1) {
        floatFx.splice(i, 1)
        continue
      }
      const a = this.anchor(f.k as EntityKey)
      const g = this.g
      g.save()
      g.globalAlpha = 1 - age
      g.fillStyle = f.c
      g.font = '800 15px Inter,Arial,sans-serif'
      g.textAlign = 'center'
      g.shadowColor = '#000'
      g.shadowBlur = 8
      g.fillText(f.t, a[0], a[1] - 60 - age * 46)
      g.restore()
    }
  }
}

export function inPoly(x: number, y: number, p: [number, number][]) {
  let c = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c
  return c
}
export { CERT_C }
