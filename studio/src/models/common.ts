// Paylaşılan modüller: kule, merdiven, kaydırak teknesi, salıncak, korkuluk, çatı.
import * as THREE from 'three'
import { mats, type Builder, type M, type V3 } from '../engine/builder'

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
export const TAU = Math.PI * 2
export const range = (n: number) => Array.from({ length: n }, (_, i) => i)

/** Gömülü ayaklı direk: kep, taban flanşı ve çarpışma */
export function post(b: Builder, m: M, x: number, z: number, h: number, r: number, cap?: M) {
  b.tube(m, [[x, 0, z], [x, h, z]], r, { bend: 0 })
  b.flange(m, [x, 0, z], r)
  if (cap) b.lathe(cap, [[0, 0], [r * 1.18, 0], [r * 1.18, r * 0.4], [r * 0.9, r * 0.9], [r * 0.45, r * 1.25], [0, r * 1.35]], [x, h - r * 0.2, z])
  b.col([r * 2, h, r * 2], [x, h / 2, z])
}

/** Boru kelepçesi: iki civatalı bilezik */
export function clamp(b: Builder, at: V3, r: number, axis: 'x' | 'y' | 'z' = 'y') {
  const rot: V3 = axis === 'y' ? [0, 0, 0] : axis === 'x' ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0]
  b.cyl(mats.galv, r * 1.24, 0.07, at, { rot })
  if (axis === 'y') for (const s of [-1, 1]) b.bolt([at[0] + s * r * 1.24, at[1], at[2]], [s, 0, 0], 0.01)
  else for (const s of [-1, 1]) b.bolt([at[0], at[1] + s * r * 1.24, at[2]], [0, s, 0], 0.01)
}

/** Lamine ahşap döşeme (x genişlik, z derinlik), üst yüzeyi y kotunda */
export function deck(b: Builder, m: M, cx: number, y: number, cz: number, w: number, d: number, board = 0.12) {
  const n = Math.max(1, Math.round(d / board))
  const bw = d / n
  for (const i of range(n)) {
    const z = cz - d / 2 + bw * (i + 0.5)
    b.box(m, [w, 0.035, bw - 0.008], [cx, y - 0.0175, z], { r: 0.007 })
    for (const s of [-1, 1]) b.bolt([cx + s * (w / 2 - 0.05), y, z], [0, 1, 0], 0.007)
  }
  for (const s of [-1, 0, 1]) b.box(mats.galv, [0.05, 0.05, d - 0.02], [cx + s * (w / 2 - 0.08), y - 0.06, cz], { r: 0.008 })
  b.col([w, 0.1, d], [cx, y - 0.05, cz])
}

/** Dikmeli güvenlik korkuluğu; a→b taban noktaları */
export function guard(b: Builder, m: M, a: V3, c: V3, h = 0.85, infill: 'bars' | 'panel' = 'bars', panel: M = mats.plastic('#e8b21e')) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...c)
  const d = B.clone().sub(A), len = d.length(), dir = d.clone().normalize()
  const at = (t: number, y: number) => A.clone().addScaledVector(dir, t * len).add(V(0, y, 0)).toArray() as V3
  b.tube(m, [at(0, h), at(1, h)], 0.022)
  b.tube(m, [at(0, 0.09), at(1, 0.09)], 0.017)
  const yaw = Math.atan2(-dir.z, dir.x)
  if (infill === 'panel') {
    b.box(panel, [len - 0.06, h - 0.2, 0.019], at(0.5, h / 2 + 0.02), { r: 0.009, rot: [0, yaw, 0] })
    // oyma lumboz: koyu halka
    const c0 = at(0.5, h * 0.55)
    b.ring(mats.plastic('#1d4f91'), Math.min(0.17, len * 0.2), 0.022, c0, { rot: [0, yaw, 0] })
    for (const t of [0.07, 0.93]) for (const y of [0.18, h - 0.16]) b.bolt(at(t, y), [-dir.z, 0, dir.x], 0.011)
  } else {
    const n = Math.max(1, Math.round(len / 0.11))
    for (let i = 1; i < n; i++) b.rod(m, at(i / n, 0.09), at(i / n, h), 0.0095)
  }
  b.colBeam(at(0, h / 2), at(1, h / 2), 0.05)
  const mid = at(0.5, h / 2)
  b.col([len, h, 0.05], mid, [0, yaw, 0])
}

/** Basamaklı merdiven: alt (a) → üst (c), genişlik w; tırabzanlı */
export function stair(b: Builder, rail: M, step: M, a: V3, c: V3, w = 0.55) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...c)
  const d = B.clone().sub(A)
  const flat = V(d.x, 0, d.z).normalize()
  const side = V(-flat.z, 0, flat.x)
  const yaw = Math.atan2(flat.x, flat.z)
  const n = Math.max(2, Math.round(d.y / 0.2))
  for (const s of [-1, 1]) {
    const off = side.clone().multiplyScalar((s * w) / 2)
    const p0 = A.clone().add(off), p1 = B.clone().add(off)
    b.tube(rail, [p0.toArray() as V3, p1.toArray() as V3], 0.028)
    const up = V(0, 0.72, 0)
    b.tube(rail, [p0.clone().addScaledVector(d, 0.08).toArray() as V3, p0.clone().addScaledVector(d, 0.08).add(up).toArray() as V3, p1.clone().add(up).toArray() as V3, p1.toArray() as V3], 0.019, { bend: 0.14 })
    b.flange(rail, [p0.x, 0, p0.z], 0.028)
  }
  for (let i = 1; i <= n; i++) {
    const p = A.clone().addScaledVector(d, i / (n + 0.35))
    b.box(step, [w - 0.04, 0.035, 0.17], p.toArray() as V3, { r: 0.012, rot: [0, yaw, 0] })
    for (const k of range(3)) b.box(mats.blackRubber, [w - 0.1, 0.005, 0.012], [p.x + flat.x * (k - 1) * 0.045, p.y + 0.019, p.z + flat.z * (k - 1) * 0.045], { r: 0.001, rot: [0, yaw, 0] })
  }
  b.colBeam(a, c, w)
}

/** Kaydırak teknesi: merkez çizgisi f(t), genişlik ve yan duvar */
export function chute(b: Builder, m: M, f: (t: number) => THREE.Vector3, w: number, wall = 0.16, seg = 48) {
  const side = (t: number) => {
    const a = f(Math.max(0, t - 0.01)), c = f(Math.min(1, t + 0.01))
    const dir = c.sub(a)
    return V(-dir.z, 0, dir.x).normalize()
  }
  b.surface(
    m,
    (u, v) => {
      const p = f(u), s = side(u)
      const k = v * 2 - 1
      const y = Math.pow(Math.abs(k), 5) * wall
      return p.addScaledVector(s, (k * w) / 2 * (1 + 0.08 * Math.pow(Math.abs(k), 5))).add(V(0, y, 0))
    },
    seg, 22, 0.012,
  )
  for (const i of range(8)) {
    const a = f(i / 8), c = f((i + 1) / 8)
    b.colBeam(a.toArray() as V3, c.toArray() as V3, w * 0.8)
  }
}

/** Düz kaydırak yörüngesi: tepe düzlüğü, eğim, yatay çıkış */
export function slidePath(top: V3, runDir: V3, length: number, endY = 0.28) {
  const T = new THREE.Vector3(...top), D = new THREE.Vector3(...runDir).normalize()
  const curve = new THREE.CatmullRomCurve3(
    [[0, T.y], [0.09, T.y - 0.015], [0.2, T.y - 0.11 * (T.y - endY)], [0.72, endY + 0.14 * (T.y - endY)], [0.88, endY + 0.01], [1, endY]].map(
      ([t, y]) => V(T.x + D.x * t * length, y, T.z + D.z * t * length),
    ), false, 'centripetal')
  return (t: number) => curve.getPoint(t)
}

/** Piramit çatı (rotasyon kalıp) ve tepe topuzu */
export function roof(b: Builder, m: M, cx: number, y: number, cz: number, w: number, h: number) {
  for (const i of range(4)) {
    const a = (i * Math.PI) / 2
    const rot = (x: number, yy: number, z: number) => V(cx + x * Math.cos(a) + z * Math.sin(a), yy, cz - x * Math.sin(a) + z * Math.cos(a))
    b.surface(m, (u, v) => {
      const half = (w / 2) * (1 - v * 0.94)
      return rot((u * 2 - 1) * half, y + v * h - Math.sin(v * Math.PI) * h * 0.08, half)
    }, 14, 10, 0.016)
    b.tube(mats.plastic('#1d4f91'), [rot(w / 2, y, w / 2).toArray() as V3, rot(w * 0.03, y + h, w * 0.03).toArray() as V3], 0.022)
  }
  b.sphere(mats.plastic('#e8b21e'), 0.07, [cx, y + h + 0.05, cz])
}

/** Dört direkli oyun kulesi */
export function tower(b: Builder, cx: number, cz: number, size: number, floor: number, o: { post: M; deck: M; roof?: M; open?: ('n' | 's' | 'e' | 'w')[]; panel?: M }) {
  const h = floor + (o.roof ? 1.55 : 0.95)
  const s = size / 2
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    post(b, o.post, cx + x * s, cz + z * s, h, 0.048, o.roof ? undefined : mats.plastic('#e8b21e'))
    clamp(b, [cx + x * s, floor - 0.08, cz + z * s], 0.048)
  }
  deck(b, o.deck, cx, floor, cz, size - 0.06, size - 0.06)
  const sides: Record<string, [V3, V3]> = {
    n: [[cx - s, floor, cz - s], [cx + s, floor, cz - s]],
    s: [[cx - s, floor, cz + s], [cx + s, floor, cz + s]],
    w: [[cx - s, floor, cz - s], [cx - s, floor, cz + s]],
    e: [[cx + s, floor, cz - s], [cx + s, floor, cz + s]],
  }
  for (const [k, [a, c]] of Object.entries(sides)) {
    if (o.open?.includes(k as 'n')) {
      // açık kenarda tutunma barı
      b.tube(o.post, [[a[0], floor + 1.02, a[2]], [c[0], floor + 1.02, c[2]]], 0.02)
    } else guard(b, o.post, a, c, 0.85, 'panel', o.panel)
  }
  if (o.roof) roof(b, o.roof, cx, h - 0.02, cz, size + 0.35, 0.6)
}

/** Zincirli salıncak: pivot üst kirişte, oturak aşağıda */
export function swingSeat(b: Builder, name: string, x: number, beamY: number, seatY: number, o: { baby?: boolean; seat: M; phase: number; amp: number }) {
  const drop = beamY - seatY
  const half = o.baby ? 0.19 : 0.23
  // rulmanlı askı yatakları sabit gövdede
  for (const s of [-1, 1]) {
    const hx = x + s * half
    b.cyl(mats.galv, 0.062, 0.05, [hx, beamY - 0.015, 0], { rot: [0, 0, Math.PI / 2] })
    b.box(mats.galv, [0.04, 0.09, 0.05], [hx, beamY - 0.085, 0], { r: 0.008 })
    b.bolt([hx, beamY + 0.05, 0], [0, 1, 0], 0.012)
  }
  const p = b.pivot(name, [x, beamY - 0.12, 0], { axis: 'x', amp: o.amp, speed: 2.1, phase: o.phase })
  const y = -drop + 0.12
  for (const s of [-1, 1]) {
    const cx = s * half
    p.ring(mats.galv, 0.022, 0.006, [cx, 0, 0], { rot: [0, Math.PI / 2, 0] })
    if (o.baby) {
      p.chain([cx, -0.02, 0], [cx, y + 0.5, 0])
      p.chain([cx, y + 0.5, 0], [s * 0.18, y + 0.24, 0.13])
      p.chain([cx, y + 0.5, 0], [s * 0.18, y + 0.24, -0.13])
    } else {
      p.chain([cx, -0.02, 0], [cx, y + 0.06, 0])
      p.ring(mats.galv, 0.026, 0.007, [cx, y + 0.04, 0], { rot: [0, Math.PI / 2, 0] })
      // zincir kılıfı (el hizası)
      p.tube(mats.plastic('#1d4f91'), [[cx, y + 0.35, 0], [cx, y + 0.75, 0]], 0.022, { bend: 0 })
    }
  }
  if (o.baby) {
    p.box(o.seat, [0.38, 0.05, 0.28], [0, y, 0], { r: 0.024 })
    for (const z of [-0.14, 0.14]) p.box(o.seat, [0.4, 0.22, 0.035], [0, y + 0.13, z], { r: 0.017 })
    for (const s of [-1, 1]) p.box(o.seat, [0.035, 0.22, 0.3], [s * 0.19, y + 0.13, 0], { r: 0.017 })
    p.tube(mats.galv, [[-0.18, y + 0.24, 0.13], [0.18, y + 0.24, 0.13], [0.18, y + 0.24, -0.13], [-0.18, y + 0.24, -0.13]], 0.012, { closed: true, bend: 0.05 })
    p.box(o.seat, [0.08, 0.2, 0.025], [0, y + 0.11, 0.13], { r: 0.012 })
  } else {
    p.box(o.seat, [0.5, 0.045, 0.19], [0, y, 0], { r: 0.022 })
    p.box(mats.galv, [0.47, 0.008, 0.05], [0, y - 0.025, 0], { r: 0.002 })
    for (const s of [-1, 1]) p.bolt([s * half, y + 0.024, 0], [0, 1, 0], 0.012)
  }
  p.col([0.5, 0.08, 0.2], [0, y, 0])
}
