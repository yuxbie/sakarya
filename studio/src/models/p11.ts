// P11 • Açık hava sporu (13 kalem).
import * as THREE from 'three'
import { mats, type Builder, type V3 } from '../engine/builder'
import { proc, R, C, Bo, Tx, type AssetDef } from '../engine/types'
import { V, TAU, range, post, clamp } from './common'

const PACK = 'P11 Açık hava sporu'
const frame = C('frame', 'Gövde boyası', '#2f7d46')
const accent = C('accent', 'İkinci boya', '#e8b21e')
const grip = (b: Builder, a: V3, c: V3, r = 0.022) => b.tube(mats.blackRubber, [a, c], r, { bend: 0 })

/** Saha zemini ve çizgiler (x uzun eksen) */
function court(b: Builder, L: number, W: number, color: string, margin: number) {
  b.box(mats.rubber(color), [L + margin * 2, 0.02, W + margin * 2], [0, 0.01, 0], { r: 0.003, cell: 1 })
  b.col([L + margin * 2, 0.02, W + margin * 2], [0, 0.01, 0])
}
const line = (b: Builder, x: number, z: number, w: number, d: number, y = 0.0215) => b.box(mats.flat('#f2f0ea'), [w, 0.002, d], [x, y, z], { r: 0, cell: 1.5 })
const rectLines = (b: Builder, x: number, z: number, L: number, W: number, t = 0.06, y?: number) => {
  line(b, x, z - W / 2, L + t, t, y); line(b, x, z + W / 2, L + t, t, y); line(b, x - L / 2, z, t, W, y); line(b, x + L / 2, z, t, W, y)
}
const arcLine = (b: Builder, cx: number, cz: number, r: number, a0: number, a1: number, t = 0.06, y = 0.022) => {
  const n = Math.max(4, Math.round((Math.abs(a1 - a0) * r) / (b.lod === 2 ? 1 : 0.22)))
  for (const i of range(n)) {
    const a = a0 + ((i + 0.5) / n) * (a1 - a0)
    b.box(mats.flat('#f2f0ea'), [t, 0.002, (Math.abs(a1 - a0) * r) / n + 0.005], [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r], { r: 0, rot: [0, -a, 0], cell: 3 })
  }
}

/** Nizami kale: 3×2 varsayılan, ağlı. yönü +x'e bakar */
function goal(b: Builder, x: number, dir: number, w: number, h: number, depth: number, color = '#f1f1ee') {
  const m = mats.paint(color)
  for (const s of [-1, 1]) {
    const z = (s * w) / 2
    b.tube(m, [[x, 0, z], [x, h, z], [x - dir * depth * 0.5, h, z], [x - dir * depth, 0, z]], 0.045, { bend: 0.12 })
    b.flange(m, [x, 0, z], 0.045)
    b.col([0.09, h, 0.09], [x, h / 2, z])
    b.net([[x, 0, z], [x - dir * depth, 0, z], [x - dir * depth * 0.5, h, z], [x, h, z]], { cell: 0.11 })
  }
  b.tube(m, [[x, h, -w / 2], [x, h, w / 2]], 0.048)
  b.tube(m, [[x - dir * depth, 0.04, -w / 2], [x - dir * depth, 0.04, w / 2]], 0.032)
  b.tube(m, [[x - dir * depth * 0.5, h, -w / 2], [x - dir * depth * 0.5, h, w / 2]], 0.032)
  b.net([[x - dir * depth, 0, -w / 2], [x - dir * depth, 0, w / 2], [x - dir * depth * 0.5, h, w / 2], [x - dir * depth * 0.5, h, -w / 2]], { cell: 0.11 })
  b.net([[x - dir * depth * 0.5, h, -w / 2], [x - dir * depth * 0.5, h, w / 2], [x, h, w / 2], [x, h, -w / 2]], { cell: 0.11 })
  b.col([0.05, h, w], [x - dir * depth * 0.75, h / 2, 0])
}

/** Tel örgü hattı: direk, üst-alt boru, gergi teli ve baklava göz */
function fence(b: Builder, a: [number, number], c: [number, number], h: number, color: string, span = 2.5) {
  const m = mats.paint(color)
  const len = Math.hypot(c[0] - a[0], c[1] - a[1])
  const n = Math.max(1, Math.round(len / span))
  const at = (t: number, y: number): V3 => [a[0] + (c[0] - a[0]) * t, y, a[1] + (c[1] - a[1]) * t]
  for (const i of range(n + 1)) post(b, m, at(i / n, 0)[0], at(i / n, 0)[2], h + 0.08, 0.035, mats.plastic('#222629'))
  b.tube(m, [at(0, h), at(1, h)], 0.022)
  b.tube(mats.galv, [at(0, 0.08), at(1, 0.08)], 0.005)
  b.tube(mats.galv, [at(0, h / 2), at(1, h / 2)], 0.004)
  for (const i of range(n)) b.net([at(i / n, 0.07), at((i + 1) / n, 0.07), at((i + 1) / n, h), at(i / n, h)], { cell: 0.065, color: '#b9c0bd', wire: 0.0042, diamond: true })
  const mid = at(0.5, h / 2)
  b.col([len, h, 0.07], mid, [0, -Math.atan2(c[1] - a[1], c[0] - a[0]), 0])
}

function lightPole(b: Builder, x: number, z: number, H: number, heads: number, yaw: number, on: boolean) {
  const m = mats.galv
  b.cyl(mats.concrete, 0.28, 0.18, [x, 0.09, z])
  b.tube(m, [[x, 0.18, z], [x, H, z]], 0.11, { bend: 0, radiusEnd: 0.065, sides: b.n(12, 6) })
  b.flange(m, [x, 0.18, z], 0.11)
  b.box(mats.paint('#6a7075'), [0.14, 0.35, 0.05], [x, 0.9, z + 0.11])
  b.col([0.22, H, 0.22], [x, H / 2, z])
  const q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw)
  const off = (lx: number, ly: number, lz: number) => V(lx, ly, lz).applyQuaternion(q).add(V(x, H, z)).toArray() as V3
  const w = heads * 0.5
  b.tube(m, [off(-w / 2, 0, 0), off(w / 2, 0, 0)], 0.04)
  for (const i of range(heads)) {
    const lx = -w / 2 + (i + 0.5) * 0.5
    const tilt = q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), 0.6))
    b.box(mats.black, [0.4, 0.3, 0.09], off(lx, 0.16, 0.05), { r: 0.02, q: tilt })
    b.box(on ? ['light', '#fff4d6'] : ['glass', '#c8d4da'], [0.35, 0.25, 0.012], V(0, -0.0, 0.052).applyQuaternion(tilt).add(V(...off(lx, 0.16, 0.05))).toArray() as V3, { r: 0.003, q: tilt })
    for (const k of range(6)) b.box(mats.black, [0.36, 0.01, 0.05], V(0, -0.125 + k * 0.05, -0.065).applyQuaternion(tilt).add(V(...off(lx, 0.16, 0.05))).toArray() as V3, { r: 0.002, q: tilt })
    b.tube(m, [off(lx, 0, 0), off(lx, 0.1, 0.02)], 0.018)
  }
}

export const P11: AssetDef[] = [
  proc('P11-01', PACK, 'Belediye spor aletleri', [R('kind', 'Alet (0 yürüyüş, 1 kayak, 2 göğüs pres, 3 çevirme çarkı, 4 bel döndürme)', 0, 0, 4, 1), R('swing', 'Hareket açısı', 18, 0, 35, 1), frame, accent, Bo('plate', 'Kullanım levhası')], (b, p) => {
    const k = p.n('kind'), m = mats.paint(p.c('frame')), y = mats.paint(p.c('accent')), amp = (p.n('swing') * Math.PI) / 180
    b.cyl(mats.concrete, 0.42, 0.03, [0, 0.015, 0])
    const names = ['YÜRÜYÜŞ ALETİ', 'KAYAK ALETİ', 'GÖĞÜS PRES', 'OMUZ ÇARKI', 'BEL DÖNDÜRME']
    const head = (h: number) => { b.cyl(y, 0.082, 0.05, [0, h + 0.025, 0]); b.sphere(y, 0.07, [0, h + 0.05, 0], { half: true }) }
    if (p.b('plate')) {
      b.box(mats.paint('#e8e6de'), [0.2, 0.25, 0.012], [0, 0.82, 0.08], { r: 0.004 })
      b.sign([names[k], 'Isınmadan kullanmayın', '10-15 dakika', '14 yaş altı yetişkinle'], 0.19, 0.24, [0, 0.82, 0.0875])
    }
    if (k === 0 || k === 1) {
      const H = 1.3
      post(b, m, 0, 0, H, 0.07); head(H)
      for (const s of [-1, 1]) {
        b.tube(m, [[0, 0.55, 0], [s * 0.36, 0.55, 0]], 0.04)
        b.tube(m, [[0, 1.05, 0], [s * 0.18, 1.08, 0], [s * 0.3, 1.16, -0.1]], 0.026)
        grip(b, [s * 0.27, 1.14, -0.07], [s * 0.31, 1.17, -0.12], 0.031)
        const leg = b.pivot(`pedal_${s > 0 ? 'sag' : 'sol'}`, [s * 0.27, 0.9, 0], { axis: 'x', amp, speed: 2.4, phase: s > 0 ? 0 : Math.PI })
        leg.cyl(mats.galv, 0.045, 0.14, [0, 0, 0], { rot: [0, 0, Math.PI / 2] })
        leg.bolt([s * 0.075, 0, 0], [s, 0, 0], 0.018)
        leg.tube(y, [[0, 0, 0], [s * 0.05, -0.15, 0], [s * 0.05, -0.75, 0]], 0.028)
        leg.box(mats.paint('#3a4044'), [0.15, 0.025, 0.34], [s * 0.09, -0.75, 0], { r: 0.01 })
        for (const e of [-1, 1]) leg.box(mats.paint('#3a4044'), [0.15, 0.035, 0.014], [s * 0.09, -0.73, e * 0.165])
        for (const j of range(7)) leg.box(mats.blackRubber, [0.13, 0.005, 0.015], [s * 0.09, -0.735, -0.12 + j * 0.04], { r: 0.001 })
        if (k === 1) {
          const arm = b.pivot(`kol_${s > 0 ? 'sag' : 'sol'}`, [s * 0.13, 1.18, 0], { axis: 'x', amp: amp * 0.8, speed: 2.4, phase: s > 0 ? Math.PI : 0 })
          arm.tube(y, [[0, -0.45, 0], [s * 0.04, 0, 0], [s * 0.2, 0.38, 0]], 0.022)
          grip(arm, [s * 0.18, 0.32, 0], [s * 0.22, 0.44, 0], 0.029)
        }
      }
    } else if (k === 2) {
      post(b, m, 0, -0.32, 1.85, 0.07)
      b.tube(m, [[0, 0.03, -0.32], [0, 0.03, 0.55], [0, 0.4, 0.4]], 0.045)
      b.box(mats.plastic(p.c('frame')), [0.34, 0.05, 0.32], [0, 0.45, 0.27], { r: 0.02 })
      b.box(mats.plastic(p.c('frame')), [0.3, 0.46, 0.05], [0, 0.79, 0.06], { r: 0.022, rot: [-0.12, 0, 0] })
      b.tube(m, [[0, 0.45, 0.27], [0, 0.45, -0.05], [0, 0.85, -0.32]], 0.035)
      const arm = b.pivot('pres_kolu', [0, 1.75, -0.32], { axis: 'x', amp: amp * 0.6, speed: 1.6 })
      arm.cyl(mats.galv, 0.05, 0.3, [0, 0, 0], { rot: [0, 0, Math.PI / 2] })
      for (const s of [-1, 1]) {
        arm.tube(y, [[s * 0.12, 0, 0], [s * 0.34, -0.15, 0.28], [s * 0.36, -0.78, 0.46]], 0.028, { bend: 0.15 })
        grip(arm, [s * 0.36, -0.68, 0.43], [s * 0.36, -0.86, 0.48], 0.032)
      }
      b.col([0.4, 0.9, 0.5], [0, 0.45, 0.15])
    } else if (k === 3) {
      const H = 1.6
      post(b, m, 0, 0, H, 0.075); head(H)
      for (const [s, h] of [[-1, 1.35], [1, 1.05]] as const) {
        b.tube(m, [[0, h, 0], [s * 0.12, h, 0.16]], 0.035)
        const wheel = b.pivot(`cark_${s > 0 ? 'sag' : 'sol'}`, [s * 0.16, h, 0.22], { axis: 'z', speed: s * 1.4 })
        wheel.ring(y, 0.27, 0.021, [0, 0, 0], { rot: [0, 0, 0] })
        for (const j of range(3)) { const a = (j * TAU) / 3; wheel.rod(y, [0, 0, 0], [Math.cos(a) * 0.27, Math.sin(a) * 0.27, 0], 0.017); grip(wheel, [Math.cos(a) * 0.27, Math.sin(a) * 0.27, 0.005], [Math.cos(a) * 0.27, Math.sin(a) * 0.27, 0.11], 0.024) }
        wheel.cyl(mats.galv, 0.055, 0.1, [0, 0, -0.01], { rot: [Math.PI / 2, 0, 0] })
        wheel.bolt([0, 0, 0.045], [0, 0, 1], 0.02)
      }
    } else {
      post(b, m, 0, 0, 1.25, 0.065); head(1.25)
      b.ring(y, 0.3, 0.022, [0, 1.16, 0])
      for (const j of range(3)) {
        const a = (j * TAU) / 3, c = Math.cos(a), s = Math.sin(a)
        b.rod(m, [0, 1.14, 0], [c * 0.3, 1.16, s * 0.3], 0.018)
        b.tube(m, [[0, 0.1, 0], [c * 0.55, 0.1, s * 0.55]], 0.035)
        const disc = b.pivot(`tabla_${j}`, [c * 0.55, 0.15, s * 0.55], { axis: 'y', amp: amp * 2, speed: 2, phase: j * 2 })
        disc.cyl(mats.paint(p.c('accent')), 0.17, 0.035, [0, 0, 0], { bevel: 0.012 })
        for (const q of range(5)) disc.box(mats.blackRubber, [Math.sqrt(0.17 ** 2 - (q - 2) ** 2 * 0.0025) * 1.7, 0.006, 0.022], [0, 0.019, (q - 2) * 0.05], { r: 0.002 })
        b.cyl(mats.galv, 0.05, 0.06, [c * 0.55, 0.105, s * 0.55])
        b.col([0.34, 0.17, 0.34], [c * 0.55, 0.085, s * 0.55])
      }
    }
  }),

  proc('P11-02', PACK, 'Barfiks', [R('stations', 'İstasyon', 3, 1, 5, 1), R('width', 'Bar boyu', 1.2, 0.9, 1.8), R('low', 'En alçak bar', 1.8, 1.2, 2.2), R('step', 'Kademe farkı', 0.25, 0, 0.4), frame], (b, p) => {
    const n = p.n('stations'), w = p.n('width'), m = mats.paint(p.c('frame'))
    const x0 = (-n * w) / 2
    for (const i of range(n + 1)) {
      const h = p.n('low') + Math.min(i, n - 1) * p.n('step')
      post(b, m, x0 + i * w, 0, h + 0.12, 0.057, mats.plastic('#222629'))
    }
    for (const i of range(n)) {
      const h = p.n('low') + i * p.n('step'), x = x0 + i * w
      b.tube(mats.steel, [[x, h, 0], [x + w, h, 0]], 0.017)
      for (const e of [x + 0.07, x + w - 0.07]) clamp(b, [e, h, 0], 0.022, 'x')
      b.col([w, 0.05, 0.05], [x + w / 2, h, 0])
    }
  }),

  proc('P11-03', PACK, 'Paralel bar', [R('length', 'Bar boyu', 2, 1.2, 3.5), R('gap', 'Bar aralığı', 0.52, 0.42, 0.65), R('height', 'Yükseklik', 1.25, 0.8, 1.6), frame], (b, p) => {
    const L = p.n('length'), g = p.n('gap'), H = p.n('height'), m = mats.paint(p.c('frame'))
    for (const s of [-1, 1]) {
      const z = (s * g) / 2
      for (const x of [-L / 2 + 0.2, L / 2 - 0.2]) { post(b, m, x, z, H - 0.04, 0.045); b.cyl(mats.galv, 0.052, 0.06, [x, H - 0.04, z]) }
      b.tube(mats.steel, [[-L / 2, H - 0.1, z], [-L / 2, H, z], [L / 2, H, z], [L / 2, H - 0.1, z]], 0.024, { bend: 0.09 })
      b.col([L, 0.06, 0.06], [0, H, z])
    }
  }),

  proc('P11-04', PACK, 'Basketbol potası', [R('rim', 'Çember kotu', 3.05, 2.4, 3.05), R('reach', 'Kol uzunluğu', 1.2, 0.6, 1.8), Bo('netOn', 'File'), C('frame', 'Direk boyası', '#1f3f6e')], (b, p) => {
    const H = p.n('rim'), e = p.n('reach'), m = mats.paint(p.c('frame'))
    b.box(mats.concrete, [0.7, 0.12, 0.7], [0, 0.06, -e], { r: 0.02 })
    b.tube(m, [[0, 0.1, -e], [0, H - 0.2, -e], [0, H + 0.3, -0.35]], 0.085, { bend: 0.45 })
    b.flange(m, [0, 0.12, -e], 0.085)
    b.tube(m, [[0, H - 0.5, -e], [0, H + 0.02, -0.42]], 0.035)
    b.box(mats.blackRubber, [0.24, 1.6, 0.24], [0, 0.95, -e], { r: 0.08 })
    // cam pano, çerçeve, hedef karesi
    const bw = 1.8, bh = 1.05, by = H + 0.38, bz = -0.3
    b.box(mats.glass, [bw, bh, 0.018], [0, by, bz], { r: 0.004 })
    for (const s of [-1, 1]) { b.box(mats.galv, [bw + 0.06, 0.05, 0.05], [0, by + (s * bh) / 2, bz]); b.box(mats.galv, [0.05, bh, 0.05], [(s * bw) / 2, by, bz]) }
    const white = mats.flat('#f4f4f0')
    for (const s of [-1, 1]) b.box(white, [0.59, 0.05, 0.004], [0, H + 0.24 + s * 0.2, bz + 0.012], { r: 0 })
    for (const s of [-1, 1]) b.box(white, [0.05, 0.45, 0.004], [s * 0.27, H + 0.24, bz + 0.012], { r: 0 })
    b.tube(m, [[-0.4, H + 0.1, bz - 0.05], [0, H + 0.3, -0.35], [0.4, H + 0.1, bz - 0.05]], 0.03)
    const or = mats.paint('#e0561c'), cz = bz + 0.375
    b.ring(or, 0.229, 0.01, [0, H, cz])
    b.box(or, [0.14, 0.06, 0.16], [0, H - 0.01, bz + 0.08])
    for (const x of [-0.045, 0.045]) b.bolt([x, H + 0.024, bz + 0.04], [0, 1, 0], 0.012)
    if (p.b('netOn')) for (const i of range(12)) {
      const at = (k: number, t: number): V3 => { const a = ((k + t * 0.5) * TAU) / 12, r = 0.225 - t * 0.085; return [Math.cos(a) * r, H - t * 0.4, cz + Math.sin(a) * r] }
      for (const s of [1, -1]) b.tube(['rope', '#eeeae0'], range(5).map((j) => at(i, (j / 4) * s * s)).map((_, j) => { const t = j / 4, a = ((i + s * t * 1.5) * TAU) / 12, r = 0.225 - t * 0.085; return [Math.cos(a) * r, H - t * 0.4, cz + Math.sin(a) * r] as V3 }), 0.003, { bend: 0, sides: 4, caps: false })
    }
    b.col([0.25, H, 0.25], [0, H / 2, -e]); b.col([bw, bh, 0.06], [0, by, bz])
    for (const i of range(8)) { const a = (i * TAU) / 8; b.col([0.19, 0.025, 0.025], [Math.sin(a) * 0.229, H, cz + Math.cos(a) * 0.229], [0, a, 0]) }
  }),

  proc('P11-05', PACK, 'Futbol kalesi', [R('width', 'İç genişlik', 3, 2, 7.32), R('height', 'İç yükseklik', 2, 1.2, 2.44), R('depth', 'File derinliği', 1.2, 0.6, 2.2), C('frame', 'Direk boyası', '#f1f1ee')], (b, p) => goal(b, 0, 1, p.n('width'), p.n('height'), p.n('depth'), p.c('frame'))),

  proc('P11-06', PACK, 'Voleybol filesi', [R('width', 'File eni', 9.5, 6, 10), R('height', 'Üst bant kotu', 2.43, 2, 2.6), frame], (b, p) => {
    const w = p.n('width'), H = p.n('height'), m = mats.paint(p.c('frame'))
    for (const s of [-1, 1]) {
      const x = s * (w / 2 + 0.35)
      post(b, m, x, 0, H + 0.12, 0.05, mats.plastic('#222629'))
      b.box(mats.fabric('#1f4d91'), [0.16, 1.6, 0.16], [x, 0.85, 0], { r: 0.07 })
      b.tube(mats.steel, [[x, H, 0], [(s * w) / 2, H, 0]], 0.004)
      b.tube(mats.steel, [[x, H - 1, 0], [(s * w) / 2, H - 1, 0]], 0.004)
      b.box(mats.flat('#d42b2b'), [0.014, 1.8, 0.014], [s * (w / 2 - 0.05), H - 0.1, 0.015], { r: 0.004 })
      for (const k of range(8)) b.box(mats.flat('#f2f0ea'), [0.017, 0.1, 0.017], [s * (w / 2 - 0.05), H - 0.9 + k * 0.22, 0.015], { r: 0.004 })
      b.cyl(mats.galv, 0.075, 0.08, [x + s * 0.07, 1.1, 0], { rot: [0, 0, Math.PI / 2] })
    }
    b.net([[-w / 2, H - 1, 0], [w / 2, H - 1, 0], [w / 2, H, 0], [-w / 2, H, 0]], { cell: 0.1, color: '#25282b', wire: 0.004 })
    for (const y of [H, H - 1]) b.box(mats.fabric('#f2f0ea'), [w, y === H ? 0.07 : 0.045, 0.012], [0, y, 0], { r: 0.003, cell: 0.5 })
    b.col([w, 1, 0.03], [0, H - 0.5, 0])
  }),

  proc('P11-07', PACK, 'Tenis kortu', [C('surface', 'Zemin', '#b0533a'), C('frame', 'Direk boyası', '#1f3a2c'), Bo('fenceOn', 'Çevre teli'), R('fenceH', 'Tel yüksekliği', 3, 2, 4)], (b, p) => {
    const L = 23.77, W = 10.97
    court(b, L, W, p.c('surface'), 3)
    rectLines(b, 0, 0, L, W, 0.06)
    for (const s of [-1, 1]) { line(b, 0, s * 4.115, L, 0.05); line(b, s * 6.4, 0, 0.05, 8.23); line(b, (s * L) / 2 - s * 0.06, 0, 0.12, 0.05) }
    line(b, 0, 0, 12.8, 0.05)
    const m = mats.paint(p.c('frame'))
    for (const s of [-1, 1]) post(b, m, 0, s * (W / 2 + 0.9), 1.1, 0.045, mats.plastic('#222629'))
    const half = W / 2 + 0.9
    for (const s of [-1, 1]) b.net([[0, 0.05, 0], [0, 0.05, s * half], [0, 1.06, s * half], [0, 0.91, 0]], { cell: 0.05, color: '#1c1e20', wire: 0.003 })
    for (const s of [-1, 1]) b.tube(mats.fabric('#f2f0ea'), [[0, 1.07, s * half], [0, 0.92, 0]], 0.022)
    b.box(mats.fabric('#f2f0ea'), [0.012, 0.9, 0.05], [0, 0.46, 0])
    b.col([0.05, 1, half * 2], [0, 0.5, 0])
    if (p.b('fenceOn')) {
      const x = L / 2 + 3, z = W / 2 + 3
      fence(b, [-x, -z], [x, -z], p.n('fenceH'), p.c('frame')); fence(b, [-x, -z], [-x, z], p.n('fenceH'), p.c('frame')); fence(b, [x, -z], [x, z], p.n('fenceH'), p.c('frame'))
    }
  }),

  proc('P11-08', PACK, 'Halı saha', [R('length', 'Boy', 30, 20, 45, 1), R('width', 'En', 18, 12, 28, 1), R('fenceH', 'Tel yüksekliği', 4, 2.5, 6), Bo('lights', 'Projektör direkleri'), Bo('lit', 'Projektörler açık', false), C('grass', 'Çim tonu', '#3f7a34'), C('frame', 'Direk boyası', '#1f3a2c')], (b, p) => {
    const L = p.n('length'), W = p.n('width'), h = p.n('fenceH')
    const stripes = 10
    for (const i of range(stripes)) {
      const c = new THREE.Color(p.c('grass')).multiplyScalar(i % 2 ? 1 : 0.86)
      b.box(mats.rubber('#' + c.getHexString()), [(L + 2) / stripes, 0.025, W + 2], [-(L + 2) / 2 + ((i + 0.5) * (L + 2)) / stripes, 0.0125, 0], { r: 0, cell: 1 })
    }
    b.col([L + 2, 0.025, W + 2], [0, 0.012, 0])
    const y = 0.027
    rectLines(b, 0, 0, L, W, 0.08, y)
    line(b, 0, 0, 0.08, W, y)
    arcLine(b, 0, 0, 3, 0, TAU, 0.08, y)
    for (const s of [-1, 1]) {
      arcLine(b, (s * L) / 2, 0, 5, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? (3 * Math.PI) / 2 : Math.PI / 2, 0.08, y)
      line(b, s * (L / 2 - 7), 0, 0.2, 0.2, y)
      goal(b, (s * L) / 2, -s, 3, 2, 1)
    }
    const x = L / 2 + 1.15, z = W / 2 + 1.15
    fence(b, [-x, -z], [x, -z], h, p.c('frame')); fence(b, [x, -z], [x, z], h, p.c('frame')); fence(b, [-x, -z], [-x, z], h, p.c('frame'))
    fence(b, [-x, z], [-1, z], h, p.c('frame')); fence(b, [1, z], [x, z], h, p.c('frame'))
    if (p.b('lights')) for (const sx of [-1, 1]) for (const sz of [-1, 1]) lightPole(b, sx * (x + 0.5), sz * (z + 0.5), 8, 3, Math.atan2(-sx, -sz), p.b('lit'))
  }),

  proc('P11-09', PACK, 'Tel örgü', [R('length', 'Hat boyu', 7.5, 2.5, 30, 0.5), R('height', 'Yükseklik', 2, 1, 6, 0.1), R('span', 'Direk aralığı', 2.5, 1.5, 3), C('frame', 'Direk boyası', '#33503c')], (b, p) =>
    fence(b, [-p.n('length') / 2, 0], [p.n('length') / 2, 0], p.n('height'), p.c('frame'), p.n('span')),
  ),

  proc('P11-10', PACK, 'Tribün', [R('rows', 'Sıra', 4, 2, 8, 1), R('length', 'Boy', 6, 3, 14), R('rise', 'Basamak yüksekliği', 0.3, 0.22, 0.45), C('seat', 'Koltuk rengi', '#c8372d'), Bo('seats', 'Tekil koltuk')], (b, p) => {
    const n = p.n('rows'), L = p.n('length'), r = p.n('rise'), D = 0.72, m = mats.galv
    const frames = Math.ceil(L / 2) + 1
    for (const i of range(frames)) {
      const x = -L / 2 + (i * L) / (frames - 1)
      for (const k of range(n)) { b.tube(m, [[x, 0, -k * D], [x, (k + 1) * r, -k * D]], 0.032, { bend: 0 }); b.cyl(m, 0.07, 0.012, [x, 0.006, -k * D]) }
      b.tube(m, [[x, r, 0], [x, n * r, -(n - 1) * D]], 0.03)
      b.tube(m, [[x, 0.08, 0], [x, 0.08, -(n - 1) * D]], 0.025)
      b.tube(m, [[x, n * r, -(n - 1) * D - 0.2], [x, n * r + 1.1, -(n - 1) * D - 0.2]], 0.028)
    }
    for (const k of range(n)) {
      const y = (k + 1) * r, z = -k * D
      for (const q of range(3)) b.box(m, [L + 0.1, 0.03, 0.105], [0, y, z + 0.28 - q * 0.115], { r: 0.008 })
      b.box(m, [L, 0.08, 0.04], [0, y - 0.05, z], { r: 0.008 })
      b.col([L, 0.06, D], [0, y - 0.03, z])
      if (p.b('seats')) {
        const c = Math.floor(L / 0.52)
        for (const i of range(c)) {
          const x = -((c - 1) * 0.52) / 2 + i * 0.52
          b.box(mats.plastic(p.c('seat')), [0.42, 0.05, 0.34], [x, y + 0.08, z - 0.02], { r: 0.022 })
          b.box(mats.plastic(p.c('seat')), [0.4, 0.24, 0.04], [x, y + 0.22, z - 0.2], { r: 0.018, rot: [-0.18, 0, 0] })
          b.box(mats.black, [0.09, 0.07, 0.2], [x, y + 0.04, z - 0.04])
        }
      } else b.box(mats.planks, [L, 0.05, 0.3], [0, y + 0.14, z - 0.05], { r: 0.015 })
    }
    for (const y of [0.55, 1.08]) b.tube(m, [[-L / 2, n * r + y, -(n - 1) * D - 0.2], [L / 2, n * r + y, -(n - 1) * D - 0.2]], 0.026)
    b.col([L, 1.1, 0.06], [0, n * r + 0.55, -(n - 1) * D - 0.2])
  }),

  proc('P11-11', PACK, 'Projektör direği', [R('height', 'Direk yüksekliği', 8, 4, 16), R('heads', 'Armatür sayısı', 3, 1, 6, 1), Bo('lit', 'Açık', true)], (b, p) => lightPole(b, 0, 0, p.n('height'), p.n('heads'), 0, p.b('lit'))),

  proc('P11-12', PACK, 'Koşu parkuru', [R('straight', 'Düzlük boyu', 20, 8, 84, 1), R('radius', 'İç viraj yarıçapı', 8, 4, 36, 0.5), R('lanes', 'Kulvar sayısı', 3, 1, 8, 1), R('lane', 'Kulvar eni', 1.22, 0.9, 1.25), C('track', 'Tartan rengi', '#a8452f'), C('field', 'İç alan', '#48803a')], (b, p) => {
    const S = p.n('straight'), r0 = p.n('radius'), n = p.n('lanes'), w = p.n('lane')
    const path = (u: number, r: number) => {
      const P = 2 * S + TAU * r, d = u * P
      if (d < S) return V(-S / 2 + d, 0, r)
      if (d < S + Math.PI * r) { const a = Math.PI / 2 - (d - S) / r; return V(S / 2 + Math.cos(a) * r, 0, Math.sin(a) * r) }
      if (d < 2 * S + Math.PI * r) return V(S / 2 - (d - S - Math.PI * r), 0, -r)
      const a = -Math.PI / 2 - (d - 2 * S - Math.PI * r) / r
      return V(-S / 2 + Math.cos(a) * r, 0, Math.sin(a) * r)
    }
    const strip = (m: [('rubber' | 'flat'), string], ra: number, rb: number, y: number, seg = 240) =>
      b.surface(m, (u, v) => path(u, ra).lerp(path(u, rb), v).add(V(0, y, 0)), seg, 1, 0.004)
    strip(mats.rubber(p.c('track')) as ['rubber', string], r0, r0 + n * w, 0.018)
    for (const i of range(n + 1)) strip(['flat', '#f2f0ea'], r0 + i * w - 0.025, r0 + i * w + 0.025, 0.023)
    strip(['flat', '#d8d5cc'], r0 - 0.14, r0 - 0.03, 0.05)
    b.box(mats.rubber(p.c('field')), [S, 0.014, r0 * 2 - 0.3], [0, 0.007, 0], { r: 0, cell: 2 })
    for (const s of [-1, 1]) b.surface(mats.rubber(p.c('field')), (u, v) => { const a = -Math.PI / 2 + u * Math.PI, r = Math.max(0.01, v) * (r0 - 0.15); return V(s * (S / 2 + Math.cos(a) * r), 0.007, s * Math.sin(a) * r) }, 48, 2, 0.002)
    line(b, S / 2 - 1, r0 + (n * w) / 2, 0.06, n * w, 0.025)
    for (const i of range(n)) b.sign([String(i + 1)], 0.5, 0.7, [S / 2 - 1.6, 0.027, r0 + (i + 0.5) * w], { rot: [-Math.PI / 2, 0, -Math.PI / 2], bg: p.c('track'), fg: '#ffffff' })
    b.col([S + 2 * (r0 + n * w), 0.03, 2 * (r0 + n * w)], [0, 0.01, 0])
  }),

  proc('P11-13', PACK, 'Masa tenisi (beton)', [R('height', 'Tabla kotu', 0.76, 0.7, 0.8), C('top', 'Tabla rengi', '#1f6a52'), Bo('paddles', 'Raket ve top'), Tx('mark', 'Damga', 'SAKARYA')], (b, p) => {
    const H = p.n('height'), m = mats.paint(p.c('top'))
    b.box(m, [2.74, 0.065, 1.525], [0, H - 0.033, 0], { r: 0.012 })
    const y = H + 0.001
    rectLines(b, 0, 0, 2.71, 1.495, 0.022, y); line(b, 0, 0, 2.71, 0.006, y)
    for (const x of [-0.85, 0.85]) {
      b.box(mats.concrete, [0.16, H - 0.065, 0.9], [x, (H - 0.065) / 2, 0], { r: 0.025 })
      b.box(mats.concrete, [0.42, 0.06, 1.05], [x, 0.03, 0], { r: 0.015 })
    }
    b.net([[0, H, -0.84], [0, H, 0.84], [0, H + 0.1525, 0.84], [0, H + 0.1525, -0.84]], { cell: 0.018, color: '#cfd3d5', wire: 0.0022 })
    b.tube(mats.galv, [[0, H, -0.85], [0, H + 0.158, -0.85], [0, H + 0.158, 0.85], [0, H, 0.85]], 0.007, { bend: 0.02 })
    b.sign([p.s('mark')], 0.4, 0.09, [0.85 + 0.081, H * 0.6, 0], { rot: [0, Math.PI / 2, 0], bg: '#c9c6bc', fg: '#4a4844' })
    if (p.b('paddles')) {
      for (const s of [-1, 1]) {
        b.cyl(mats.rubber(s > 0 ? '#b8232a' : '#1c1e20'), 0.078, 0.012, [s * 1.05, H + 0.008, s * 0.3])
        b.box(mats.wood, [0.11, 0.022, 0.03], [s * 1.17, H + 0.012, s * 0.3], { r: 0.008 })
      }
      b.sphere(mats.plastic('#f4f1e8'), 0.02, [0.5, H + 0.021, -0.2])
    }
    b.col([2.74, 0.07, 1.525], [0, H - 0.035, 0]); for (const x of [-0.85, 0.85]) b.col([0.16, H, 0.9], [x, H / 2, 0])
  }),
]
