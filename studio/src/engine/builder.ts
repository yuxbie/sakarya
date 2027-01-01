// Parametrik model kurucu: pahlı kutu, boru, torna, halat, zincir, civata, kaynak; çarpışma ve pivotlar.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { material, type Look, type MatKind } from './tex'
import { bakeShading } from './shading'

export type V3 = [number, number, number]
export type M = [MatKind, string] // [malzeme türü, renk]
export type Anim = { axis: 'x' | 'y' | 'z'; amp?: number; speed: number; phase?: number }

const V = (a: V3) => new THREE.Vector3(...a)
const UP = new THREE.Vector3(0, 1, 0)

export function rng(seed: number) {
  let s = seed >>> 0 || 1
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296)
}

export const mats = {
  paint: (c: string): M => ['paint', c],
  plastic: (c: string): M => ['plastic', c],
  rubber: (c: string): M => ['rubber', c],
  flat: (c: string): M => ['flat', c],
  fabric: (c: string): M => ['fabric', c],
  galv: ['galv', '#b9bec0'] as M,
  steel: ['steel', '#c6c9ca'] as M,
  wood: ['wood', '#fff1dc'] as M,
  darkwood: ['wood', '#c49a74'] as M,
  planks: ['planks', '#fff6e8'] as M,
  concrete: ['concrete', '#d6d2c8'] as M,
  granite: ['granite', '#d9d7d2'] as M,
  sand: ['sand', '#f3dcae'] as M,
  ground: ['ground', '#d0d4b8'] as M,
  asphalt: ['asphalt', '#b0b0b4'] as M,
  paving: ['paving', '#ddd8cc'] as M,
  rooftile: ['rooftile', '#e9b7a0'] as M,
  plaster: ['plaster', '#efe6d4'] as M,
  rust: ['rust', '#c8b6aa'] as M,
  bark: ['bark', '#c9b9a6'] as M,
  rope: ['rope', '#b89a68'] as M,
  blackRubber: ['rubber', '#262728'] as M,
  black: ['paint', '#1f2326'] as M,
  glass: ['glass', '#bfd8dc'] as M,
  water: ['water', '#4f7c78'] as M,
}

type Bolt = { p: V3; q: THREE.Quaternion; s: number }
type Link = { m: THREE.Matrix4 }

export class Builder {
  parts = new Map<string, { m: M; geos: THREE.BufferGeometry[] }>()
  bolts: Bolt[] = []
  links: Link[] = []
  colliders: { p: V3; s: V3; q: THREE.Quaternion }[] = []
  children: { b: Builder; name: string; at: V3; anim?: Anim }[] = []
  rand: () => number
  /** LOD'a göre parça sayısı katsayısı */
  seg: number
  lod: number
  constructor(lod: number, seed: number) {
    this.lod = lod
    this.seg = [1, 0.55, 0.3][lod]
    this.rand = rng(seed * 7919 + 13)
  }
  n(full: number, min = 5) { return Math.max(min, Math.round(full * this.seg)) }

  add(m: M, g: THREE.BufferGeometry, opts: { at?: V3; rot?: V3; q?: THREE.Quaternion; tint?: number } = {}) {
    if (opts.q) g.applyQuaternion(opts.q)
    else if (opts.rot) g.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...opts.rot)))
    if (opts.at) g.translate(...opts.at)
    const ng = g.index ? g : g.setIndex([...Array(g.attributes.position.count).keys()])
    ng.clearGroups()
    for (const k of Object.keys(ng.attributes)) if (!['position', 'normal', 'uv'].includes(k)) ng.deleteAttribute(k)
    // parça başına doku kaydırma ve ton farkı
    const uv = ng.attributes.uv as THREE.BufferAttribute
    const ou = this.rand() * 7, ov = this.rand() * 7
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + ou, uv.getY(i) + ov)
    const vary = m[0] === 'wood' || m[0] === 'planks' ? 0.3 : m[0] === 'granite' || m[0] === 'paving' ? 0.16 : 0.035
    const t = (opts.tint ?? 1) * (1 + (this.rand() - 0.5) * vary)
    const col = new Float32Array(uv.count * 3).fill(t)
    ng.setAttribute('color', new THREE.BufferAttribute(col, 3))
    const key = m.join('|')
    let e = this.parts.get(key)
    if (!e) this.parts.set(key, (e = { m, geos: [] }))
    e.geos.push(ng)
  }

  /** Pahlı (yuvarlatılmış kenarlı) kutu. Uzun eksen boyunca ahşap damarı U yönündedir. */
  box(m: M, size: V3, at: V3, o: { r?: number; rot?: V3; q?: THREE.Quaternion; tint?: number; cell?: number } = {}) {
    const [w, h, d] = size
    let r = Math.min(o.r ?? 0.006, w / 2.01, h / 2.01, d / 2.01)
    if (this.lod === 2 || (this.lod === 1 && r < 0.012)) r = 0
    const cell = o.cell ?? 0.22
    const axis = (len: number) => {
      const half = len / 2, inner = half - r
      const out: number[] = []
      if (r > 0) out.push(-half, -half + r * 0.45)
      const count = this.lod === 0 ? Math.min(24, Math.max(1, Math.ceil((inner * 2) / cell))) : this.lod === 1 ? Math.min(6, Math.max(1, Math.ceil(len / 0.8))) : 1
      for (let i = 0; i <= count; i++) out.push(-inner + (inner * 2 * i) / count)
      if (r > 0) out.push(half - r * 0.45, half)
      return out
    }
    const ax = [axis(w), axis(h), axis(d)]
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = []
    const half = [w / 2, h / 2, d / 2]
    const wood = m[0] === 'wood' || m[0] === 'planks'
    const p = new THREE.Vector3(), q = new THREE.Vector3(), nrm = new THREE.Vector3()
    for (let a = 0; a < 3; a++)
      for (const s of [-1, 1]) {
        let u = (a + 1) % 3, v = (a + 2) % 3
        // damar uzun kenar boyunca
        const swap = wood && size[v] > size[u]
        const U = ax[u], W = ax[v], start = pos.length / 3
        for (let j = 0; j < W.length; j++)
          for (let i = 0; i < U.length; i++) {
            const c = [0, 0, 0]
            c[a] = s * half[a]; c[u] = U[i]; c[v] = W[j]
            p.fromArray(c)
            if (r > 0) {
              q.set(Math.max(-half[0] + r, Math.min(half[0] - r, p.x)), Math.max(-half[1] + r, Math.min(half[1] - r, p.y)), Math.max(-half[2] + r, Math.min(half[2] - r, p.z)))
              nrm.subVectors(p, q).normalize()
              p.copy(q).addScaledVector(nrm, r)
            } else { nrm.set(0, 0, 0); nrm.setComponent(a, s) }
            pos.push(p.x, p.y, p.z); nor.push(nrm.x, nrm.y, nrm.z)
            if (swap) uv.push(W[j], U[i] * s); else uv.push(U[i] * s, W[j])
          }
        for (let j = 0; j < W.length - 1; j++)
          for (let i = 0; i < U.length - 1; i++) {
            const k = start + j * U.length + i, l = k + U.length
            if (s > 0) idx.push(k, k + 1, l + 1, k, l + 1, l)
            else idx.push(k, l + 1, k + 1, k, l, l + 1)
          }
      }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    this.add(m, g, { at, rot: o.rot, q: o.q, tint: o.tint })
  }

  /** Noktalardan geçen boru; köşeler bend yarıçapıyla bükülür, uçlar kapatılır. */
  tube(m: M, pts: V3[], radius: number, o: { bend?: number; closed?: boolean; caps?: boolean; sides?: number; tint?: number; radiusEnd?: number } = {}) {
    const P = pts.map(V)
    const path: THREE.Vector3[] = []
    const bend = o.bend ?? radius * 3.5
    const count = P.length
    const steps = this.n(9, 3)
    for (let i = 0; i < count; i++) {
      const cur = P[i]
      const prev = o.closed ? P[(i + count - 1) % count] : P[i - 1]
      const next = o.closed ? P[(i + 1) % count] : P[i + 1]
      if (!prev || !next || bend <= 0) { path.push(cur.clone()); continue }
      const a = prev.clone().sub(cur), b = next.clone().sub(cur)
      const cut = Math.min(bend, a.length() * 0.45, b.length() * 0.45)
      const s = cur.clone().addScaledVector(a.normalize(), cut), e = cur.clone().addScaledVector(b.normalize(), cut)
      const curve = new THREE.QuadraticBezierCurve3(s, cur, e)
      for (let k = 0; k <= steps; k++) path.push(curve.getPoint(k / steps))
    }
    if (o.closed) path.push(path[0].clone())
    // uzun düz parçaları böl (gölge pişirme çözünürlüğü)
    const dense: THREE.Vector3[] = [path[0]]
    const step = [0.16, 0.7, 4][this.lod]
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i], d = a.distanceTo(b)
      if (d < 1e-5) continue
      const k = Math.max(1, Math.ceil(d / step))
      for (let j = 1; j <= k; j++) dense.push(a.clone().lerp(b, j / k))
    }
    if (dense.length < 2) return
    const sides = o.sides ?? this.n(radius > 0.05 ? 28 : radius > 0.02 ? 18 : 12, 5)
    this.sweep(m, dense, sides, radius, o.radiusEnd ?? radius, o.closed ? false : (o.caps ?? true), o.tint)
  }

  private sweep(m: M, path: THREE.Vector3[], sides: number, r0: number, r1: number, caps: boolean, tint?: number) {
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = []
    const T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), prevT = new THREE.Vector3()
    const q = new THREE.Quaternion()
    let dist = 0
    const total = path.reduce((s, p, i) => s + (i ? p.distanceTo(path[i - 1]) : 0), 0) || 1
    const ring = (c: THREE.Vector3, r: number, d: number) => {
      for (let j = 0; j <= sides; j++) {
        const a = (j / sides) * Math.PI * 2
        const n = N.clone().multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a))
        pos.push(c.x + n.x * r, c.y + n.y * r, c.z + n.z * r)
        nor.push(n.x, n.y, n.z)
        uv.push(d, (j / sides) * Math.PI * 2 * r0)
      }
    }
    for (let i = 0; i < path.length; i++) {
      const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)]
      T.subVectors(b, a).normalize()
      if (i === 0) {
        N.crossVectors(T, Math.abs(T.y) < 0.92 ? UP : new THREE.Vector3(1, 0, 0)).normalize()
      } else {
        dist += path[i].distanceTo(path[i - 1])
        q.setFromUnitVectors(prevT, T)
        N.applyQuaternion(q)
      }
      B.crossVectors(T, N).normalize()
      prevT.copy(T)
      ring(path[i], r0 + (r1 - r0) * (dist / total), dist)
    }
    const w = sides + 1
    for (let i = 0; i < path.length - 1; i++)
      for (let j = 0; j < sides; j++) {
        const k = i * w + j
        idx.push(k, k + 1, k + w + 1, k, k + w + 1, k + w)
      }
    if (caps)
      for (const end of [0, 1]) {
        const i = end ? path.length - 1 : 0
        const dir = end ? path[i].clone().sub(path[i - 1]).normalize() : path[0].clone().sub(path[1]).normalize()
        const r = end ? r1 : r0
        const center = pos.length / 3
        const c = path[i].clone().addScaledVector(dir, r * 0.18)
        pos.push(c.x, c.y, c.z); nor.push(dir.x, dir.y, dir.z); uv.push(0, 0)
        const first = pos.length / 3
        for (let j = 0; j <= sides; j++) {
          const k = (i * w + j) * 3
          pos.push(pos[k], pos[k + 1], pos[k + 2]); nor.push(dir.x, dir.y, dir.z); uv.push(Math.cos((j / sides) * 6.283) * r, Math.sin((j / sides) * 6.283) * r)
        }
        for (let j = 0; j < sides; j++) end ? idx.push(center, first + j, first + j + 1) : idx.push(center, first + j + 1, first + j)
      }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    this.add(m, g, { tint })
  }

  rod(m: M, a: V3, b: V3, r: number, o: { r2?: number; sides?: number; tint?: number } = {}) {
    this.tube(m, [a, b], r, { bend: 0, radiusEnd: o.r2, sides: o.sides, tint: o.tint })
  }

  /** Torna profili [yarıçap, yükseklik] */
  lathe(m: M, profile: [number, number][], at: V3, o: { sides?: number; rot?: V3; flute?: [number, number] } = {}) {
    const sides = o.sides ?? this.n(56, 10)
    const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), sides)
    const p = g.attributes.position, uv = g.attributes.uv
    const maxR = Math.max(...profile.map((v) => v[0]))
    let len = 0
    const dist = profile.map((v, i) => (i ? (len += Math.hypot(v[0] - profile[i - 1][0], v[1] - profile[i - 1][1])) : 0))
    for (let i = 0; i < p.count; i++) {
      const j = i % profile.length
      uv.setXY(i, uv.getX(i) * Math.PI * 2 * maxR, dist[j])
      if (o.flute && this.lod < 2) {
        const x = p.getX(i), z = p.getZ(i), a = Math.atan2(x, z)
        const k = 1 + Math.cos(a * o.flute[0]) * o.flute[1]
        p.setXYZ(i, x * k, p.getY(i), z * k)
      }
    }
    if (o.flute) g.computeVertexNormals()
    this.add(m, g, { at, rot: o.rot })
  }

  cyl(m: M, r: number, h: number, at: V3, o: { rot?: V3; r2?: number; bevel?: number; sides?: number } = {}) {
    const b = this.lod === 2 ? 0 : Math.min(o.bevel ?? 0.005, r * 0.3, h * 0.3)
    const t = o.r2 ?? r
    this.lathe(m, [[0, -h / 2], [r - b, -h / 2], [r, -h / 2 + b], [t, h / 2 - b], [t - b, h / 2], [0, h / 2]], at, { rot: o.rot, sides: o.sides ?? this.n(r > 0.2 ? 64 : r > 0.05 ? 32 : 16, 6) })
  }

  sphere(m: M, r: number, at: V3, o: { scale?: V3; half?: boolean } = {}) {
    const g = new THREE.SphereGeometry(r, this.n(32, 8), this.n(20, 6), 0, Math.PI * 2, 0, o.half ? Math.PI / 2 : Math.PI)
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * r * 6.28, uv.getY(i) * r * 3.14)
    if (o.scale) { g.scale(...o.scale); g.computeVertexNormals() }
    this.add(m, g, { at })
  }

  ring(m: M, R: number, r: number, at: V3, o: { rot?: V3; arc?: number } = {}) {
    const arc = o.arc ?? Math.PI * 2
    const g = new THREE.TorusGeometry(R, r, this.n(10, 5), this.n(Math.min(128, Math.max(24, R * 90)), 10), arc)
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * R * arc, uv.getY(i) * r * 6.28)
    this.add(m, g, { at, rot: o.rot ?? [Math.PI / 2, 0, 0] })
  }

  /** Parametrik yüzey (kaydırak teknesi, çatı örtüsü). f(u,v) → nokta; thickness ile çift yüzlü kabuk. */
  surface(m: M, f: (u: number, v: number) => THREE.Vector3, nu: number, nv: number, thickness = 0.008) {
    const cu = this.n(nu, 4), cv = this.n(nv, 3)
    const grid: THREE.Vector3[][] = []
    for (let i = 0; i <= cu; i++) { grid.push([]); for (let j = 0; j <= cv; j++) grid[i].push(f(i / cu, j / cv)) }
    const normal = (i: number, j: number): THREE.Vector3 => {
      const du = grid[Math.min(cu, i + 1)][j].clone().sub(grid[Math.max(0, i - 1)][j])
      const dv = grid[i][Math.min(cv, j + 1)].clone().sub(grid[i][Math.max(0, j - 1)])
      const n = du.cross(dv)
      // üçgen yüzlerde tepe noktaya çöker: komşu sıranın normali
      if (n.lengthSq() < 1e-12 && j > 0) return normal(i, j - 1)
      return n.normalize()
    }
    for (const side of [1, -1]) {
      const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = []
      let lu = 0
      for (let i = 0; i <= cu; i++) {
        if (i) lu += grid[i][cv >> 1].distanceTo(grid[i - 1][cv >> 1])
        let lv = 0
        for (let j = 0; j <= cv; j++) {
          if (j) lv += grid[i][j].distanceTo(grid[i][j - 1])
          const n = normal(i, j).multiplyScalar(side)
          const p = grid[i][j].clone().addScaledVector(n, thickness / 2)
          pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(lu, lv)
        }
      }
      for (let i = 0; i < cu; i++)
        for (let j = 0; j < cv; j++) {
          const k = i * (cv + 1) + j, l = k + cv + 1
          side > 0 ? idx.push(k, l, l + 1, k, l + 1, k + 1) : idx.push(k, l + 1, l, k, k + 1, l + 1)
        }
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
      g.setIndex(idx)
      this.add(m, g)
    }
    // yuvarlatılmış dudak
    const edge = (list: THREE.Vector3[]) => this.tube(m, list.map((p) => p.toArray() as V3), thickness * 0.62, { bend: 0, sides: this.n(8, 4) })
    edge(grid.map((c) => c[0])); edge(grid.map((c) => c[cv])); edge(grid[0]); edge(grid[cu])
  }

  /** Altıgen başlı civata + pul (yalnız LOD0, instanced) */
  bolt(p: V3, dir: V3 = [0, 1, 0], s = 0.011) {
    if (this.lod) return
    this.bolts.push({ p, q: new THREE.Quaternion().setFromUnitVectors(UP, V(dir).normalize()), s })
  }
  /** Taban flanşı, 4 ankraj civatası ve kaynak dikişi */
  flange(m: M, at: V3, r: number) {
    this.box(m, [r * 3.4, 0.012, r * 3.4], [at[0], at[1] + 0.006, at[2]], { r: 0.004 })
    for (const x of [-1, 1]) for (const z of [-1, 1]) this.bolt([at[0] + x * r * 1.3, at[1] + 0.014, at[2] + z * r * 1.3], [0, 1, 0], 0.012)
    this.weld([at[0], at[1] + 0.014, at[2]], [0, 1, 0], r)
  }
  weld(at: V3, dir: V3, r: number) {
    if (this.lod) return
    const g = new THREE.TorusGeometry(r, Math.min(0.006, r * 0.14), 6, 40)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const k = 1 + (this.rand() - 0.5) * 0.0025 / r
      p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) + (this.rand() - 0.5) * 0.002)
    }
    g.computeVertexNormals()
    this.add(['steel', '#8d9092'], g, { q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), V(dir).normalize()), at })
  }

  /** Gerçek baklalı zincir (instanced). LOD2'de ince çubuk olur. */
  chain(a: V3, b: V3, link = 0.05) {
    const A = V(a), B = V(b), d = B.clone().sub(A), len = d.length()
    if (this.lod === 2) { this.rod(mats.galv, a, b, link * 0.16, { sides: 4 }); return }
    const pitch = link * 0.68, count = Math.max(1, Math.round(len / pitch))
    const q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize())
    const twist = new THREE.Quaternion().setFromAxisAngle(UP, Math.PI / 2)
    for (let i = 0; i < count; i++) {
      const p = A.clone().addScaledVector(d, (i + 0.5) / count)
      const m = new THREE.Matrix4().compose(p, i % 2 ? q.clone().multiply(twist) : q, new THREE.Vector3(1, 1, 1).multiplyScalar(link / 0.05))
      this.links.push({ m })
    }
  }

  /** Türkçe yazılı levha yüzeyi (canvas dokusu). +Z'ye bakar. */
  signs: { lines: string[]; w: number; h: number; at: V3; rot: V3; bg: string; fg: string; glow: number; draw?: (x: CanvasRenderingContext2D, w: number, h: number) => void }[] = []
  sign(lines: string[], w: number, h: number, at: V3, o: { rot?: V3; bg?: string; fg?: string; glow?: number; draw?: (x: CanvasRenderingContext2D, w: number, h: number) => void } = {}) {
    this.signs.push({ lines, w, h, at, rot: o.rot ?? [0, 0, 0], bg: o.bg ?? '#f4f1e8', fg: o.fg ?? '#1c3a5e', glow: o.glow ?? 0, draw: o.draw })
  }

  /** File / tel örgü: dört köşe (sol-alt, sağ-alt, sağ-üst, sol-üst), alfa kesmeli gerçek göz ölçüsü */
  nets: { pts: V3[]; cell: number; color: string; wire: number; diamond: boolean }[] = []
  net(pts: [V3, V3, V3, V3], o: { cell?: number; color?: string; wire?: number; diamond?: boolean } = {}) {
    this.nets.push({ pts, cell: o.cell ?? 0.1, color: o.color ?? '#e8e8e4', wire: o.wire ?? 0.005, diamond: o.diamond ?? false })
  }

  col(size: V3, at: V3, rot: V3 = [0, 0, 0]) {
    this.colliders.push({ s: size, p: at, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)) })
  }
  /** Eğik çarpışma kutusu: a-b ekseni boyunca */
  colBeam(a: V3, b: V3, thick: number) {
    const d = V(b).sub(V(a))
    this.colliders.push({ s: [thick, d.length(), thick], p: V(a).addScaledVector(d, 0.5).toArray() as V3, q: new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize()) })
  }

  /** Ayrı pivotlu hareketli parça; içindeki koordinatlar pivota görelidir. */
  pivot(name: string, at: V3, anim?: Anim) {
    const b = new Builder(this.lod, Math.floor(this.rand() * 1e6))
    this.children.push({ b, name, at, anim })
    return b
  }

  build(look: Look, origin: THREE.Vector3 = new THREE.Vector3()): THREE.Group {
    const group = new THREE.Group()
    for (const { m, geos } of this.parts.values()) {
      const merged = mergeGeometries(geos)
      geos.forEach((g) => g.dispose())
      if (!merged) continue
      const mat = material(m[0], m[1], look)
      const mesh = new THREE.Mesh(merged, mat)
      mesh.name = mat.name
      const clear = m[0] === 'glass' || m[0] === 'water'
      mesh.castShadow = !clear
      mesh.receiveShadow = true
      group.add(mesh)
    }
    bakeShading(group, look, origin.y)
    if (this.bolts.length) {
      const head = new THREE.CylinderGeometry(1, 1, 0.75, 6).translate(0, 0.55, 0)
      const washer = new THREE.CylinderGeometry(1.55, 1.65, 0.22, 14).translate(0, 0.11, 0)
      const geo = mergeGeometries([head, washer])!
      const mat = new THREE.MeshStandardMaterial({ name: 'civata', color: '#9da1a3', metalness: 0.88, roughness: 0.38 + look.wear * 0.3 })
      const inst = new THREE.InstancedMesh(geo, mat, this.bolts.length)
      const rustC = new THREE.Color('#9a6a4a'), white = new THREE.Color('#ffffff')
      this.bolts.forEach((b, i) => {
        inst.setMatrixAt(i, new THREE.Matrix4().compose(V(b.p), b.q, new THREE.Vector3(b.s, b.s, b.s)))
        inst.setColorAt(i, white.clone().lerp(rustC, Math.max(0, this.rand() * 1.6 - 0.9 + look.wear * 0.7)))
      })
      inst.name = 'civatalar'
      inst.castShadow = true
      group.add(inst)
    }
    if (this.links.length) {
      const geo = new THREE.TorusGeometry(0.0105, 0.0042, this.lod ? 4 : 8, this.lod ? 8 : 18)
      const p = geo.attributes.position
      for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.sign(p.getY(i)) * (Math.abs(p.getY(i)) > 0.001 ? 0.0135 : 0))
      geo.computeVertexNormals()
      const mat = new THREE.MeshStandardMaterial({ name: 'zincir', color: '#a9adae', metalness: 0.9, roughness: 0.36 + look.wear * 0.35 })
      const inst = new THREE.InstancedMesh(geo, mat, this.links.length)
      this.links.forEach((l, i) => inst.setMatrixAt(i, l.m))
      inst.name = 'zincirler'
      inst.castShadow = true
      group.add(inst)
    }
    for (const net of this.nets) {
      const c = document.createElement('canvas')
      c.width = c.height = 64
      const x = c.getContext('2d')!
      x.strokeStyle = net.color
      // uzak LOD'da tel kaybolmasın diye kalınlaşır
      x.lineWidth = Math.max(6, (net.wire / net.cell) * 64 * [1.5, 2, 2.6][this.lod])
      x.beginPath()
      if (net.diamond) { x.moveTo(0, 0); x.lineTo(64, 64); x.moveTo(64, 0); x.lineTo(0, 64) }
      else x.strokeRect(0, 0, 64, 64)
      x.stroke()
      const t = new THREE.CanvasTexture(c)
      t.wrapS = t.wrapT = THREE.RepeatWrapping
      t.colorSpace = THREE.SRGBColorSpace
      t.anisotropy = 8
      const [a, b, cc, d] = net.pts.map(V)
      const w = a.distanceTo(b) / net.cell, h = a.distanceTo(d) / net.cell
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, cc, d].flatMap((v) => v.toArray()), 3))
      g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, w, 0, w, h, 0, h], 2))
      g.setIndex([0, 1, 2, 0, 2, 3])
      g.computeVertexNormals()
      const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ name: 'file', map: t, alphaTest: 0.18, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.3 }))
      mesh.name = 'file'
      mesh.castShadow = true
      mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: 0.18 })
      group.add(mesh)
    }
    for (const s of this.signs) {
      const c = document.createElement('canvas')
      const px = [1024, 512, 256][this.lod]
      c.width = px
      c.height = Math.max(32, Math.round((px * s.h) / s.w))
      const x = c.getContext('2d')!
      x.fillStyle = s.bg
      x.fillRect(0, 0, c.width, c.height)
      x.fillStyle = s.fg
      x.textAlign = 'center'
      x.textBaseline = 'middle'
      const row = (c.height * 0.9) / s.lines.length
      s.draw?.(x, c.width, c.height)
      s.lines.forEach((line, i) => {
        let f = row * (i === 0 ? 0.74 : 0.56)
        x.font = `${i === 0 ? 800 : 600} ${f}px Arial, sans-serif`
        const w = x.measureText(line).width
        if (w > c.width * 0.92) x.font = `${i === 0 ? 800 : 600} ${(f *= (c.width * 0.92) / w)}px Arial, sans-serif`
        x.fillText(line, c.width / 2, c.height * 0.05 + row * (i + 0.5))
      })
      // güneş solması ve kir
      for (let i = 0; i < 900 * look.dirt; i++) {
        x.fillStyle = `rgba(90,70,45,${this.rand() * 0.12})`
        x.fillRect(this.rand() * c.width, this.rand() ** 0.5 * c.height, 2 + this.rand() * 3, 2 + this.rand() * 10)
      }
      const t = new THREE.CanvasTexture(c)
      t.colorSpace = THREE.SRGBColorSpace
      t.anisotropy = 8
      const mat = new THREE.MeshStandardMaterial({ name: 'levha', map: t, roughness: 0.38 * (1 - look.wet * 0.6) })
      if (s.glow) { mat.emissive.set('#ffffff'); mat.emissiveMap = t; mat.emissiveIntensity = s.glow }
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), mat)
      mesh.position.set(...s.at)
      mesh.rotation.set(...s.rot)
      mesh.name = 'levha'
      group.add(mesh)
    }
    for (const c of this.children) {
      const at = V(c.at)
      const child = c.b.build(look, origin.clone().add(at))
      child.name = c.name
      child.position.copy(at)
      if (c.anim) child.userData.anim = c.anim
      group.add(child)
    }
    return group
  }

  allColliders(parent = new THREE.Vector3()): { p: THREE.Vector3; s: V3; q: THREE.Quaternion }[] {
    return [
      ...this.colliders.map((c) => ({ p: V(c.p).add(parent), s: c.s, q: c.q })),
      ...this.children.flatMap((c) => c.b.allColliders(parent.clone().add(V(c.at)))),
    ]
  }
}
