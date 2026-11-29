// Procedural isometric financial city (replaces the fixed 1010×529 JPEG plate so the
// world scales to any viewport and supports rotation, tilt, zoom and focus).
import type { EntityKey } from '../model/engine'

export type BoxKind = 'tower' | 'office' | 'warehouse' | 'civic' | 'bank' | 'house' | 'data' | 'depot' | 'ship' | 'truck' | 'container' | 'pier' | 'kiosk' | 'forklift'
export interface Box {
  x: number
  y: number
  w: number
  d: number
  h: number
  z0?: number
  col: string
  kind: BoxKind
  win: number
  warm: number
  seed: number
  ent?: EntityKey
  main?: boolean
  accent?: string
  dome?: boolean
  bias?: number
}
export interface Tree {
  x: number
  y: number
  r: number
}
export interface Ground {
  x: number
  y: number
  w: number
  d: number
  col: string
  edge?: string
  kind: 'block' | 'park' | 'plaza' | 'lot'
}

export const ROADS = [-42, -30, -18, -6, 6, 18, 30, 42]
export const CELLS = [-36, -24, -12, 0, 12, 24, 36]
export const EXT = 43

export const isWater = (x: number, y: number) => (x > 19 && y > 7) || (x > 7 && y > 19) || (x > 31 && y > -5) || (y > 31 && x > -5)

export interface EntDef {
  x: number
  y: number
  top: number
  r: number
  route: [number, number][]
  dir: 1 | -1 // 1 = flows into core
}
export const ENT: Record<EntityKey, EntDef> = {
  core: { x: 0, y: 0, top: 10, r: 4.6, route: [], dir: 1 },
  cust: { x: -12, y: 0, top: 7, r: 4.6, route: [[-12, 0], [-8.5, 0], [-6, 0], [-4.4, 0]], dir: 1 },
  supp: { x: 0, y: -12, top: 4.5, r: 4.8, route: [[0, -12], [0, -8.5], [0, -6], [0, -4.4]], dir: -1 },
  pay: { x: 0, y: 12, top: 7.5, r: 4.4, route: [[0, 12], [0, 8.5], [0, 6], [0, 4.4]], dir: -1 },
  tax: { x: 12, y: 12, top: 5.5, r: 4.6, route: [[12, 12], [12, 8], [12, 6], [6, 6], [3.1, 3.1]], dir: -1 },
  fin: { x: 12, y: 0, top: 8, r: 4.4, route: [[12, 0], [8.5, 0], [6, 0], [4.4, 0]], dir: 1 },
  depot: { x: 12, y: -12, top: 4, r: 4.6, route: [[12, -12], [12, -8], [12, -6], [6, -6], [3.1, -3.1]], dir: 1 },
  vault: { x: -12, y: 12, top: 4.2, r: 4.6, route: [[-12, 12], [-8, 12], [-6, 12], [-6, 6], [-3.1, 3.1]], dir: 1 },
}

// deterministic RNG
const rng = (s: number) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646

const FACADE = ['#14244a', '#172a55', '#111f42', '#1a2d57', '#13264d']
export interface City {
  boxes: Box[]
  trees: Tree[]
  ground: Ground[]
  water: [number, number, number, number][]
  lights: [number, number][]
}

export function buildCity(): City {
  const R = rng(1337)
  const boxes: Box[] = []
  const trees: Tree[] = []
  const ground: Ground[] = []
  const lights: [number, number][] = []
  let seed = 1
  const B = (b: Omit<Box, 'seed' | 'win' | 'warm' | 'col'> & Partial<Pick<Box, 'win' | 'warm' | 'col'>>) => {
    boxes.push({ win: 0.55, warm: 0.6, col: FACADE[Math.floor(R() * FACADE.length)], ...b, seed: seed++ })
  }
  const tree = (x: number, y: number, r = 0.55 + R() * 0.35) => trees.push({ x, y, r })
  const rowTrees = (x0: number, y0: number, x1: number, y1: number, n: number) => {
    for (let i = 0; i <= n; i++) tree(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, 0.45 + R() * 0.2)
  }

  // water cells
  const water: [number, number, number, number][] = []
  for (const cx of CELLS) for (const cy of CELLS) if (isWater(cx, cy)) water.push([cx - 6, cy - 6, 12, 12])

  for (const cx of CELLS)
    for (const cy of CELLS) {
      if (isWater(cx, cy)) continue
      const outer = Math.abs(cx) === 36 || Math.abs(cy) === 36
      const k = cx + ',' + cy
      const x0 = cx - 5,
        y0 = cy - 5
      const g = (kind: Ground['kind'], col: string, edge = '#15305e') => ground.push({ x: x0, y: y0, w: 10, d: 10, col, edge, kind })
      // street lights at block corners
      if (!outer) lights.push([x0 - 0.4, y0 - 0.4], [x0 + 10.4, y0 - 0.4], [x0 - 0.4, y0 + 10.4], [x0 + 10.4, y0 + 10.4])
      switch (k) {
        case '0,0': {
          g('plaza', '#0b1c42', '#1f4c9a')
          B({ x: -1.6, y: -1.6, w: 3.2, d: 3.2, h: 8.8, z0: 0.4, bias: 0.5, kind: 'tower', col: '#1a3f8f', win: 0.85, warm: 0.1, ent: 'core', main: true, accent: '#22d3ee' })
          B({ x: -2.4, y: -2.4, w: 4.8, d: 4.8, h: 0.4, kind: 'pier', col: '#16336f', win: 0, warm: 0, ent: 'core', bias: -2 })
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2
            tree(Math.cos(a) * 3.65, Math.sin(a) * 3.65, 0.34)
          }
          break
        }
        case '-12,0': {
          // Customers — warm commercial district
          g('block', '#0c1a38')
          B({ x: -15, y: -2.6, w: 5.6, d: 4.6, h: 6.2, kind: 'office', col: '#3a2f2a', win: 0.8, warm: 0.95, ent: 'cust', main: true, accent: '#22e0a0' })
          B({ x: -16.4, y: 2.6, w: 3.4, d: 2.4, h: 2.4, kind: 'office', col: '#2f2a2c', win: 0.75, warm: 0.9, ent: 'cust' })
          B({ x: -12.2, y: 2.6, w: 3.4, d: 2.4, h: 3, kind: 'office', col: '#2a2b33', win: 0.75, warm: 0.9, ent: 'cust' })
          B({ x: -9.6, y: -4.2, w: 2.2, d: 2.4, h: 4, kind: 'tower', ent: 'cust', warm: 0.8 })
          rowTrees(-16.5, 4.5, -8, 4.5, 6)
          break
        }
        case '0,-12': {
          // Suppliers — warehouses with trucks
          g('lot', '#0b1730', '#1d3566')
          B({ x: -4.6, y: -16.6, w: 9.2, d: 3.6, h: 2.6, kind: 'warehouse', col: '#1c2c4c', win: 0.6, warm: 0.7, ent: 'supp', main: true, accent: '#ff5a5f' })
          B({ x: -4.6, y: -12.2, w: 5.4, d: 2.8, h: 2.2, kind: 'warehouse', col: '#22304a', win: 0.6, warm: 0.7, ent: 'supp' })
          for (let i = 0; i < 4; i++) B({ x: 1.6 + (i % 2) * 1.5, y: -12 + Math.floor(i / 2) * 3.2, w: 0.9, d: 2.4, h: 1.1, kind: 'truck', col: i % 2 ? '#c8324a' : '#d8dde8', win: 0, warm: 0, ent: 'supp' })
          break
        }
        case '12,-12': {
          // Action Depot — forklifts & dispatch garage
          g('lot', '#0b1730', '#3a3416')
          B({ x: 8, y: -16, w: 6, d: 4, h: 2.6, kind: 'depot', col: '#2a2f45', win: 0.7, warm: 0.95, ent: 'depot', main: true, accent: '#ffc400' })
          for (let i = 0; i < 4; i++) B({ x: 8.4 + i * 1.6, y: -10.8, w: 0.8, d: 1.1, h: 1.2, kind: 'forklift', col: '#f2b51d', win: 0, warm: 0, ent: 'depot' })
          for (let i = 0; i < 3; i++) B({ x: 14.6, y: -16 + i * 1.9, w: 2, d: 1.4, h: 1.0, kind: 'container', col: '#c4752a', win: 0, warm: 0, ent: 'depot' })
          break
        }
        case '0,12': {
          // Payroll — offices
          g('block', '#0c1a38')
          B({ x: -2.2, y: 9.6, w: 4.4, d: 4.4, h: 7, kind: 'office', col: '#2f3b56', win: 0.85, warm: 0.7, ent: 'pay', main: true, accent: '#22d3ee' })
          B({ x: -4.6, y: 14.6, w: 3, d: 2.2, h: 2.6, kind: 'office', col: '#2a3550', win: 0.7, warm: 0.8, ent: 'pay' })
          B({ x: 2.2, y: 14.4, w: 2.4, d: 2.4, h: 3.6, kind: 'office', ent: 'pay', warm: 0.85 })
          rowTrees(-4.5, 8, 4.5, 8, 6)
          break
        }
        case '12,12': {
          // Taxes — civic building with columns
          g('plaza', '#0d1b3c', '#2a467a')
          B({ x: 8.6, y: 9.4, w: 6.8, d: 4.6, h: 3.6, kind: 'civic', col: '#cfc6b4', win: 0.8, warm: 0.9, ent: 'tax', main: true, accent: '#f5b02e' })
          B({ x: 9.4, y: 14.4, w: 5.2, d: 1.2, h: 0.4, kind: 'kiosk', col: '#a59d8e', win: 0, warm: 0, ent: 'tax' })
          rowTrees(8, 16.2, 16, 16.2, 5)
          break
        }
        case '12,0': {
          // Financing — bank with dome
          g('plaza', '#0c1a3c', '#2a467a')
          B({ x: 10, y: -2.2, w: 4.4, d: 4.4, h: 5, kind: 'bank', col: '#d9d4c8', win: 0.85, warm: 0.85, ent: 'fin', main: true, accent: '#8b5cf6', dome: true })
          B({ x: 8, y: 3.2, w: 2.6, d: 1.8, h: 1.8, kind: 'office', col: '#2a3550', win: 0.6, warm: 0.9, ent: 'fin' })
          rowTrees(15.5, -4, 15.5, 4, 5)
          break
        }
        case '-12,-12': {
          g('lot', '#0b1730', '#1d3566')
          for (let i = 0; i < 9; i++) B({ x: -16.0 + (i % 3) * 2.6, y: -16 + Math.floor(i / 3) * 1.6, w: 2.2, d: 1.1, h: 1.1 + (i % 2) * 1.0, kind: 'container', col: ['#a2412f', '#1f5fae', '#2b8a6a', '#b07a26'][i % 4], win: 0, warm: 0 })
          B({ x: -16, y: -10.6, w: 7, d: 3.6, h: 2.4, kind: 'warehouse', col: '#1f2c48', win: 0.5, warm: 0.6 })
          break
        }
        case '-12,12': {
          // Evidence Vault — data center
          g('block', '#0b1838', '#1f4c9a')
          B({ x: -15.6, y: 8.6, w: 6.4, d: 5.2, h: 2.8, kind: 'data', col: '#16285a', win: 0.9, warm: 0, ent: 'vault', main: true, accent: '#7fb2ff' })
          B({ x: -15.6, y: 14.6, w: 2.4, d: 1.6, h: 1.4, kind: 'kiosk', col: '#1a2f63', win: 0.6, warm: 0, ent: 'vault' })
          rowTrees(-8.5, 8, -8.5, 16, 5)
          break
        }
        case '-24,-24':
        case '0,24':
        case '-24,24':
        case '24,-24': {
          g('park', '#0a2420', '#123a30')
          for (let i = 0; i < 22; i++) tree(x0 + 0.8 + R() * 8.4, y0 + 0.8 + R() * 8.4)
          if (k === '0,24') B({ x: -2, y: 22, w: 3, d: 2, h: 1.2, kind: 'kiosk', col: '#203a5a', win: 0.7, warm: 0.9 })
          break
        }
        default: {
          g('block', outer ? '#091530' : '#0b1936', outer ? '#11264c' : '#15305e')
          const dense = outer ? 0.45 : 1
          const lots: [number, number, number, number][] =
            R() > 0.5
              ? [[0.6, 0.6, 4, 4], [5.4, 0.6, 4, 4], [0.6, 5.4, 4, 4], [5.4, 5.4, 4, 4]]
              : [[0.6, 0.6, 8.8, 3.6], [0.6, 5, 4, 4.4], [5.4, 5, 4, 4.4]]
          lots.forEach(([lx, ly, lw, ld]) => {
            if (R() > 0.82 * dense + 0.1) {
              tree(x0 + lx + lw / 2, y0 + ly + ld / 2, 0.8)
              return
            }
            const tall = !outer && (Math.abs(cx) + Math.abs(cy) <= 36 ? R() : R() * 0.5)
            const hh = outer ? 0.8 + R() * 1.6 : 1.4 + (tall as number) * 7.5
            const inset = 0.3 + R() * 0.4
            B({ x: x0 + lx + inset, y: y0 + ly + inset, w: lw - inset * 2, d: ld - inset * 2, h: hh, kind: hh > 5 ? 'tower' : outer ? 'house' : 'office', win: outer ? 0.35 : 0.45 + R() * 0.35, warm: R() > 0.35 ? 0.85 : 0.15 })
          })
        }
      }
    }

  // Harbour: piers and ships along the quay
  B({ x: 19.6, y: 9.2, w: 1.2, d: 9, h: 0.35, kind: 'pier', col: '#26324a', win: 0, warm: 0 })
  B({ x: 9.2, y: 19.6, w: 9, d: 1.2, h: 0.35, kind: 'pier', col: '#26324a', win: 0, warm: 0 })
  B({ x: 22.4, y: 11.5, w: 1.6, d: 5.2, h: 0.9, kind: 'ship', col: '#2b3d63', win: 0.5, warm: 0.9 })
  B({ x: 12, y: 22.6, w: 5.6, d: 1.6, h: 1.0, kind: 'ship', col: '#34466c', win: 0.5, warm: 0.9 })
  B({ x: 28, y: 24, w: 2, d: 7, h: 1.3, kind: 'ship', col: '#283a60', win: 0.4, warm: 0.9 })
  B({ x: 31.6, y: 4, w: 4, d: 1.8, h: 1.1, kind: 'ship', col: '#2f4266', win: 0.4, warm: 0.9 })
  // avenue trees along core boulevards
  rowTrees(-5.6, -16, -5.6, -8, 4)
  rowTrees(5.6, 8, 5.6, 16, 4)
  return { boxes, trees, ground, water, lights }
}

// Route geometry
export interface Route {
  k: EntityKey
  pts: [number, number][]
  seg: [[number, number], [number, number], number, number][]
  L: number
}
export const ROUTES: Route[] = (Object.keys(ENT) as EntityKey[])
  .filter((k) => ENT[k].route.length)
  .map((k) => {
    const pts = ENT[k].route
    const seg: Route['seg'] = []
    let L = 0
    for (let i = 1; i < pts.length; i++) {
      const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
      seg.push([pts[i - 1], pts[i], L, l])
      L += l
    }
    return { k, pts, seg, L }
  })
/** t=0 at the entity, t=1 at the Cash Core (matches prototype pathAt) */
export function pathAt(k: string, t: number): [number, number] {
  const p = ROUTES.find((r) => r.k === k)
  if (!p) return [0, 0]
  const s = Math.max(0, Math.min(1, t)) * p.L
  for (const q of p.seg)
    if (s <= q[2] + q[3] + 1e-6) {
      const u = (s - q[2]) / q[3]
      return [q[0][0] + (q[1][0] - q[0][0]) * u, q[0][1] + (q[1][1] - q[0][1]) * u]
    }
  const q = p.seg[p.seg.length - 1]
  return [q[1][0], q[1][1]]
}
