// P12 • Mesire ve park (18 kalem).
import * as THREE from 'three'
import { mats, type Builder, type M, type V3 } from '../engine/builder'
import { proc, R, C, Bo, Tx, type AssetDef } from '../engine/types'
import { V, TAU, range, clamp, deck, stair } from './common'

const PACK = 'P12 Mesire ve park'
const wood = C('wood', 'Ahşap tonu', '#e9c9a0')
const W = (c: string): M => ['wood', c]

/** Çokgen prizma halkası: n kenar, yarıçap r, kesit (en×yükseklik) */
function polyRing(b: Builder, m: M, n: number, r: number, y: number, h: number, t: number, skip: number[] = []) {
  for (const i of range(n)) {
    if (skip.includes(i)) continue
    const a = ((i + 0.5) * TAU) / n, mid = r * Math.cos(Math.PI / n)
    b.box(m, [2 * r * Math.sin(Math.PI / n) + t * 0.4, h, t], [Math.sin(a) * mid, y, Math.cos(a) * mid], { r: 0.008, rot: [0, a, 0] })
  }
}
const corner = (i: number, n: number, r: number, y: number): V3 => [Math.sin((i * TAU) / n) * r, y, Math.cos((i * TAU) / n) * r]

/** Kiremit kaplı tek eğim yüzü: saçak a-b, tepe c-d; bindirmeli sıralar ve tek tek oluklu kiremitler */
function tiledFace(b: Builder, a: THREE.Vector3, c: THREE.Vector3, top0: THREE.Vector3, top1: THREE.Vector3, color: string) {
  const slope = top0.clone().lerp(top1, 0.5).sub(a.clone().lerp(c, 0.5))
  const rows = Math.max(2, Math.round(slope.length() / 0.24))
  const along = c.clone().sub(a).normalize()
  const up = slope.clone().normalize()
  const normal = along.clone().cross(up).normalize()
  if (normal.y < 0) normal.negate()
  const tileMat: M = ['rooftile', color]
  b.surface(W('#b88c66'), (u, v) => a.clone().lerp(c, u).lerp(top0.clone().lerp(top1, u), v), 8, 6, 0.025)
  if (b.lod === 2) { b.surface(tileMat, (u, v) => a.clone().lerp(c, u).lerp(top0.clone().lerp(top1, u), v).addScaledVector(normal, 0.04), 6, 4, 0.02); return }
  for (const j of range(rows)) {
    const p0 = a.clone().lerp(top0, j / rows), p1 = c.clone().lerp(top1, j / rows)
    const q0 = a.clone().lerp(top0, Math.min(1, (j + 1.25) / rows)), q1 = c.clone().lerp(top1, Math.min(1, (j + 1.25) / rows))
    const n = Math.max(1, Math.round(p0.distanceTo(p1) / 0.19))
    for (const i of range(n)) {
      const jitter = (b.rand() - 0.5) * 0.012
      const g = new THREE.CylinderGeometry(0.052, 0.062, 1, b.n(10, 4), 1, true, -Math.PI / 2, Math.PI)
      g.rotateX(Math.PI / 2)
      const s = p0.clone().lerp(p1, (i + 0.5) / n).addScaledVector(normal, 0.045)
      const e = q0.clone().lerp(q1, (i + 0.5) / n).addScaledVector(normal, 0.028)
      const dir = e.clone().sub(s)
      g.scale(1.55, 0.75, dir.length())
      // yarım silindir sırtı çatı normaline baksın
      g.rotateZ(Math.PI / 2)
      g.rotateY(Math.PI)
      const z = dir.clone().normalize(), x = normal.clone().cross(z).normalize(), y = z.clone().cross(x)
      const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z))
      b.add(tileMat, g, { q, at: s.addScaledVector(dir, 0.5).addScaledVector(normal, jitter).toArray() as V3, tint: 0.82 + b.rand() * 0.36 })
    }
  }
}

function flowers(b: Builder, cx: number, cz: number, rx: number, rz: number, y: number, count: number, colors: string[]) {
  const n = b.n(count, 12)
  const leaf = (len: number) => {
    const s = new THREE.Shape()
    s.moveTo(0, 0); s.quadraticCurveTo(len * 0.35, len * 0.5, 0, len); s.quadraticCurveTo(-len * 0.35, len * 0.5, 0, 0)
    return new THREE.ShapeGeometry(s, b.n(4, 2))
  }
  for (const i of range(n)) {
    const a = b.rand() * TAU, d = Math.sqrt(b.rand())
    const x = cx + Math.cos(a) * d * rx, z = cz + Math.sin(a) * d * rz
    const h = 0.09 + b.rand() * 0.12
    const tip: V3 = [x + (b.rand() - 0.5) * 0.04, y + h, z + (b.rand() - 0.5) * 0.04]
    b.tube(mats.flat('#3f6b27'), [[x, y, z], tip], 0.0035, { bend: 0, sides: 4, caps: false })
    for (const k of range(5)) {
      const g = leaf(0.06 + b.rand() * 0.04)
      g.rotateX(-1.1 - b.rand() * 0.4); g.rotateY((k / 5) * TAU + b.rand())
      doubleAdd(b, mats.flat(k % 2 ? '#4c7c2c' : '#5e8f34'), g, [x, y + b.rand() * h * 0.5, z])
    }
    const color = colors[i % colors.length]
    for (const k of range(b.lod === 2 ? 4 : 7)) {
      const g = leaf(0.028)
      g.rotateX(-1.35); g.rotateY((k / (b.lod === 2 ? 4 : 7)) * TAU)
      doubleAdd(b, mats.flat(color), g, tip)
    }
    b.sphere(mats.flat('#e8c22a'), 0.008, tip)
  }
}
/** İnce yaprak: iki yüz ayrı (GLB'de de çift taraflı görünür) */
function doubleAdd(b: Builder, m: M, g: THREE.BufferGeometry, at: V3) {
  const back = g.clone()
  const ix = back.index!
  for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, t) }
  const n = back.attributes.normal
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i))
  b.add(m, g, { at })
  b.add(m, back, { at })
}

function stones(b: Builder, count: number, f: (i: number) => [V3, number], m: M = mats.granite) {
  for (const i of range(count)) {
    const [at, r] = f(i)
    const g = new THREE.IcosahedronGeometry(r, b.lod === 0 ? 3 : b.lod === 1 ? 1 : 0)
    const p = g.attributes.position, uv = g.attributes.uv
    const s = b.rand() * 20
    for (let k = 0; k < p.count; k++) {
      const v = V(p.getX(k), p.getY(k), p.getZ(k)).normalize()
      const d = 1 + Math.sin(v.x * 3.1 + s) * Math.sin(v.y * 2.7 + s * 2) * 0.22 + Math.sin(v.z * 6.3 + s) * Math.sin(v.x * 5.1) * 0.1
      p.setXYZ(k, v.x * r * d, v.y * r * d * 0.62, v.z * r * d * 0.85)
      uv.setXY(k, uv.getX(k) * r * 6, uv.getY(k) * r * 3)
    }
    g.computeVertexNormals()
    b.add(m, g, { at, rot: [0, b.rand() * TAU, 0], tint: 0.75 + b.rand() * 0.4 })
  }
}

function pond(b: Builder, rx: number, rz: number, wobble: number) {
  const edge = (a: number) => 1 + Math.sin(a * 3 + 1) * wobble + Math.sin(a * 5) * wobble * 0.5
  const disc = (m: M, k: number, y: number) => b.surface(m, (u, v) => { const a = u * TAU, d = Math.max(0.001, v) * k * edge(a); return V(Math.cos(a) * rx * d, y + (m[0] === 'water' ? Math.sin(a * 9 + v * 40) * 0.002 : 0), Math.sin(a) * rz * d) }, 72, 12, 0.002)
  disc(mats.rust, 1, 0.012)
  disc(mats.water, 0.99, 0.085)
  const per = Math.PI * (rx + rz)
  const n = Math.round(per / 0.24)
  stones(b, n, (i) => { const a = (i / n) * TAU; const r = 0.13 + b.rand() * 0.07; return [[Math.cos(a) * rx * edge(a) * 1.02, r * 0.35, Math.sin(a) * rz * edge(a) * 1.02], r] })
  stones(b, Math.round(n / 3), () => { const a = b.rand() * TAU, d = 0.82 + b.rand() * 0.12; return [[Math.cos(a) * rx * d * edge(a), 0.07, Math.sin(a) * rz * d * edge(a)], 0.05 + b.rand() * 0.07] })
  for (const i of range(16)) { const a = (i * TAU) / 16; b.col([per / 16, 0.18, 0.28], [Math.cos(a) * rx * edge(a), 0.09, Math.sin(a) * rz * edge(a)], [0, -Math.atan2(Math.cos(a) * rz, -Math.sin(a) * rx), 0]) }
}

function jet(b: Builder, from: V3, to: V3, apex: number, r = 0.012) {
  const a = V(...from), c = V(...to)
  b.tube(mats.water, range(13).map((i) => { const t = i / 12; const p = a.clone().lerp(c, t); p.y += Math.sin(t * Math.PI) * apex; return p.toArray() as V3 }), r, { bend: 0, radiusEnd: r * 0.45, sides: 7, caps: false })
}

function animalHouse(b: Builder, w: number, d: number, h: number, roofColor: string, woodColor: string, door: number, name: string) {
  const m = W(woodColor)
  const base = 0.09
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(mats.darkwood, [0.07, base, 0.07], [x * (w / 2 - 0.05), base / 2, z * (d / 2 - 0.05)])
  b.box(m, [w, 0.035, d], [0, base, 0])
  const n = Math.max(3, Math.round(h / 0.085))
  for (const i of range(n)) {
    const y = base + (i + 0.5) * (h / n)
    for (const x of [-1, 1]) b.box(m, [0.022, h / n - 0.005, d], [x * (w / 2 - 0.011), y, 0], { r: 0.005 })
    b.box(m, [w - 0.044, h / n - 0.005, 0.022], [0, y, -d / 2 + 0.011], { r: 0.005 })
    const dh = door * 1.25
    if (y - base < dh) for (const x of [-1, 1]) { const pw = (w - 0.044 - door) / 2; b.box(m, [pw, h / n - 0.005, 0.022], [x * (door / 2 + pw / 2), y, d / 2 - 0.011], { r: 0.005 }) }
    else b.box(m, [w - 0.044, h / n - 0.005, 0.022], [0, y, d / 2 - 0.011], { r: 0.005 })
  }
  b.ring(mats.darkwood, door / 2, 0.016, [0, base + door * 1.22, d / 2], { rot: [0, 0, 0], arc: Math.PI })
  b.box(mats.black, [door, door * 1.2, 0.004], [0, base + door * 0.62, -d / 2 + 0.03], { r: 0.001 })
  const top = base + h, rise = w * 0.32
  const gable = new THREE.Shape()
  gable.moveTo(-w / 2, 0); gable.lineTo(w / 2, 0); gable.lineTo(0, rise); gable.closePath()
  for (const z of [-d / 2, d / 2 - 0.022]) b.add(m, new THREE.ExtrudeGeometry(gable, { depth: 0.022, bevelEnabled: false }), { at: [0, top, z] })
  for (const s of [-1, 1]) tiledFace(b, V(s * (w / 2 + 0.09), top - 0.05, s * (d / 2 + 0.08)), V(s * (w / 2 + 0.09), top - 0.05, -s * (d / 2 + 0.08)), V(0, top + rise + 0.012, s * (d / 2 + 0.08)), V(0, top + rise + 0.012, -s * (d / 2 + 0.08)), roofColor)
  b.tube(['rooftile', roofColor], [[0, top + rise + 0.065, -d / 2 - 0.09], [0, top + rise + 0.065, d / 2 + 0.09]], 0.045)
  b.sign([name], door * 1.4, door * 0.3, [0, base + door * 2, d / 2 + 0.004], { bg: '#5a3a22', fg: '#f4e4c4' })
  b.col([w, h + rise, d], [0, base + (h + rise) / 2, 0])
}

export const P12: AssetDef[] = [
  proc('P12-01', PACK, 'Kamelya', [R('radius', 'Yarıçap', 1.9, 1.4, 3), R('sides', 'Kenar sayısı', 8, 6, 10, 2), R('height', 'Saçak yüksekliği', 2.35, 2.1, 2.9), R('rise', 'Çatı yüksekliği', 1, 0.5, 1.6), Bo('benches', 'İçte oturma sırası'), wood, C('tile', 'Kiremit tonu', '#e6a58a')], (b, p) => {
    const Rr = p.n('radius'), n = p.n('sides'), H = p.n('height'), rise = p.n('rise'), m = W(p.c('wood'))
    const floor = 0.22
    // taş subasman ve döşeme
    b.lathe(mats.concrete, [[0, 0], [Rr + 0.12, 0], [Rr + 0.12, floor - 0.05], [0, floor - 0.05]], [0, 0, 0], { sides: n })
    for (let x = -Rr; x <= Rr; x += 0.13) {
      const half = Math.sqrt(Math.max(0, (Rr * 0.96) ** 2 - x * x))
      if (half > 0.1) b.box(mats.planks, [0.122, 0.05, half * 2], [x, floor - 0.025, 0], { r: 0.008 })
    }
    polyRing(b, mats.darkwood, n, Rr + 0.03, floor - 0.04, 0.09, 0.08)
    b.col([Rr * 1.8, floor, Rr * 1.8], [0, floor / 2, 0])
    b.box(mats.concrete, [0.9, 0.11, 0.35], [0, 0.055, Rr + 0.18], { r: 0.015 })
    for (const i of range(n)) {
      const c = corner(i, n, Rr - 0.08, floor)
      const a = (i * TAU) / n
      b.box(m, [0.11, H - floor, 0.11], [c[0], floor + (H - floor) / 2, c[2]], { r: 0.014, rot: [0, a, 0] })
      b.box(mats.black, [0.135, 0.12, 0.135], [c[0], floor + 0.06, c[2]], { r: 0.008, rot: [0, a, 0] })
      for (const s of [-1, 1]) b.bolt([c[0] + Math.sin(a) * 0.07 + Math.cos(a) * s * 0.03, floor + 0.07, c[2] + Math.cos(a) * 0.07 - Math.sin(a) * s * 0.03], [Math.sin(a), 0, Math.cos(a)], 0.01)
      b.col([0.12, H - floor, 0.12], [c[0], floor + (H - floor) / 2, c[2]])
      // payandalar
      for (const k of [i - 1, i + 1]) {
        const o = corner(k, n, Rr - 0.08, 0)
        const dir = V(o[0] - c[0], 0, o[2] - c[2]).normalize()
        b.box(m, [0.06, 0.52, 0.06], [c[0] + dir.x * 0.19, H - 0.24, c[2] + dir.z * 0.19], { r: 0.008, q: new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(dir.x, 1.1, dir.z).normalize()) })
      }
      tiledFace(b, V(...corner(i, n, Rr + 0.28, H)), V(...corner(i + 1, n, Rr + 0.28, H)), V(...corner(i, n, 0.08, H + rise)), V(...corner(i + 1, n, 0.08, H + rise)), p.c('tile'))
      b.tube(['rooftile', p.c('tile')], [corner(i, n, Rr + 0.3, H + 0.07), corner(i, n, 0.08, H + rise + 0.07)], 0.05)
    }
    polyRing(b, m, n, Rr - 0.08, H - 0.05, 0.14, 0.09)
    // giriş dışındaki kenarlarda korkuluk ve sıra; kenar 0 ile n-1 arası +Z girişi
    const skip = [n - 1, 0]
    polyRing(b, m, n, Rr - 0.08, floor + 0.86, 0.06, 0.09, skip)
    polyRing(b, m, n, Rr - 0.08, floor + 0.14, 0.05, 0.05, skip)
    for (const i of range(n)) {
      if (skip.includes(i)) continue
      const a = V(...corner(i, n, Rr - 0.08, 0)), c = V(...corner(i + 1, n, Rr - 0.08, 0))
      const k = Math.round(a.distanceTo(c) / 0.13)
      for (let j = 1; j < k; j++) { const q = a.clone().lerp(c, j / k); b.box(m, [0.032, 0.7, 0.032], [q.x, floor + 0.49, q.z], { r: 0.006, rot: [0, ((i + 0.5) * TAU) / n, 0] }) }
      const mid = a.clone().lerp(c, 0.5)
      b.col([a.distanceTo(c), 0.9, 0.08], [mid.x, floor + 0.45, mid.z], [0, ((i + 0.5) * TAU) / n, 0])
    }
    if (p.b('benches')) for (const k of range(3)) polyRing(b, mats.wood, n, Rr - 0.24 - k * 0.12, floor + 0.44, 0.032, 0.11, skip)
    b.lathe(mats.black, [[0, 0], [0.13, 0], [0.05, 0.1], [0.08, 0.17], [0, 0.34]], [0, H + rise + 0.02, 0])
  }),

  proc('P12-02', PACK, 'Pergola', [R('length', 'Uzunluk', 3.6, 2, 8), R('width', 'Genişlik', 2.6, 1.6, 4), R('height', 'Yükseklik', 2.45, 2.1, 3), R('rafters', 'Üst kiriş sayısı', 11, 5, 24, 1), wood], (b, p) => {
    const L = p.n('length'), Wd = p.n('width'), H = p.n('height'), m = W(p.c('wood'))
    const bays = Math.ceil(L / 2.4)
    for (const i of range(bays + 1)) for (const z of [-1, 1]) {
      const x = -L / 2 + (i * L) / bays
      b.box(mats.concrete, [0.3, 0.1, 0.3], [x, 0.05, (z * Wd) / 2], { r: 0.02 })
      b.box(mats.galv, [0.17, 0.1, 0.17], [x, 0.15, (z * Wd) / 2], { r: 0.006 })
      b.box(m, [0.14, H - 0.15, 0.14], [x, 0.15 + (H - 0.15) / 2, (z * Wd) / 2], { r: 0.016 })
      for (const s of [-1, 1]) b.bolt([x + s * 0.087, 0.16, (z * Wd) / 2], [s, 0, 0], 0.012)
      for (const s of [-1, 1]) if ((i > 0 || s > 0) && (i < bays || s < 0)) b.box(m, [0.07, 0.6, 0.07], [x + s * 0.23, H - 0.26, (z * Wd) / 2], { r: 0.01, rot: [0, 0, -s * 0.8] })
      b.col([0.16, H, 0.16], [x, H / 2, (z * Wd) / 2])
    }
    for (const z of [-1, 1]) for (const s of [-1, 1]) b.box(m, [L + 0.7, 0.18, 0.05], [0, H, (z * Wd) / 2 + s * 0.095], { r: 0.012 })
    for (const i of range(p.n('rafters'))) {
      const x = -L / 2 - 0.2 + (i * (L + 0.4)) / (p.n('rafters') - 1)
      b.box(m, [0.06, 0.15, Wd + 0.8], [x, H + 0.14, 0], { r: 0.012 })
    }
    for (const z of range(5)) b.box(mats.darkwood, [L + 0.5, 0.04, 0.045], [0, H + 0.235, -Wd / 2 + (z * Wd) / 4], { r: 0.008 })
  }),

  { kind: 'scan', id: 'P12-03', pack: PACK, title: 'Piknik masası', scan: 'wooden_picnic_table' },

  proc('P12-04', PACK, 'Ahşap köprü', [R('length', 'Açıklık', 4, 2, 9), R('width', 'Genişlik', 1.5, 0.9, 2.6), R('arch', 'Kemer yüksekliği', 0.5, 0.05, 1), wood], (b, p) => {
    const L = p.n('length'), Wd = p.n('width'), A = p.n('arch'), m = W(p.c('wood'))
    const y = (x: number) => 0.16 + A * (1 - (2 * x / L) ** 2)
    const n = Math.round(L / 0.15)
    for (const i of range(n)) {
      const x = -L / 2 + ((i + 0.5) * L) / n, slope = (-8 * A * x) / (L * L)
      b.box(mats.planks, [L / n - 0.01, 0.05, Wd], [x, y(x), 0], { r: 0.01, rot: [0, 0, Math.atan(slope)] })
      for (const z of [-1, 1]) b.bolt([x, y(x) + 0.026, z * (Wd / 2 - 0.08)], [0, 1, 0], 0.008)
    }
    for (const z of [-1, 1]) {
      const side = (off: number) => range(17).map((i) => { const x = -L / 2 + (i * L) / 16; return [x, y(x) + off, (z * Wd) / 2] as V3 })
      b.tube(mats.darkwood, side(-0.11), 0.08, { bend: 0.02, sides: 8 })
      b.tube(m, side(0.98).map((q) => [q[0], q[1], q[2]] as V3), 0.045, { bend: 0.05 })
      b.tube(m, side(0.5), 0.028, { bend: 0.05 })
      const posts = Math.max(3, Math.round(L / 0.8))
      for (const i of range(posts + 1)) {
        const x = -L / 2 + (i * L) / posts
        b.box(m, [0.09, 1.08, 0.09], [x, y(x) + 0.46, z * (Wd / 2 + 0.03)], { r: 0.012 })
        b.sphere(mats.darkwood, 0.056, [x, y(x) + 1.03, z * (Wd / 2 + 0.03)], { half: true })
        b.bolt([x, y(x) - 0.05, z * (Wd / 2 + 0.08)], [0, 0, z], 0.015)
      }
      for (const x of [-L / 2, L / 2]) b.box(mats.concrete, [0.4, 0.14, 0.3], [x, 0.07, (z * Wd) / 2], { r: 0.02 })
    }
    for (const i of range(10)) { const x0 = -L / 2 + (i * L) / 10, x1 = x0 + L / 10; b.colBeam([x0, y(x0), 0], [x1, y(x1), 0], 0.06); b.col([L / 10, 0.06, Wd], [(x0 + x1) / 2, y((x0 + x1) / 2), 0], [0, 0, Math.atan2(y(x1) - y(x0), x1 - x0)]) }
    for (const z of [-1, 1]) b.col([L, 1, 0.08], [0, A * 0.7 + 0.65, (z * Wd) / 2])
  }),

  proc('P12-05', PACK, 'Süs havuzu', [R('radius', 'Yarıçap', 1.8, 1, 4), R('wall', 'Duvar yüksekliği', 0.48, 0.3, 0.7), R('jets', 'Fıskiye ucu', 8, 0, 20, 1), C('stone', 'Mermer tonu', '#eeeae0')], (b, p) => {
    const Rr = p.n('radius'), h = p.n('wall'), m: M = ['granite', p.c('stone')]
    b.lathe(m, [[Rr - 0.16, 0.02], [Rr + 0.05, 0], [Rr + 0.05, h - 0.09], [Rr + 0.11, h - 0.07], [Rr + 0.12, h], [Rr - 0.2, h + 0.012], [Rr - 0.22, h - 0.06], [Rr - 0.16, h - 0.08], [Rr - 0.16, 0.02]], [0, 0, 0], { sides: b.n(96, 24) })
    b.cyl(['concrete', '#6f8f96'], Rr - 0.15, 0.03, [0, 0.03, 0])
    b.cyl(mats.water, Rr - 0.165, 0.012, [0, h - 0.13, 0])
    b.lathe(m, [[0, 0], [0.34, 0], [0.22, 0.12], [0.14, 0.3], [0.13, h + 0.25], [0.2, h + 0.34], [0.52, h + 0.43], [0.55, h + 0.47], [0.47, h + 0.48], [0.1, h + 0.42], [0, h + 0.42]], [0, 0, 0], { flute: [20, 0.02] })
    b.cyl(mats.water, 0.46, 0.01, [0, h + 0.455, 0])
    b.cyl(mats.steel, 0.028, 0.2, [0, h + 0.52, 0])
    jet(b, [0, h + 0.6, 0], [0.01, h + 0.46, 0.08], 0.5, 0.025)
    for (const i of range(p.n('jets'))) {
      const a = (i * TAU) / p.n('jets'), c = Math.cos(a), s = Math.sin(a)
      b.cyl(mats.steel, 0.016, 0.1, [c * (Rr - 0.28), h - 0.11, s * (Rr - 0.28)])
      jet(b, [c * (Rr - 0.28), h - 0.06, s * (Rr - 0.28)], [c * 0.65, h - 0.12, s * 0.65], 0.55)
    }
    for (const i of range(16)) { const a = (i * TAU) / 16; b.col([(TAU * Rr) / 16, h, 0.3], [Math.sin(a) * (Rr - 0.04), h / 2, Math.cos(a) * (Rr - 0.04)], [0, a, 0]) }
  }),

  proc('P12-06', PACK, 'Fıskiye (yer tipi)', [R('size', 'Izgara alanı', 2.4, 1.2, 5), R('count', 'Sıra başına meme', 4, 2, 8, 1), R('jet', 'Su yüksekliği', 0.9, 0.1, 2.5)], (b, p) => {
    const s = p.n('size'), n = p.n('count'), h = p.n('jet')
    b.box(mats.granite, [s, 0.03, s], [0, 0.015, 0], { r: 0.008 })
    for (const i of range(n)) for (const j of range(n)) {
      const x = -s / 2 + ((i + 0.5) * s) / n, z = -s / 2 + ((j + 0.5) * s) / n
      b.cyl(mats.steel, 0.08, 0.008, [x, 0.034, z])
      for (const a of range(6)) b.box(mats.black, [0.05, 0.002, 0.008], [x + Math.cos(a) * 0.045, 0.039, z + Math.sin(a) * 0.045], { r: 0, rot: [0, -a, 0] })
      b.cyl(mats.steel, 0.018, 0.02, [x, 0.045, z])
      const top = h * (0.75 + b.rand() * 0.3)
      b.tube(mats.water, [[x, 0.05, z], [x, top * 0.6, z], [x, top, z]], 0.012, { bend: 0, radiusEnd: 0.024, sides: 8 })
      for (const k of range(b.lod ? 3 : 10)) b.sphere(mats.water, 0.008 + b.rand() * 0.012, [x + (b.rand() - 0.5) * 0.14, top + (b.rand() - 0.6) * 0.2, z + (b.rand() - 0.5) * 0.14 + k * 0])
    }
    b.col([s, 0.04, s], [0, 0.02, 0])
  }),

  proc('P12-07', PACK, 'Yapay gölet', [R('rx', 'Yarı eksen X', 2.6, 1.2, 6), R('rz', 'Yarı eksen Z', 1.7, 1, 5), R('wobble', 'Kıyı düzensizliği', 0.1, 0, 0.2)], (b, p) => {
    pond(b, p.n('rx'), p.n('rz'), p.n('wobble'))
    // saz demetleri
    for (const c of range(4)) {
      const a = 1.2 + c * 1.55, cx = Math.cos(a) * p.n('rx') * 0.86, cz = Math.sin(a) * p.n('rz') * 0.86
      for (const i of range(b.n(22, 6))) {
        const x = cx + (b.rand() - 0.5) * 0.35, z = cz + (b.rand() - 0.5) * 0.35, h = 0.35 + b.rand() * 0.55
        b.tube(mats.flat(i % 3 ? '#5d7d33' : '#8a9448'), [[x, 0.05, z], [x + (b.rand() - 0.5) * 0.1, h * 0.6, z], [x + (b.rand() - 0.5) * 0.3, h, z + (b.rand() - 0.5) * 0.3]], 0.008, { bend: 0.15, radiusEnd: 0.001, sides: 4 })
        if (i % 7 === 0) b.tube(mats.flat('#5a3a22'), [[x, h * 0.75, z], [x, h * 0.75 + 0.11, z]], 0.017, { bend: 0 })
      }
    }
    for (const i of range(9)) {
      const x = (b.rand() - 0.5) * p.n('rx') * 1.1, z = (b.rand() - 0.5) * p.n('rz') * 1.1
      b.cyl(mats.flat('#3f7a35'), 0.08 + b.rand() * 0.07, 0.006, [x, 0.092, z], { sides: 11 })
      if (i % 3 === 0) flowers(b, x, z, 0.01, 0.01, 0.0, 1, ['#f2d3e2'])
    }
  }),

  { kind: 'scan', id: 'P12-08', pack: PACK, title: 'Dekoratif kaya', scan: 'boulder_01', fit: 1 },

  proc('P12-09', PACK, 'Ahşap çit', [R('panels', 'Panel sayısı', 4, 1, 12, 1), R('length', 'Panel boyu', 1.8, 1.2, 2.5), R('height', 'Yükseklik', 1, 0.6, 1.5), R('style', 'Tip (0 rustik, 1 latalı)', 0, 0, 1, 1), wood], (b, p) => {
    const n = p.n('panels'), L = p.n('length'), H = p.n('height'), m = W(p.c('wood'))
    const x0 = (-n * L) / 2
    for (const i of range(n + 1)) {
      const x = x0 + i * L
      b.cyl(mats.bark, 0.065, H + 0.1, [x, (H + 0.1) / 2, 0], { r2: 0.058, bevel: 0.015 })
      b.cyl(mats.wood, 0.052, 0.01, [x, H + 0.104, 0])
      b.col([0.13, H + 0.1, 0.13], [x, H / 2, 0])
    }
    for (const i of range(n)) {
      const a = x0 + i * L, c = a + L
      if (p.n('style') === 0) {
        for (const y of [H * 0.42, H * 0.86]) b.tube(mats.bark, [[a, y, 0.03], [(a + c) / 2, y + (b.rand() - 0.5) * 0.04, 0.035], [c, y, 0.03]], 0.04, { bend: 0.1 })
        b.tube(mats.bark, [[a, H * 0.42, -0.02], [c, H * 0.86, -0.02]], 0.028)
      } else {
        for (const y of [H * 0.28, H * 0.78]) b.box(m, [L, 0.07, 0.03], [(a + c) / 2, y, 0], { r: 0.008 })
        const k = Math.floor(L / 0.14)
        for (const j of range(k)) {
          const x = a + ((j + 0.5) * L) / k
          b.box(m, [0.085, H - 0.12, 0.022], [x, H / 2 + 0.02, 0.028], { r: 0.01 })
          for (const y of [H * 0.28, H * 0.78]) b.bolt([x, y, 0.04], [0, 0, 1], 0.006)
        }
      }
      b.col([L, H, 0.08], [(a + c) / 2, H / 2, 0])
    }
  }),

  proc('P12-10', PACK, 'Kuş evi', [R('pole', 'Direk yüksekliği', 1.7, 1, 3), R('size', 'Yuva eni', 0.24, 0.18, 0.4), R('door', 'Giriş çapı', 0.07, 0.03, 0.1, 0.005), wood, C('tile', 'Çatı tonu', '#d88c70')], (b, p) => {
    const H = p.n('pole'), w = p.n('size'), d = p.n('door'), m = W(p.c('wood'))
    b.cyl(mats.bark, 0.05, H, [0, H / 2, 0], { r2: 0.04 })
    b.col([0.1, H, 0.1], [0, H / 2, 0])
    b.box(m, [w + 0.08, 0.025, w + 0.1], [0, H, 0])
    const face = new THREE.Shape()
    face.moveTo(-w / 2, 0); face.lineTo(w / 2, 0); face.lineTo(w / 2, w); face.lineTo(0, w * 1.45); face.lineTo(-w / 2, w); face.closePath()
    const hole = new THREE.Path(); hole.absarc(0, w * 0.68, d / 2, 0, TAU, true); face.holes.push(hole)
    b.add(m, new THREE.ExtrudeGeometry(face, { depth: 0.018, bevelEnabled: b.lod < 2, bevelSize: 0.003, bevelThickness: 0.003 }), { at: [0, H + 0.012, w / 2 - 0.018] })
    face.holes = []
    b.add(m, new THREE.ExtrudeGeometry(face, { depth: 0.018, bevelEnabled: false }), { at: [0, H + 0.012, -w / 2] })
    for (const s of [-1, 1]) b.box(m, [0.018, w, w - 0.036], [(s * (w - 0.018)) / 2, H + w / 2, 0])
    b.cyl(mats.darkwood, 0.007, 0.09, [0, H + w * 0.35, w / 2 + 0.035], { rot: [Math.PI / 2, 0, 0] })
    b.ring(mats.darkwood, d / 2, 0.007, [0, H + w * 0.68 + 0.012, w / 2 + 0.002], { rot: [0, 0, 0] })
    for (const s of [-1, 1]) tiledFace(b, V(s * (w / 2 + 0.06), H + w * 0.94, s * (w / 2 + 0.06)), V(s * (w / 2 + 0.06), H + w * 0.94, -s * (w / 2 + 0.06)), V(0, H + w * 1.49, s * (w / 2 + 0.06)), V(0, H + w * 1.49, -s * (w / 2 + 0.06)), p.c('tile'))
    b.col([w + 0.1, w * 1.5, w + 0.1], [0, H + w * 0.75, 0])
  }),

  proc('P12-11', PACK, 'Kedi evi', [R('width', 'En', 0.6, 0.45, 0.9), R('depth', 'Derinlik', 0.55, 0.4, 0.8), R('height', 'Duvar', 0.38, 0.3, 0.55), Tx('name', 'Levha', 'CAN DOSTLAR'), wood, C('tile', 'Çatı tonu', '#d88c70')], (b, p) =>
    animalHouse(b, p.n('width'), p.n('depth'), p.n('height'), p.c('tile'), p.c('wood'), 0.2, p.s('name')),
  ),
  proc('P12-12', PACK, 'Köpek kulübesi', [R('width', 'En', 0.9, 0.7, 1.4), R('depth', 'Derinlik', 1.05, 0.8, 1.5), R('height', 'Duvar', 0.65, 0.5, 0.9), Tx('name', 'Levha', 'KARABAŞ'), wood, C('tile', 'Çatı tonu', '#9c8078')], (b, p) =>
    animalHouse(b, p.n('width'), p.n('depth'), p.n('height'), p.c('tile'), p.c('wood'), 0.36, p.s('name')),
  ),

  proc('P12-13', PACK, 'Mama ve su kabı', [R('radius', 'Kap yarıçapı', 0.13, 0.08, 0.2), Bo('stand', 'Ayaklı stant'), R('food', 'Doluluk', 0.6, 0, 1), C('bowl', 'Stant boyası', '#2f6f5e')], (b, p) => {
    const r = p.n('radius'), y = p.b('stand') ? 0.18 : 0
    if (p.b('stand')) {
      b.box(mats.paint(p.c('bowl')), [r * 4.8, 0.012, r * 2.5], [0, y - 0.006, 0])
      for (const x of [-1, 1]) for (const z of [-1, 1]) b.tube(mats.paint(p.c('bowl')), [[x * r * 2.2, y - 0.01, z * r], [x * r * 2.35, 0, z * r * 1.1]], 0.014)
    }
    for (const s of [-1, 1]) {
      const x = s * r * 1.15
      b.lathe(mats.steel, [[0, 0.008], [r * 0.9, 0], [r, 0.008], [r * 0.82, 0.062], [r * 0.92, 0.066], [r * 0.9, 0.07], [r * 0.76, 0.064], [r * 0.68, 0.018], [0, 0.015]], [x, y, 0])
      if (s < 0) stones(b, Math.round(p.n('food') * 90), () => { const a = b.rand() * TAU, d = Math.sqrt(b.rand()) * r * 0.62; return [[x + Math.cos(a) * d, y + 0.022 + b.rand() * 0.02, Math.sin(a) * d], 0.011] }, mats.flat('#8a5a30'))
      else if (p.n('food') > 0) b.cyl(mats.water, r * 0.7 + p.n('food') * r * 0.07, 0.004, [x, y + 0.02 + p.n('food') * 0.035, 0])
    }
    b.col([r * 4.8, y + 0.07, r * 2.5], [0, (y + 0.07) / 2, 0])
  }),

  proc('P12-14', PACK, 'Park giriş kemeri', [R('width', 'Geçiş eni', 4, 2.5, 7), R('height', 'Düşey kot', 2.6, 2.2, 3.5), Tx('title', 'Yazı', 'MİLLET BAHÇESİ'), C('frame', 'Metal boyası', '#243a30'), C('panel', 'Levha zemini', '#1f5c45')], (b, p) => {
    const Wd = p.n('width'), H = p.n('height'), m = mats.paint(p.c('frame'))
    const arc = (rise: number, y: number, z: number) => range(25).map((i) => { const t = i / 24; return [-Wd / 2 + t * Wd, y + Math.sin(t * Math.PI) * rise, z] as V3 })
    for (const s of [-1, 1]) {
      const x = (s * (Wd + 0.5)) / 2
      b.box(mats.granite, [0.62, 0.5, 0.62], [x, 0.25, 0], { r: 0.025 })
      b.box(mats.concrete, [0.7, 0.08, 0.7], [x, 0.54, 0], { r: 0.02 })
      for (const dx of [-0.2, 0.2]) for (const dz of [-0.2, 0.2]) b.tube(m, [[x + dx, 0.55, dz], [x + dx, H + 0.75, dz]], 0.035)
      for (let y = 0.8; y < H + 0.6; y += 0.42) for (const dz of [-0.2, 0.2]) {
        b.tube(m, [[x - 0.2, y, dz], [x + 0.2, y + 0.38, dz]], 0.012)
        b.tube(m, [[x + 0.2, y, dz], [x - 0.2, y + 0.38, dz]], 0.012)
      }
      b.box(m, [0.52, 0.07, 0.52], [x, H + 0.78, 0], { r: 0.012 })
      b.lathe(mats.paint('#b89254'), [[0, 0], [0.09, 0], [0.04, 0.07], [0.1, 0.17], [0, 0.32]], [x, H + 0.8, 0])
      b.col([0.6, H + 0.8, 0.6], [x, (H + 0.8) / 2, 0])
    }
    for (const z of [-0.2, 0.2]) {
      b.tube(m, arc(0.35, H, z), 0.035, { bend: 0.02 })
      b.tube(m, arc(0.75, H + 0.55, z), 0.035, { bend: 0.02 })
      const lo = arc(0.35, H, z), hi = arc(0.75, H + 0.55, z)
      for (let i = 1; i < 24; i += 2) b.tube(m, [lo[i], hi[i]], 0.012)
    }
    b.box(m, [Wd * 0.66, 0.5, 0.06], [0, H + 0.82, 0], { r: 0.02 })
    for (const s of [-1, 1]) b.sign([p.s('title')], Wd * 0.63, 0.44, [0, H + 0.82, s * 0.238], { rot: [0, s > 0 ? 0 : Math.PI, 0], bg: p.c('panel'), fg: '#f3ead2' })
    for (const s of [-1, 1]) b.box(mats.paint(p.c('frame')), [Wd * 0.66, 0.5, 0.012], [0, H + 0.82, s * 0.228], { r: 0.004 })
    b.col([Wd, 0.9, 0.46], [0, H + 0.8, 0])
  }),

  proc('P12-15', PACK, 'Seyir terası', [R('width', 'Genişlik', 4, 2.4, 7), R('depth', 'Derinlik', 3, 2, 5), R('height', 'Döşeme kotu', 1.2, 0.6, 3), wood], (b, p) => {
    const Wd = p.n('width'), D = p.n('depth'), H = p.n('height'), m = W(p.c('wood'))
    for (const x of [-Wd / 2 + 0.1, 0, Wd / 2 - 0.1]) for (const z of [-D / 2 + 0.1, D / 2 - 0.1]) {
      b.cyl(mats.concrete, 0.19, 0.12, [x, 0.06, z])
      b.box(m, [0.16, H - 0.14, 0.16], [x, 0.12 + (H - 0.14) / 2, z], { r: 0.018 })
      clamp(b, [x, 0.17, z], 0.09)
      b.col([0.17, H, 0.17], [x, H / 2, z])
    }
    for (const z of [-D / 2 + 0.1, D / 2 - 0.1]) { b.box(m, [Wd, 0.16, 0.07], [0, H - 0.13, z]); for (const s of [-1, 1]) b.box(m, [Math.hypot(Wd / 2 - 0.2, H - 0.4), 0.09, 0.045], [(s * Wd) / 4, H / 2 - 0.05, z + 0.08 * Math.sign(z)], { rot: [0, 0, s * Math.atan2(H - 0.4, Wd / 2 - 0.2)] }) }
    deck(b, mats.planks, 0, H, 0, Wd, D, 0.14)
    const rail = (a: V3, c: V3) => {
      const A = V(...a), B = V(...c), len = A.distanceTo(B), yaw = Math.atan2(-(B.z - A.z), B.x - A.x)
      const mid = A.clone().lerp(B, 0.5)
      const k = Math.max(1, Math.round(len / 1.2))
      for (const i of range(k + 1)) { const q = A.clone().lerp(B, i / k); b.box(m, [0.09, 1.1, 0.09], [q.x, H + 0.55, q.z], { r: 0.012 }) }
      b.box(m, [len + 0.1, 0.05, 0.14], [mid.x, H + 1.12, mid.z], { r: 0.015, rot: [0, yaw, 0] })
      for (const y of [0.22, 0.48, 0.74]) b.tube(mats.steel, [[A.x, H + y, A.z], [B.x, H + y, B.z]], 0.009)
      b.col([len, 1.1, 0.1], [mid.x, H + 0.55, mid.z], [0, yaw, 0])
    }
    rail([-Wd / 2, H, -D / 2], [Wd / 2, H, -D / 2]); rail([-Wd / 2, H, -D / 2], [-Wd / 2, H, D / 2]); rail([Wd / 2, H, -D / 2], [Wd / 2, H, D / 2])
    rail([-Wd / 2, H, D / 2], [-0.7, H, D / 2]); rail([0.7, H, D / 2], [Wd / 2, H, D / 2])
    stair(b, mats.paint('#30383c'), mats.planks, [0, 0, D / 2 + H * 1.05], [0, H, D / 2], 1.25)
  }),

  proc('P12-16', PACK, 'Sulama sistemi', [R('length', 'Hat boyu', 4, 2, 10), R('heads', 'Başlık sayısı', 3, 1, 8, 1), R('spray', 'Püskürtme yarıçapı', 1.1, 0, 2.5), Bo('box', 'Vana kutusu')], (b, p) => {
    const L = p.n('length'), n = p.n('heads'), r = p.n('spray')
    b.tube(mats.plastic('#1a1c1e'), [[-L / 2, 0.022, 0], [L / 2, 0.022, 0]], 0.016)
    for (const i of range(n)) {
      const x = -L / 2 + ((i + 0.5) * L) / n
      b.cyl(mats.plastic('#1a1c1e'), 0.026, 0.07, [x, 0.022, 0], { rot: [0, 0, Math.PI / 2] })
      b.cyl(mats.plastic('#222426'), 0.045, 0.06, [x, 0.04, 0])
      b.cyl(mats.plastic('#222426'), 0.017, 0.1, [x, 0.11, 0])
      b.cyl(mats.plastic('#c8372d'), 0.019, 0.022, [x, 0.168, 0])
      for (const k of range(b.n(9, 4))) { const a = (k / b.n(9, 4)) * TAU + i; if (r > 0) jet(b, [x, 0.17, 0], [x + Math.cos(a) * r, 0.02, Math.sin(a) * r], 0.3, 0.004) }
    }
    if (p.b('box')) {
      b.lathe(mats.plastic('#3a6b3a'), [[0, 0], [0.18, 0], [0.16, 0.07], [0, 0.085]], [-L / 2 - 0.22, 0, 0])
      for (const a of range(3)) b.bolt([-L / 2 - 0.22 + Math.cos(a * 2.1) * 0.08, 0.083, Math.sin(a * 2.1) * 0.08])
    }
    b.col([L, 0.18, 0.1], [0, 0.09, 0])
  }),

  proc('P12-17', PACK, 'Çiçek tarhı', [R('rx', 'Yarı en', 1.4, 0.4, 3), R('rz', 'Yarı derinlik', 0.8, 0.3, 2), R('count', 'Çiçek sayısı', 150, 20, 400, 10), C('c1', 'Çiçek 1', '#c8243c'), C('c2', 'Çiçek 2', '#f0c028'), C('c3', 'Çiçek 3', '#7a3ea8')], (b, p) => {
    const rx = p.n('rx'), rz = p.n('rz')
    const n = Math.round((Math.PI * (rx + rz)) / 0.22)
    for (const i of range(n)) {
      const a = (i * TAU) / n
      const tx = -Math.sin(a) * rx, tz = Math.cos(a) * rz
      b.box(mats.granite, [Math.hypot(tx, tz) * (TAU / n) - 0.008, 0.14, 0.09], [Math.cos(a) * rx, 0.07, Math.sin(a) * rz], { r: 0.022, rot: [0, -Math.atan2(tz, tx), 0] })
    }
    b.surface(['ground', '#8a6a50'], (u, v) => { const a = u * TAU, d = Math.max(0.001, v) * 0.97; return V(Math.cos(a) * rx * d, 0.075 + (1 - v * v) * 0.07, -Math.sin(a) * rz * d) }, 48, 8, 0.004)
    flowers(b, 0, 0, rx * 0.86, rz * 0.86, 0.1, p.n('count'), [p.c('c1'), p.c('c2'), p.c('c3')])
    b.col([rx * 2, 0.16, rz * 2], [0, 0.08, 0])
  }),

  proc('P12-18', PACK, 'Açık hava satranç masası', [R('top', 'Tabla eni', 0.75, 0.6, 1), R('height', 'Tabla kotu', 0.74, 0.65, 0.8), R('seats', 'Oturak sayısı', 2, 0, 4, 1), Bo('pieces', 'Taşlar'), C('stone', 'Taş tonu', '#e8e4da')], (b, p) => {
    const t = p.n('top'), H = p.n('height'), m: M = ['granite', p.c('stone')]
    b.lathe(mats.concrete, [[0, 0], [0.26, 0], [0.23, 0.05], [0.11, 0.14], [0.1, H - 0.14], [0.2, H - 0.07], [0, H - 0.07]], [0, 0, 0])
    b.box(m, [t, 0.07, t], [0, H - 0.035, 0], { r: 0.012 })
    const s = (t * 0.74) / 8
    for (const i of range(8)) for (const j of range(8)) b.box(['granite', (i + j) % 2 ? '#4a4844' : '#fffaf0'], [s, 0.003, s], [(i - 3.5) * s, H + 0.001, (j - 3.5) * s], { r: 0, cell: 1 })
    if (p.b('pieces')) {
      const prof: Record<string, [number, number][]> = {
        piyon: [[0, 0], [0.4, 0], [0.4, 0.1], [0.18, 0.3], [0.14, 0.75], [0.28, 0.82], [0.24, 1.1], [0, 1.16]],
        kale: [[0, 0], [0.44, 0], [0.4, 0.15], [0.28, 0.3], [0.26, 1], [0.38, 1.1], [0.38, 1.35], [0, 1.3]],
        fil: [[0, 0], [0.42, 0], [0.4, 0.15], [0.16, 0.4], [0.14, 1], [0.3, 1.15], [0.2, 1.5], [0.06, 1.6], [0, 1.68]],
        vezir: [[0, 0], [0.46, 0], [0.42, 0.18], [0.18, 0.45], [0.15, 1.35], [0.34, 1.75], [0.2, 1.7], [0.1, 1.95], [0, 2]],
        sah: [[0, 0], [0.48, 0], [0.44, 0.2], [0.2, 0.45], [0.17, 1.4], [0.32, 1.65], [0.3, 1.85], [0.08, 1.9], [0.08, 2.2], [0, 2.2]],
      }
      const back = ['kale', 'fil', 'fil', 'vezir', 'sah', 'fil', 'fil', 'kale']
      for (const side of [-1, 1]) for (const i of range(8)) for (const [row, kind] of [[3.5, back[i]], [2.5, 'piyon']] as const)
        b.lathe(mats.plastic(side > 0 ? '#ece4d0' : '#27201c'), prof[kind].map(([r, y]) => [r * s, y * s] as [number, number]), [(i - 3.5) * s, H + 0.002, side * row * s], { sides: b.n(20, 7) })
    }
    const pos = [[0, 1], [0, -1], [1, 0], [-1, 0]]
    for (const i of range(p.n('seats'))) {
      const x = pos[i][0] * (t / 2 + 0.3), z = pos[i][1] * (t / 2 + 0.3)
      b.lathe(mats.concrete, [[0, 0], [0.15, 0], [0.09, 0.08], [0.08, 0.38], [0, 0.38]], [x, 0, z])
      b.cyl(m, 0.19, 0.07, [x, 0.42, z], { bevel: 0.016 })
      b.col([0.38, 0.45, 0.38], [x, 0.225, z])
    }
    b.col([t, H, t], [0, H / 2, 0])
  }),
]
