// P10 • Çocuk oyun parkı (17 kalem). Ölçüler metre; EN 1176 tipik aralıklarına uygun oyun modelleri.
import * as THREE from 'three'
import { mats, type Builder, type V3 } from '../engine/builder'
import { proc, R, C, Bo, Tx, type AssetDef, type P } from '../engine/types'
import { V, TAU, range, post, clamp, deck, guard, stair, chute, slidePath, tower, swingSeat, roof } from './common'

const PACK = 'P10 Çocuk oyun parkı'
const frame = C('frame', 'Direk boyası', '#1f5c9e')
const seat = C('seat', 'Oturak / plastik', '#c8372d')

function swingFrame(b: Builder, p: P, width: number, seats: number, baby = false) {
  const H = p.n('height'), m = mats.paint(p.c('frame'))
  const r = 0.045, spread = H * 0.38
  b.tube(m, [[-width / 2 - 0.12, H, 0], [width / 2 + 0.12, H, 0]], 0.057)
  for (const s of [-1, 1]) {
    const x = (s * width) / 2
    for (const z of [-1, 1]) {
      b.tube(m, [[x + s * 0.28, 0, z * spread], [x, H - 0.02, z * 0.02]], r)
      b.flange(m, [x + s * 0.28, 0, z * spread], r)
      b.colBeam([x + s * 0.28, 0, z * spread], [x, H, 0], r * 2)
    }
    // A ayağı bağlantı takviyesi ve üst kelepçe
    b.tube(m, [[x + s * 0.17, H * 0.4, -spread * 0.6], [x + s * 0.17, H * 0.4, spread * 0.6]], 0.024)
    clamp(b, [x, H, 0], 0.057, 'x')
    b.sphere(mats.plastic('#e8b21e'), 0.06, [x + s * 0.13, H, 0], { scale: [0.55, 1, 1] })
  }
  b.col([width + 0.24, 0.12, 0.12], [0, H, 0])
  const slot = width / seats
  range(seats).forEach((i) =>
    swingSeat(b, `salincak_${i + 1}`, -width / 2 + slot * (i + 0.5), H, p.n('seatY'), { baby, seat: mats.rubber(p.c('seat')), phase: i * 1.9, amp: p.n('swing') * (Math.PI / 180) }),
  )
}
const swingParams = (h: number, w: number, seatY: number) => [R('height', 'Kiriş yüksekliği', h, 1.9, 3), R('width', 'Çerçeve genişliği', w, 1.4, 5), R('seatY', 'Oturak kotu', seatY, 0.35, 0.75), R('swing', 'Salınım açısı', 16, 0, 45, 1), frame, seat]

function slideTower(b: Builder, p: P, o: { length: number; color: string }) {
  const H = p.n('height'), m = mats.paint(p.c('frame')), w = p.n('width')
  const s = Math.max(0.8, w + 0.28)
  tower(b, 0, 0, s, H, { post: m, deck: mats.planks, open: ['n', 's'], roof: p.b('roof') ? mats.plastic(p.c('seat')) : undefined, panel: mats.plastic('#e8b21e') })
  stair(b, m, mats.planks, [0, 0, -s / 2 - H * 0.72], [0, H, -s / 2], s - 0.18)
  const path = slidePath([0, H, s / 2], [0, 0, 1], o.length)
  chute(b, mats.plastic(o.color), path, w)
  // tutunma yayı ve kaydırak ayağı
  b.tube(m, [[-w / 2, H, s / 2 + 0.04], [-w / 2, H + 0.72, s / 2 + 0.1], [w / 2, H + 0.72, s / 2 + 0.1], [w / 2, H, s / 2 + 0.04]], 0.022, { bend: 0.18 })
  const e = path(0.86)
  for (const x of [-w * 0.34, w * 0.34]) post(b, m, x, e.z, e.y - 0.02, 0.028)
}

/** Kafes ağ: a(u)→ köşeler arasında yatay ve dikey halatlar */
function netPanel(b: Builder, c00: THREE.Vector3, c10: THREE.Vector3, c01: THREE.Vector3, c11: THREE.Vector3, nu: number, nv: number, color: string) {
  const at = (u: number, v: number) => c00.clone().lerp(c10, u).lerp(c01.clone().lerp(c11, u), v)
  const m = mats.rope
  const rope = ['rope', color] as typeof m
  for (const i of range(nu + 1)) b.tube(rope, range(9).map((k) => { const q = at(i / nu, k / 8); q.y -= Math.sin((k / 8) * Math.PI) * 0.025; return q.toArray() as V3 }), 0.012, { bend: 0.02, sides: b.n(8, 4) })
  for (const j of range(nv + 1)) b.tube(rope, range(9).map((k) => { const q = at(k / 8, j / nv); q.y -= Math.sin((k / 8) * Math.PI) * 0.02; return q.toArray() as V3 }), 0.012, { bend: 0.02, sides: b.n(8, 4) })
  if (b.lod < 2) for (const i of range(nu + 1)) for (const j of range(nv + 1)) b.sphere(mats.plastic('#222629'), 0.025, at(i / nu, j / nv).toArray() as V3)
}

export const P10: AssetDef[] = [
  proc('P10-01', PACK, 'Tekli salıncak', swingParams(2.35, 1.6, 0.48), (b, p) => swingFrame(b, p, p.n('width'), 1)),
  proc('P10-02', PACK, 'Çiftli salıncak', swingParams(2.4, 3.2, 0.48), (b, p) => swingFrame(b, p, p.n('width'), 2)),
  proc('P10-03', PACK, 'Bebek salıncağı', swingParams(2.2, 2.6, 0.55), (b, p) => swingFrame(b, p, p.n('width'), 2, true)),

  proc('P10-04', PACK, 'Düz kaydırak', [R('height', 'Platform kotu', 1.35, 0.9, 2), R('width', 'Tekne genişliği', 0.48, 0.38, 0.8), R('run', 'Kaydırak izi', 2.6, 1.6, 4), Bo('roof', 'Çatı', false), frame, seat, C('chute', 'Tekne rengi', '#e8a21c')], (b, p) =>
    slideTower(b, p, { length: p.n('run'), color: p.c('chute') }),
  ),

  proc('P10-05', PACK, 'Spiral kaydırak', [R('height', 'Platform kotu', 2.1, 1.5, 3), R('turns', 'Dönüş', 1.25, 0.75, 2, 0.05), R('radius', 'Spiral yarıçapı', 0.85, 0.65, 1.3), R('width', 'Tekne genişliği', 0.5, 0.4, 0.7), frame, seat, C('chute', 'Tekne rengi', '#2f8f4e')], (b, p) => {
    const H = p.n('height'), Rr = p.n('radius'), turns = p.n('turns'), m = mats.paint(p.c('frame')), w = p.n('width')
    // merkez direk, spiral onun çevresinde iner
    post(b, m, 0, 0, H + 1.1, 0.085, mats.plastic('#e8b21e'))
    const path = (t: number) => {
      const a = Math.min(t / 0.92, 1) * turns * TAU
      const rad = Rr + Math.max(0, t - 0.92) * 2
      const k = Math.min(1, Math.max(0, (t - 0.06) / 0.86))
      const y = H - (H - 0.3) * (k * k * (3 - 2 * k) * 0.35 + k * 0.65)
      const out = t > 0.92 ? (t - 0.92) * turns * TAU * Rr : 0
      return V(Math.cos(a) * rad - Math.sin(a) * out, y, Math.sin(a) * rad + Math.cos(a) * out)
    }
    chute(b, mats.plastic(p.c('chute')), path, w, 0.22, 110)
    for (const t of [0.22, 0.42, 0.62, 0.82]) {
      const q = path(t)
      b.tube(m, [[0, q.y - 0.16, 0], [q.x, q.y - 0.05, q.z]], 0.03)
      clamp(b, [0, q.y - 0.16, 0], 0.085)
    }
    // üst platform ve merdiven
    const s = 0.9
    tower(b, Rr, -s / 2, s, H, { post: m, deck: mats.planks, open: ['s', 'e'], panel: mats.plastic(p.c('seat')) })
    stair(b, m, mats.planks, [Rr + s / 2 + H * 0.75, 0, -s / 2], [Rr + s / 2, H, -s / 2], s - 0.2)
  }),

  proc('P10-06', PACK, 'Tünel kaydırak', [R('height', 'Platform kotu', 1.8, 1.2, 2.5), R('width', 'Tünel çapı', 0.74, 0.65, 0.9), R('run', 'Kaydırak izi', 3.3, 2.4, 5), Bo('roof', 'Çatı', true), frame, seat, C('chute', 'Tünel rengi', '#d95b1c')], (b, p) => {
    const H = p.n('height'), d = p.n('width'), L = p.n('run'), m = mats.paint(p.c('frame'))
    const s = d + 0.35
    tower(b, 0, 0, s, H, { post: m, deck: mats.planks, open: ['n', 's'], roof: p.b('roof') ? mats.plastic(p.c('seat')) : undefined })
    stair(b, m, mats.planks, [0, 0, -s / 2 - H * 0.7], [0, H, -s / 2], s - 0.2)
    const path = slidePath([0, H, s / 2], [0, 0, 1], L, 0.34)
    chute(b, mats.plastic(p.c('chute')), path, d * 0.86, 0.2)
    // kapalı tünel kabuğu ve flanş halkaları
    const t0 = 0.08, t1 = 0.66
    const center = (t: number) => path(t).add(V(0, d / 2 - 0.02, 0))
    b.surface(mats.plastic(p.c('chute')), (u, v) => {
      const t = t0 + (t1 - t0) * u, c = center(t)
      const dir = center(t + 0.01).sub(center(t - 0.01)).normalize()
      const up = V(1, 0, 0).cross(dir).normalize()
      const a = -0.35 + (Math.PI + 0.7) * v
      return c.addScaledVector(V(1, 0, 0), (Math.cos(a) * d) / 2).addScaledVector(up.y < 0 ? up.negate() : up, (Math.sin(a) * d) / 2)
    }, 36, 22, 0.018)
    for (const k of range(5)) {
      const t = t0 + ((t1 - t0) * k) / 4, dir = path(t + 0.01).sub(path(t - 0.01)).normalize()
      const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), dir)
      const g = new THREE.TorusGeometry(d / 2 + 0.012, 0.022, b.n(10, 5), b.n(48, 12))
      b.add(mats.plastic('#1d4f91'), g, { q, at: center(t).toArray() as V3 })
      if (k % 2 === 0) for (const a of range(8)) { const v = V(Math.cos((a / 8) * TAU) * (d / 2 + 0.035), Math.sin((a / 8) * TAU) * (d / 2 + 0.035), 0).applyQuaternion(q).add(center(t)); b.bolt(v.toArray() as V3, v.clone().sub(center(t)).toArray() as V3, 0.009) }
    }
    const e = path(0.8)
    for (const x of [-d * 0.3, d * 0.3]) post(b, m, x, e.z, e.y - 0.02, 0.032)
  }),

  proc('P10-07', PACK, 'Çok kuleli oyun grubu', [R('height', 'Platform kotu', 1.35, 0.9, 1.8), R('gap', 'Köprü açıklığı', 2.1, 1.5, 3.2), R('tower', 'Kule eni', 1.15, 0.95, 1.5), frame, C('roof', 'Çatı rengi', '#c8372d'), C('panel', 'Panel rengi', '#e8b21e'), C('chute', 'Kaydırak rengi', '#2f8f4e')], (b, p) => {
    const H = p.n('height'), g = p.n('gap'), s = p.n('tower'), m = mats.paint(p.c('frame'))
    const x = (g + s) / 2
    const o = { post: m, deck: mats.planks, panel: mats.plastic(p.c('panel')), roof: mats.plastic(p.c('roof')) }
    tower(b, -x, 0, s, H, { ...o, open: ['e', 's', 'n'] })
    tower(b, x, 0, s, H, { ...o, open: ['w', 's'] })
    tower(b, -x, -s - 1.5, s, H + 0.3, { ...o, open: ['s'], roof: undefined })
    // sallanan köprü: ahşap latalar ve zincir taşıyıcı
    const sag = (t: number) => H - Math.sin(t * Math.PI) * 0.07
    const n = Math.round(g / 0.14)
    for (const i of range(n)) {
      const t = (i + 0.5) / n
      b.box(mats.planks, [g / n - 0.014, 0.038, s - 0.22], [-g / 2 + t * g, sag(t) - 0.02, 0], { r: 0.012 })
      for (const z of [-1, 1]) b.bolt([-g / 2 + t * g, sag(t), z * (s / 2 - 0.17)], [0, 1, 0], 0.008)
    }
    for (const z of [-s / 2 + 0.08, s / 2 - 0.08]) {
      for (const i of range(8)) b.chain([-g / 2 + (i * g) / 8, sag(i / 8) - 0.06, z], [-g / 2 + ((i + 1) * g) / 8, sag((i + 1) / 8) - 0.06, z], 0.05)
      b.tube(m, [[-g / 2, H + 0.75, z], [g / 2, H + 0.75, z]], 0.024)
      netPanel(b, V(-g / 2, H + 0.02, z), V(g / 2, H + 0.02, z), V(-g / 2, H + 0.73, z), V(g / 2, H + 0.73, z), Math.round(g / 0.22), 3, '#b89a68')
    }
    b.col([g, 0.08, s - 0.2], [0, H - 0.07, 0])
    // arka kuleye geçiş
    deck(b, mats.planks, -x, H + 0.15, -(s + 1.5) / 2 - 0.02, s - 0.3, 1.5 - 0.06)
    for (const z of [-1, 1]) guard(b, m, [-x + (z * (s - 0.3)) / 2, H + 0.15, -s / 2], [-x + (z * (s - 0.3)) / 2, H + 0.15, -s / 2 - 1.5], 0.8)
    // iki kaydırak, merdiven ve tırmanma ağı
    chute(b, mats.plastic(p.c('chute')), slidePath([x, H, s / 2], [0, 0, 1], H * 1.9), 0.5)
    b.tube(m, [[x - 0.27, H, s / 2], [x - 0.27, H + 0.7, s / 2 + 0.05], [x + 0.27, H + 0.7, s / 2 + 0.05], [x + 0.27, H, s / 2]], 0.022, { bend: 0.18 })
    chute(b, mats.plastic('#e8a21c'), slidePath([-x - 0.0, H, s / 2], [0, 0, 1], H * 1.7), 0.46)
    stair(b, m, mats.planks, [x + s / 2 + H * 0.75, 0, -0.0], [x + s / 2, H, 0], s - 0.3)
    netPanel(b, V(-x - s / 2 - 0.8, 0.06, -s - 1.5 - s / 2), V(-x - s / 2 - 0.8, 0.06, -s - 1.5 + s / 2), V(-x - s / 2, H + 0.3, -s - 1.5 - s / 2), V(-x - s / 2, H + 0.3, -s - 1.5 + s / 2), 5, 7, '#b89a68')
    b.tube(m, [[-x - s / 2 - 0.8, 0.06, -s - 1.5 - s / 2], [-x - s / 2 - 0.8, 0.06, -s - 1.5 + s / 2]], 0.032)
  }),

  proc('P10-08', PACK, 'Tahterevalli', [R('length', 'Kol boyu', 3, 2, 4), R('pivot', 'Yatak kotu', 0.55, 0.4, 0.75), R('tilt', 'Hareket açısı', 12, 0, 18, 1), frame, seat], (b, p) => {
    const L = p.n('length'), h = p.n('pivot'), m = mats.paint(p.c('frame'))
    for (const z of [-1, 1]) {
      b.tube(m, [[-0.28, 0, z * 0.14], [0, h, z * 0.14], [0.28, 0, z * 0.14]], 0.036, { bend: 0.08 })
      for (const x of [-0.28, 0.28]) b.flange(m, [x, 0, z * 0.14], 0.036)
      b.cyl(mats.galv, 0.065, 0.05, [0, h, z * 0.14])
    }
    b.cyl(mats.steel, 0.022, 0.4, [0, h, 0], { rot: [Math.PI / 2, 0, 0] })
    for (const z of [-0.205, 0.205]) b.bolt([0, h, z], [0, 0, Math.sign(z)], 0.022)
    b.col([0.6, h, 0.34], [0, h / 2, 0])
    const a = b.pivot('tahterevalli_kol', [0, h, 0], { axis: 'z', amp: (p.n('tilt') * Math.PI) / 180, speed: 1.6 })
    a.tube(m, [[-L / 2, 0.08, 0], [L / 2, 0.08, 0]], 0.055)
    a.cyl(m, 0.06, 0.17, [0, 0, 0], { rot: [Math.PI / 2, 0, 0] })
    for (const s of [-1, 1]) {
      const x = s * (L / 2 - 0.2)
      a.box(mats.rubber(p.c('seat')), [0.36, 0.055, 0.25], [x, 0.17, 0], { r: 0.027 })
      a.box(mats.galv, [0.3, 0.015, 0.18], [x, 0.14, 0], { r: 0.005 })
      const hx = x - s * 0.3
      a.tube(m, [[hx, 0.08, -0.04], [hx, 0.44, -0.04], [hx, 0.44, -0.19]], 0.018, { bend: 0.06 })
      a.tube(m, [[hx, 0.08, 0.04], [hx, 0.44, 0.04], [hx, 0.44, 0.19]], 0.018, { bend: 0.06 })
      for (const z of [-0.16, 0.16]) a.tube(mats.blackRubber, [[hx, 0.44, z - 0.045], [hx, 0.44, z + 0.045]], 0.024)
      // darbe tamponu (yarım lastik)
      a.sphere(mats.blackRubber, 0.09, [x, 0.02, 0], { scale: [1, -0.8, 1], half: true })
      a.col([0.36, 0.1, 0.25], [x, 0.17, 0])
    }
    a.col([L, 0.11, 0.11], [0, 0.08, 0])
  }),

  proc('P10-09', PACK, 'Yaylı oyuncak', [R('coils', 'Yay sarımı', 5, 3, 7, 1), R('seatY', 'Oturak kotu', 0.55, 0.4, 0.7), R('rock', 'Sallanma açısı', 8, 0, 15, 1), C('body', 'Gövde rengi', '#e8a21c'), C('accent', 'Yele / eyer', '#8a2f24'), C('spring', 'Yay boyası', '#2b2f33')], (b, p) => {
    const h = p.n('seatY'), top = h - 0.14, n = p.n('coils')
    b.cyl(mats.galv, 0.17, 0.02, [0, 0.01, 0])
    for (const a of range(4)) b.bolt([Math.cos(a * 1.571 + 0.78) * 0.135, 0.022, Math.sin(a * 1.571 + 0.78) * 0.135], [0, 1, 0], 0.012)
    const steps = n * b.n(28, 10)
    b.tube(mats.paint(p.c('spring')), range(steps + 1).map((i) => { const t = i / steps, a = t * n * TAU; return [Math.cos(a) * 0.1, 0.035 + t * (top - 0.035), Math.sin(a) * 0.1] as V3 }), 0.019, { bend: 0 })
    b.col([0.26, top, 0.26], [0, top / 2, 0])
    const g = b.pivot('yayli_govde', [0, top, 0], { axis: 'x', amp: (p.n('rock') * Math.PI) / 180, speed: 4 })
    g.cyl(mats.galv, 0.13, 0.03, [0, 0.015, 0])
    // at silueti: iki HPL levha
    const s = new THREE.Shape()
    s.moveTo(-0.42, 0.05)
    s.bezierCurveTo(-0.5, 0.3, -0.34, 0.36, -0.2, 0.28)
    s.bezierCurveTo(-0.05, 0.2, 0.08, 0.24, 0.16, 0.38)
    s.bezierCurveTo(0.2, 0.55, 0.26, 0.64, 0.33, 0.68)
    s.lineTo(0.36, 0.79); s.lineTo(0.42, 0.68)
    s.bezierCurveTo(0.55, 0.62, 0.64, 0.46, 0.6, 0.42)
    s.bezierCurveTo(0.54, 0.38, 0.48, 0.46, 0.42, 0.44)
    s.bezierCurveTo(0.38, 0.3, 0.44, 0.16, 0.34, 0.06)
    s.bezierCurveTo(0.2, -0.01, -0.26, -0.01, -0.42, 0.05)
    for (const z of [-0.075, 0.057]) {
      const e = new THREE.ExtrudeGeometry(s, { depth: 0.018, bevelEnabled: g.lod < 2, bevelSize: 0.006, bevelThickness: 0.005, bevelSegments: 2, curveSegments: g.n(20, 5) })
      e.rotateY(-Math.PI / 2)
      g.add(mats.plastic(p.c('body')), e, { at: [-z, 0, 0] })
      g.sphere(mats.plastic('#15181a'), 0.022, [z < 0 ? 0.078 : -0.078, 0.57, 0.38])
    }
    g.box(mats.plastic(p.c('accent')), [0.2, 0.045, 0.32], [0, h - top + 0.14, -0.03], { r: 0.02 })
    g.tube(mats.galv, [[-0.23, 0.48, 0.24], [0.23, 0.48, 0.24]], 0.016)
    for (const x of [-0.2, 0.2]) g.tube(mats.blackRubber, [[x - 0.045, 0.48, 0.24], [x + 0.045, 0.48, 0.24]], 0.023)
    g.tube(mats.galv, [[-0.2, 0.1, 0.16], [0.2, 0.1, 0.16]], 0.016)
    for (const x of [-0.17, 0.17]) g.tube(mats.blackRubber, [[x - 0.04, 0.1, 0.16], [x + 0.04, 0.1, 0.16]], 0.024)
    g.col([0.22, 0.7, 0.9], [0, 0.4, 0.05])
  }),

  proc('P10-10', PACK, 'Döner platform', [R('diameter', 'Çap', 1.8, 1.2, 2.6), R('handles', 'Tutunma sayısı', 6, 3, 10, 1), R('speed', 'Dönüş hızı', 0.7, 0, 2, 0.05), frame, C('deck', 'Döşeme boyası', '#a83228')], (b, p) => {
    const Rr = p.n('diameter') / 2, n = p.n('handles'), m = mats.paint(p.c('frame'))
    b.cyl(mats.concrete, 0.3, 0.05, [0, 0.025, 0])
    b.cyl(mats.galv, 0.075, 0.2, [0, 0.11, 0])
    const d = b.pivot('doner_tabla', [0, 0.18, 0], { axis: 'y', speed: p.n('speed') })
    d.cyl(mats.paint(p.c('deck')), Rr, 0.04, [0, 0, 0], { bevel: 0.012 })
    d.ring(mats.galv, Rr, 0.025, [0, 0, 0])
    // baklava sac kabartmaları
    if (d.lod === 0) for (let x = -Rr; x < Rr; x += 0.09) for (let z = -Rr; z < Rr; z += 0.09) {
      const ox = x + (Math.round(z / 0.09) % 2) * 0.045
      if (Math.hypot(ox, z) < Rr - 0.07 && Math.hypot(ox, z) > 0.2) d.box(mats.paint(p.c('deck')), [0.045, 0.004, 0.009], [ox, 0.022, z], { r: 0.002, rot: [0, (Math.round(x / 0.09) % 2 ? 1 : -1) * 0.7, 0], cell: 1 })
    }
    d.lathe(m, [[0, 0], [0.14, 0], [0.09, 0.08], [0.045, 0.14], [0.045, 0.74], [0, 0.74]], [0, 0.02, 0])
    d.ring(mats.steel, 0.25, 0.019, [0, 0.76, 0])
    for (const i of range(3)) d.rod(mats.galv, [0, 0.74, 0], [Math.cos((i * TAU) / 3) * 0.25, 0.76, Math.sin((i * TAU) / 3) * 0.25], 0.012)
    for (const i of range(n)) {
      const a = (i * TAU) / n, c = Math.cos(a), s = Math.sin(a)
      d.tube(m, [[c * (Rr - 0.09), 0.02, s * (Rr - 0.09)], [c * (Rr - 0.09), 0.72, s * (Rr - 0.09)], [c * 0.06, 0.6, s * 0.06]], 0.019, { bend: 0.16 })
      d.bolt([c * (Rr - 0.16), 0.024, s * (Rr - 0.16)])
    }
    for (const i of range(8)) { const a = (i * TAU) / 8; d.col([Rr, 0.05, Rr * 0.77], [(Math.cos(a) * Rr) / 2, 0, (Math.sin(a) * Rr) / 2], [0, -a, 0]) }
  }),

  proc('P10-11', PACK, 'Tırmanma ağı', [R('height', 'Direk yüksekliği', 2.8, 1.8, 4.5), R('radius', 'Taban yarıçapı', 1.9, 1.2, 3), R('rings', 'Halat halkası', 6, 3, 9, 1), R('spokes', 'Radyal halat', 16, 8, 24, 4), frame, C('rope', 'Halat rengi', '#b5342c')], (b, p) => {
    const H = p.n('height'), Rr = p.n('radius'), rings = p.n('rings'), n = p.n('spokes'), m = mats.paint(p.c('frame'))
    const rope = ['rope', p.c('rope')] as ['rope', string]
    post(b, m, 0, 0, H, 0.07, mats.plastic('#e8b21e'))
    const at = (i: number, t: number): V3 => { const a = (i * TAU) / n, r = Rr * (1 - t) + 0.08; return [Math.cos(a) * r, 0.18 + t * (H - 0.35) - Math.sin(t * Math.PI) * 0.06, Math.sin(a) * r] }
    for (const i of range(n)) b.tube(rope, range(rings + 2).map((k) => at(i, k / (rings + 1))), 0.013, { bend: 0.03, sides: b.n(8, 4) })
    for (let k = 1; k <= rings; k++) {
      b.tube(rope, range(n).map((i) => at(i, k / (rings + 1))), 0.012, { closed: true, bend: 0.025, sides: b.n(8, 4) })
      if (b.lod < 2) for (const i of range(n)) b.sphere(mats.plastic('#222629'), 0.027, at(i, k / (rings + 1)))
    }
    b.ring(mats.galv, 0.12, 0.018, [0, H - 0.17, 0])
    for (const i of range(4)) {
      const a = (i * TAU) / 4, x = Math.cos(a) * (Rr + 0.08), z = Math.sin(a) * (Rr + 0.08)
      post(b, m, x, z, 0.24, 0.05)
    }
    b.tube(m, range(n).map((i) => at(i, 0)), 0.026, { closed: true, bend: 0.1 })
    for (const i of range(8)) { const a = (i * TAU) / 8; b.colBeam([Math.cos(a) * Rr, 0.18, Math.sin(a) * Rr], [0, H - 0.2, 0], 0.4) }
  }),

  proc('P10-12', PACK, 'Tırmanma duvarı', [R('width', 'Genişlik', 2, 1, 4), R('height', 'Yükseklik', 2.2, 1.4, 3), R('lean', 'Eğim', 10, 0, 25, 1), R('holds', 'Tutamak sayısı', 40, 10, 90, 1), frame, C('panel', 'Panel boyası', '#7a8c3a')], (b, p) => {
    const W = p.n('width'), H = p.n('height'), a = (p.n('lean') * Math.PI) / 180, m = mats.paint(p.c('frame'))
    const pt = (x: number, t: number, off = 0): V3 => [x, 0.1 + t * H * Math.cos(a) + off * Math.sin(a), -t * H * Math.sin(a) + off * Math.cos(a)]
    for (const k of range(Math.round(H / 0.2))) {
      const t = (k + 0.5) / Math.round(H / 0.2)
      b.box(mats.paint(p.c('panel')), [W, H / Math.round(H / 0.2) - 0.007, 0.03], pt(0, t), { r: 0.006, rot: [-a, 0, 0] })
      for (const s of [-1, 1]) b.bolt(pt(s * (W / 2 - 0.05), t, 0.016), [0, 0, 1], 0.009)
    }
    for (const s of [-1, 1]) {
      const x = s * (W / 2 + 0.04)
      b.tube(m, [pt(x, -0.05), pt(x, 1.04)], 0.045)
      b.flange(m, [x, 0, 0], 0.045)
      b.tube(m, [pt(x, 0.9, -0.05), [x, 0, -H * 0.62]], 0.035)
      b.flange(m, [x, 0, -H * 0.62], 0.035)
    }
    b.tube(m, [pt(-W / 2 - 0.04, 1.04), pt(W / 2 + 0.04, 1.04)], 0.03)
    const colors = ['#e8b21e', '#c8372d', '#1f5c9e', '#d95b1c', '#ece7da']
    const n = p.n('holds')
    const cols = Math.max(3, Math.round(Math.sqrt((n * W) / H))), rows = Math.ceil(n / cols)
    for (const i of range(n)) {
      const x = -W / 2 + ((i % cols) + 0.25 + b.rand() * 0.5) * (W / cols)
      const t = (Math.floor(i / cols) + 0.25 + b.rand() * 0.5) / rows
      const r = 0.04 + b.rand() * 0.028
      const g = new THREE.IcosahedronGeometry(r, b.lod ? 0 : 2)
      const q = g.attributes.position
      for (let k = 0; k < q.count; k++) { const v = V(q.getX(k), q.getY(k), q.getZ(k)); const f = 1 + Math.sin(v.x * 90 + i) * Math.cos(v.y * 80) * 0.25; q.setXYZ(k, v.x * f * 1.35, v.y * f * 0.8, Math.max(-0.008, v.z * f * 0.7)) }
      g.computeVertexNormals()
      b.add(mats.plastic(colors[i % colors.length]), g, { at: pt(x, t, 0.022), rot: [-a, 0, b.rand() * 3] })
      b.bolt(pt(x, t, 0.022 + r * 0.7), [0, 0, 1], 0.008)
    }
    b.colBeam(pt(0, 0), pt(0, 1), 0.06)
    b.col([W, H, 0.08], pt(0, 0.5), [-a, 0, 0])
  }),

  proc('P10-13', PACK, 'Ahşap macera parkuru', [R('beam', 'Denge kalası', 2.6, 1.5, 4), R('steps', 'Kütük sayısı', 6, 3, 10, 1), R('planks', 'Köprü lata sayısı', 9, 5, 14, 1), C('frame', 'Bağlantı boyası', '#3c4a3a')], (b, p) => {
    const m = mats.paint(p.c('frame'))
    const log = (x: number, z: number, h: number, r: number) => {
      b.cyl(mats.bark, r, h, [x, h / 2, z], { bevel: 0.012 })
      b.cyl(mats.wood, r * 0.93, 0.012, [x, h + 0.004, z])
      for (const k of [0.35, 0.62]) b.ring(mats.darkwood, r * k, 0.0025, [x, h + 0.011, z])
      b.col([r * 2, h, r * 2], [x, h / 2, z])
    }
    // atlama kütükleri
    for (const i of range(p.n('steps'))) log(-3 + i * 0.48, Math.sin(i * 1.7) * 0.28, 0.18 + (i % 3) * 0.09, 0.12 + b.rand() * 0.02)
    // denge kalası
    const x0 = -3 + p.n('steps') * 0.48 + 0.2, L = p.n('beam')
    for (const x of [x0 + 0.1, x0 + L - 0.1]) { log(x, -0.16, 0.42, 0.075); log(x, 0.16, 0.42, 0.075); b.tube(m, [[x, 0.33, -0.2], [x, 0.33, 0.2]], 0.022) }
    b.tube(mats.wood, [[x0, 0.4, 0], [x0 + L, 0.4, 0]], 0.085, { bend: 0 })
    b.col([L, 0.17, 0.17], [x0 + L / 2, 0.4, 0])
    // halatlı sallanan köprü
    const bx = x0 + L + 0.5, n = p.n('planks'), W = n * 0.2
    for (const x of [bx - 0.12, bx + W + 0.12]) for (const z of [-0.5, 0.5]) { log(x, z, 1.35, 0.075); clamp(b, [x, 1.22, z], 0.075) }
    const sag = (t: number) => 0.46 - Math.sin(t * Math.PI) * 0.09
    for (const i of range(n)) b.box(mats.planks, [0.16, 0.05, 0.86], [bx + (i + 0.5) * 0.2, sag((i + 0.5) / n), 0], { r: 0.014 })
    for (const z of [-0.43, 0.43]) {
      b.tube(mats.rope, range(9).map((i) => [bx - 0.1 + (i * (W + 0.2)) / 8, sag(i / 8) - 0.02, z] as V3), 0.022, { bend: 0.03 })
      const top = (t: number): V3 => [bx - 0.1 + t * (W + 0.2), 1.18 - Math.sin(t * Math.PI) * 0.16, z * 1.16]
      b.tube(mats.rope, range(9).map((i) => top(i / 8)), 0.026, { bend: 0.03 })
      for (let i = 1; i < 7; i++) b.tube(mats.rope, [top(i / 7), [bx - 0.1 + (i / 7) * (W + 0.2), sag(i / 7) - 0.02, z]], 0.012, { bend: 0 })
    }
    b.col([W, 0.08, 0.86], [bx + W / 2, sag(0.5), 0])
  }),

  proc('P10-14', PACK, 'Kum havuzu', [R('width', 'Genişlik', 2.6, 1.4, 5), R('depth', 'Derinlik', 2.2, 1.4, 5), R('edge', 'Kenar yüksekliği', 0.28, 0.15, 0.45), R('fill', 'Kum doluluğu', 0.65, 0.3, 0.9), Bo('toys', 'Oyuncaklar', true), C('cap', 'Oturma kenarı', '#a8743f')], (b, p) => {
    const W = p.n('width'), D = p.n('depth'), h = p.n('edge'), sandY = h * p.n('fill')
    for (const [len, x, z, rot] of [[W, 0, -D / 2, 0], [W, 0, D / 2, 0], [D, -W / 2, 0, Math.PI / 2], [D, W / 2, 0, Math.PI / 2]] as const) {
      for (const k of range(2)) b.box(mats.planks, [len + 0.08, h / 2 - 0.008, 0.08], [x, h / 4 + (k * h) / 2, z], { r: 0.012, rot: [0, rot, 0] })
      b.box(['wood', p.c('cap')], [len + 0.22, 0.04, 0.2], [x, h + 0.02, z], { r: 0.015, rot: [0, rot, 0] })
      b.col([len + 0.2, h + 0.04, 0.18], [x, (h + 0.04) / 2, z], [0, rot, 0])
      for (const t of [-0.4, 0, 0.4]) { const dx = rot ? 0 : t * len, dz = rot ? t * len : 0; b.bolt([x + dx, h + 0.042, z + dz], [0, 1, 0], 0.012) }
    }
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(mats.galv, [0.12, 0.008, 0.12], [(x * W) / 2, h + 0.045, (z * D) / 2], { r: 0.003 })
    const noise = (u: number, v: number) => Math.sin(u * 17 + Math.sin(v * 9) * 2) * Math.sin(v * 13 + u * 5) * 0.018 + Math.sin(u * 41) * Math.sin(v * 37) * 0.006
    b.surface(mats.sand, (u, v) => {
      const edge = Math.min(u, 1 - u, v, 1 - v)
      return V((u - 0.5) * (W - 0.07), sandY + noise(u, v) * Math.min(1, edge * 12) + Math.exp(-((u - 0.3) ** 2 + (v - 0.35) ** 2) * 60) * 0.09, (0.5 - v) * (D - 0.07))
    }, 60, 50, 0.002)
    b.col([W, sandY, D], [0, sandY / 2, 0])
    if (p.b('toys')) {
      const y = sandY + 0.02
      b.lathe(mats.plastic('#c8372d'), [[0, 0], [0.075, 0], [0.105, 0.17], [0.115, 0.175], [0.108, 0.18], [0.095, 0.17], [0.068, 0.012], [0, 0.012]], [0.35, y, 0.25])
      b.ring(mats.plastic('#e8b21e'), 0.1, 0.006, [0.35, y + 0.17, 0.25], { rot: [0, 0.4, 0], arc: Math.PI })
      b.sphere(mats.plastic('#1f5c9e'), 0.075, [-0.25, y + 0.005, 0.3], { scale: [1, 0.35, 1.3], half: false })
      b.tube(mats.plastic('#2f8f4e'), [[-0.25, y + 0.015, 0.38], [-0.05, y + 0.06, 0.55]], 0.014)
    }
  }),

  proc('P10-15', PACK, 'Kauçuk zemin karoları', [R('cols', 'Karo sütun', 8, 2, 20, 1), R('rows', 'Karo sıra', 8, 2, 20, 1), R('tile', 'Karo boyu', 0.5, 0.4, 1), R('thick', 'Kalınlık', 0.045, 0.025, 0.08, 0.005), C('a', 'Ana renk', '#a9473a'), C('c', 'İkinci renk', '#3e6b4a'), R('pattern', 'Desen (0 düz, 1 dama, 2 ada)', 2, 0, 2, 1)], (b, p) => {
    const nx = p.n('cols'), nz = p.n('rows'), t = p.n('tile'), h = p.n('thick'), mode = p.n('pattern')
    for (const i of range(nx)) for (const j of range(nz)) {
      const x = (i - (nx - 1) / 2) * t, z = (j - (nz - 1) / 2) * t
      const island = Math.hypot(x / (nx * t), z / (nz * t)) < 0.27
      const second = mode === 1 ? (i + j) % 2 === 1 : mode === 2 ? island : false
      b.box(mats.rubber(second ? p.c('c') : p.c('a')), [t - 0.004, h, t - 0.004], [x, h / 2, z], { r: 0.009, cell: 1, tint: 0.93 + b.rand() * 0.12 })
    }
    b.col([nx * t, h, nz * t], [0, h / 2, 0])
  }),

  proc('P10-16', PACK, 'Park çiti', [R('length', 'Panel boyu', 2, 1.2, 3), R('height', 'Yükseklik', 0.95, 0.7, 1.4), R('panels', 'Panel sayısı', 3, 1, 10, 1), C('frame', 'Taşıyıcı', '#1f5c9e'), C('c1', 'Dikme rengi 1', '#c8372d'), C('c2', 'Dikme rengi 2', '#e8b21e'), C('c3', 'Dikme rengi 3', '#2f8f4e')], (b, p) => {
    const L = p.n('length'), H = p.n('height'), n = p.n('panels'), m = mats.paint(p.c('frame'))
    const x0 = (-n * L) / 2
    for (const i of range(n + 1)) post(b, m, x0 + i * L, 0, H + 0.06, 0.032, mats.plastic('#222629'))
    const pick = [p.c('c1'), p.c('c2'), p.c('c3')]
    for (const i of range(n)) {
      const a = x0 + i * L + 0.05, c = a + L - 0.1
      for (const y of [0.16, H - 0.14]) {
        b.tube(m, [[a - 0.02, y, 0], [c + 0.02, y, 0]], 0.019)
        for (const x of [a, c]) b.bolt([x, y, 0.022], [0, 0, 1], 0.009)
      }
      const k = Math.floor((L - 0.1) / 0.13)
      for (const j of range(k)) {
        const x = a + ((j + 0.5) * (c - a)) / k
        const top = H - 0.04 + Math.sin(((j + 0.5) / k) * Math.PI) * 0.08
        b.tube(mats.paint(pick[j % 3]), [[x, 0.06, 0.025], [x, top, 0.025]], 0.0125, { bend: 0 })
        b.sphere(mats.paint(pick[j % 3]), 0.022, [x, top + 0.012, 0.025])
      }
      b.col([L, H, 0.07], [x0 + (i + 0.5) * L, H / 2, 0])
    }
  }),

  proc('P10-17', PACK, 'Kurallar panosu', [R('width', 'Levha eni', 0.9, 0.6, 1.4), R('height', 'Levha boyu', 1.1, 0.7, 1.4), R('base', 'Alt kenar kotu', 0.75, 0.5, 1.2), Tx('title', 'Başlık', 'ÇOCUK OYUN ALANI'), Tx('age', 'Yaş aralığı', '3 – 12 YAŞ'), frame], (b, p) => {
    const W = p.n('width'), H = p.n('height'), y = p.n('base'), m = mats.paint(p.c('frame'))
    for (const s of [-1, 1]) post(b, m, s * (W / 2 + 0.05), 0, y + H + 0.12, 0.035, mats.plastic('#e8b21e'))
    b.box(mats.paint('#d9dde0'), [W + 0.04, H + 0.04, 0.03], [0, y + H / 2, 0], { r: 0.008 })
    const lines = [p.s('title'), p.s('age'), 'Küçük çocuklar yetişkin gözetiminde oynamalıdır.', 'Islak veya aşırı sıcak yüzeyde kullanmayınız.', 'Salıncağın önünden ve arkasından geçmeyiniz.', 'Kaydırağa ters yönden tırmanmayınız.', 'Evcil hayvan ve bisiklet giremez.', 'Acil durum: 112', 'Örnek levha — oyun modeli']
    b.sign(lines, W, H, [0, y + H / 2, 0.017])
    b.sign(lines.slice(0, 2), W, H * 0.4, [0, y + H / 2, -0.017], { rot: [0, Math.PI, 0] })
    for (const x of [-1, 1]) for (const yy of [0.04, H - 0.04]) b.bolt([x * (W / 2 - 0.035), y + yy, 0.02], [0, 0, 1], 0.01)
    b.col([W + 0.1, H, 0.06], [0, y + H / 2, 0])
  }),
]
export { roof }
