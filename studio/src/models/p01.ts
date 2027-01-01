// P01 • İlk atölyedeki 11 modelin sıfırdan yeniden üretimi.
import * as THREE from 'three'
import { mats, type Builder, type M, type V3 } from '../engine/builder'
import { proc, R, C, Bo, Tx, type AssetDef } from '../engine/types'
import { V, TAU, range, post } from './common'

const PACK = 'P01 Atölye (yenilendi)'
const castIron = (c: string): M => ['paint', c]

/** Döküm ızgara: çerçeve + çıtalar, altında karanlık kanal */
export function grate(b: Builder, cx: number, y: number, cz: number, w: number, d: number, bars: number) {
  const iron = castIron('#2b2e30')
  b.box(mats.flat('#050505'), [w - 0.02, 0.004, d - 0.02], [cx, y - 0.028, cz], { r: 0 })
  for (const s of [-1, 1]) {
    b.box(iron, [0.028, 0.032, d], [cx + s * (w / 2 - 0.014), y - 0.014, cz], { r: 0.003 })
    b.box(iron, [w - 0.056, 0.032, 0.028], [cx, y - 0.014, cz + s * (d / 2 - 0.014)], { r: 0.003 })
  }
  for (const i of range(bars)) {
    const z = cz - d / 2 + 0.028 + ((i + 0.5) * (d - 0.056)) / bars
    b.box(iron, [w - 0.056, 0.026, ((d - 0.056) / bars) * 0.52], [cx, y - 0.014, z], { r: 0.005 })
  }
  b.box(iron, [0.014, 0.024, d - 0.056], [cx, y - 0.016, cz], { r: 0.003 })
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.bolt([cx + x * (w / 2 - 0.014), y + 0.002, cz + z * (d / 2 - 0.014)], [0, 1, 0], 0.008)
}

/** Doğramalı pencere: duvar boşluğu içinde, +Z yönüne bakar. (x, y alt kot, z duvar yüzü) */
function window3d(b: Builder, x: number, y: number, z: number, w: number, h: number, o: { frame: M; shutter: number; curtain: string; door?: boolean }) {
  const depth = 0.16, f = 0.065
  // içerisi: koyu oda ve perde
  b.box(mats.flat('#15171a'), [w, h, 0.01], [x, y + h / 2, z - depth - 0.06], { r: 0, cell: 2 })
  const folds = b.n(9, 3)
  for (const s of [-1, 1]) for (const i of range(Math.round(folds * 0.5))) b.cyl(mats.fabric(o.curtain), 0.028, h - 0.08, [x + s * (w / 2 - 0.05 - i * 0.052), y + h / 2, z - depth - 0.025], { sides: b.n(8, 4) })
  // denizlik ve söve
  for (const s of [-1, 1]) b.box(mats.plaster, [0.02, h, depth], [x + s * (w / 2 + 0.008), y + h / 2, z - depth / 2], { r: 0.003 })
  b.box(mats.plaster, [w + 0.03, 0.02, depth], [x, y + h + 0.008, z - depth / 2], { r: 0.003 })
  if (!o.door) {
    b.box(['granite', '#f2efe6'], [w + 0.16, 0.04, depth + 0.09], [x, y - 0.018, z - depth / 2 + 0.035], { r: 0.008 })
    b.box(mats.flat('#3a3835'), [w + 0.1, 0.006, 0.008], [x, y - 0.04, z + 0.052], { r: 0 })
  }
  const zz = z - depth + 0.02
  // kasa ve iki kanat
  for (const s of [-1, 1]) {
    b.box(o.frame, [f, h, 0.07], [x + s * (w / 2 - f / 2), y + h / 2, zz], { r: 0.008 })
    b.box(o.frame, [w - f * 2, f, 0.07], [x, y + h / 2 + s * (h / 2 - f / 2), zz], { r: 0.008 })
  }
  b.box(o.frame, [f * 1.4, h - f * 2, 0.062], [x, y + h / 2, zz], { r: 0.008 })
  b.box(o.frame, [w - f * 2, f * 0.7, 0.05], [x, y + h * 0.72, zz], { r: 0.006 })
  b.box(mats.glass, [w - f * 2, h - f * 2, 0.008], [x, y + h / 2, zz - 0.005], { r: 0 })
  b.box(mats.galv, [0.018, 0.11, 0.022], [x + 0.03, y + h * 0.46, zz + 0.045], { r: 0.006 })
  // dış panjur: kutu, ray ve lamel
  if (o.shutter >= 0) {
    b.box(o.frame, [w + 0.04, 0.17, 0.11], [x, y + h + 0.085, z - 0.035], { r: 0.014 })
    for (const s of [-1, 1]) b.box(o.frame, [0.035, h, 0.035], [x + s * (w / 2 - 0.012), y + h / 2, z - 0.07], { r: 0.005 })
    const drop = h * o.shutter
    for (let k = 0; k * 0.055 < drop; k++) b.box(o.frame, [w - 0.05, 0.05, 0.014], [x, y + h - 0.028 - k * 0.055, z - 0.07], { r: 0.005, cell: 1 })
  }
}

/** Dikdörtgen boşluklu cephe duvarı: delikler arasını dolu parçalarla örer. */
function wallWithHoles(b: Builder, m: M, x0: number, x1: number, y0: number, y1: number, z: number, t: number, holes: [number, number, number, number][]) {
  const ys = [...new Set([y0, y1, ...holes.flatMap((h) => [h[2], h[3]])])].filter((v) => v >= y0 && v <= y1).sort((a, c) => a - c)
  for (let i = 0; i < ys.length - 1; i++) {
    const a = ys[i], c = ys[i + 1], mid = (a + c) / 2
    const cut = holes.filter((h) => h[2] < mid && h[3] > mid).sort((p, q) => p[0] - q[0])
    let x = x0
    for (const h of [...cut, [x1, x1, 0, 0] as [number, number, number, number]]) {
      if (h[0] - x > 0.01) b.box(m, [h[0] - x, c - a, t], [(x + h[0]) / 2, mid, z - t / 2], { r: 0, cell: 0.35 })
      x = Math.max(x, h[1])
    }
  }
}

function acUnit(b: Builder, x: number, y: number, z: number) {
  const body: M = ['plastic', '#e9e8e2']
  b.box(body, [0.82, 0.56, 0.3], [x, y, z + 0.2], { r: 0.035 })
  b.cyl(mats.flat('#111416'), 0.22, 0.01, [x - 0.14, y, z + 0.351], { rot: [Math.PI / 2, 0, 0] })
  for (const r of [0.06, 0.11, 0.16, 0.22]) b.ring(mats.galv, r, 0.006, [x - 0.14, y, z + 0.36], { rot: [0, 0, 0] })
  for (const k of range(9)) b.box(mats.galv, [0.44, 0.007, 0.006], [x - 0.14, y - 0.2 + k * 0.05, z + 0.366], { r: 0.002, cell: 1 })
  for (const k of range(11)) b.box(mats.flat('#9a9c9a'), [0.17, 0.008, 0.005], [x + 0.28, y - 0.2 + k * 0.04, z + 0.352], { r: 0, cell: 1 })
  for (const s of [-1, 1]) { b.box(mats.galv, [0.05, 0.035, 0.4], [x + s * 0.3, y - 0.3, z + 0.2]); b.rod(mats.galv, [x + s * 0.3, y - 0.31, z + 0.37], [x + s * 0.3, y - 0.55, z], 0.012); b.bolt([x + s * 0.3, y - 0.55, z + 0.005], [0, 0, 1], 0.012) }
  b.tube(mats.plastic('#d8d6cc'), [[x + 0.42, y - 0.12, z + 0.2], [x + 0.52, y - 0.16, z + 0.04], [x + 0.52, y - 0.7, z + 0.035]], 0.022, { bend: 0.09 })
}

const flagTR = (x: CanvasRenderingContext2D, w: number, h: number) => {
  x.fillStyle = '#e30a17'; x.fillRect(0, 0, w, h)
  const G = h, dot = (cx: number, r: number, c: string) => { x.beginPath(); x.arc(cx, h / 2, r, 0, TAU); x.fillStyle = c; x.fill() }
  dot(G * 0.5, G * 0.25, '#fff'); dot(G * 0.5625, G * 0.2, '#e30a17')
  x.beginPath()
  const cx = G * 0.5 * 1 + G * 0.3208 + G * 0.0 + G * 0.0125
  for (let i = 0; i < 5; i++) { const a = Math.PI + (i * 4 * Math.PI) / 5; const px = cx + Math.cos(a) * G * 0.125, py = h / 2 + Math.sin(a) * G * 0.125; i ? x.lineTo(px, py) : x.moveTo(px, py) }
  x.fillStyle = '#fff'; x.fill('nonzero')
}
export { flagTR }

export const P01: AssetDef[] = [
  proc('P01-01', PACK, 'Halka bank', [R('radius', 'İç yarıçap', 0.85, 0.5, 1.8), R('depth', 'Oturma derinliği', 0.52, 0.35, 0.75), R('height', 'Oturma kotu', 0.45, 0.38, 0.55), R('slats', 'Dilim sayısı', 56, 32, 100, 4), R('legs', 'Döküm ayak', 8, 5, 14, 1), R('back', 'Sırt çıtası (0 = sırtsız)', 3, 0, 4, 1), C('wood', 'Ahşap tonu', '#ffe2bd'), C('iron', 'Döküm boyası', '#23282b')], (b, p) => {
    const r = p.n('radius'), d = p.n('depth'), h = p.n('height'), n = p.n('slats'), legs = p.n('legs'), back = p.n('back')
    const wood: M = ['wood', p.c('wood')], iron = castIron(p.c('iron'))
    for (const i of range(n)) {
      const a = (i * TAU) / n, mid = r + d / 2
      const g = new THREE.BoxGeometry(1, 0.038, d, 1, 1, b.n(8, 1))
      // pahlı, dışa doğru genişleyen kama lata
      const pos = g.attributes.position, uv = g.attributes.uv
      for (let k = 0; k < pos.count; k++) {
        const z = pos.getZ(k) + mid
        const width = (TAU * z) / n - 0.009
        const top = pos.getY(k) > 0 ? 0.9 : 1
        pos.setX(k, pos.getX(k) * width * top)
        uv.setXY(k, z - r, pos.getX(k) + (pos.getY(k) < 0 ? 0.04 : 0))
      }
      b.add(wood, g, { at: [Math.sin(a) * mid, h - 0.019, Math.cos(a) * mid], rot: [0, a, 0] })
      for (const q of [r + 0.07, r + d - 0.07]) b.bolt([Math.sin(a) * q, h + 0.001, Math.cos(a) * q], [0, 1, 0], 0.0065)
    }
    for (const q of [r + 0.07, r + d - 0.07]) b.ring(iron, q, 0.019, [0, h - 0.054, 0])
    for (const i of range(legs)) {
      const a = (i * TAU) / legs, dir = (q: number, y: number): V3 => [Math.sin(a) * q, y, Math.cos(a) * q]
      // kıvrımlı döküm ayak silueti
      const s = new THREE.Shape()
      s.moveTo(0.02, h - 0.052); s.lineTo(d - 0.03, h - 0.052)
      s.bezierCurveTo(d - 0.06, h * 0.62, d - 0.18, h * 0.5, d - 0.07, 0.03)
      s.lineTo(d - 0.03, 0); s.lineTo(d - 0.17, 0)
      s.bezierCurveTo(d - 0.24, h * 0.55, 0.22, h * 0.55, 0.17, 0); s.lineTo(0.02, 0); s.lineTo(0.06, 0.03)
      s.bezierCurveTo(0.17, h * 0.5, 0.06, h * 0.62, 0.02, h - 0.052)
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.045, bevelEnabled: b.lod < 2, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: b.n(16, 3) })
      g.translate(r, 0, -0.0225); g.rotateY(a - Math.PI / 2)
      b.add(iron, g)
      for (const q of [r + 0.095, r + d - 0.1]) { b.box(iron, [0.1, 0.012, 0.075], dir(q, 0.006), { r: 0.004, rot: [0, a, 0] }); b.bolt(dir(q + 0.022, 0.013), [0, 1, 0], 0.01) }
      if (back > 0) {
        const top = h + 0.14 + back * 0.095
        b.tube(iron, [dir(r + 0.07, h - 0.05), dir(r + 0.015, h + 0.06), dir(r - 0.085, top)], 0.018, { bend: 0.07 })
      }
    }
    if (back > 0) for (const i of range(back)) {
      const y = h + 0.17 + i * 0.095, q = r + 0.02 - ((y - h - 0.06) / (0.08 + back * 0.095)) * 0.1
      const seg = b.n(72, 20)
      for (const k of range(seg)) {
        const a = (k * TAU) / seg
        b.box(wood, [(TAU * q) / seg + 0.003, 0.07, 0.026], [Math.sin(a) * (q + 0.022), y, Math.cos(a) * (q + 0.022)], { r: 0.006, rot: [-0.18, a, 0], cell: 1 })
      }
    }
    for (const i of range(12)) {
      const a = (i * TAU) / 12
      b.col([(TAU * (r + d / 2)) / 12, 0.06, d], [Math.sin(a) * (r + d / 2), h - 0.03, Math.cos(a) * (r + d / 2)], [0, a, 0])
      b.col([0.18, h - 0.06, d * 0.7], [Math.sin(a) * (r + d / 2), (h - 0.06) / 2, Math.cos(a) * (r + d / 2)], [0, a, 0])
    }
  }),

  proc('P01-02', PACK, 'Cadde kesiti', [R('length', 'Uzunluk', 12, 4, 30, 1), R('lanes', 'Şerit sayısı', 2, 1, 4, 1), R('lane', 'Şerit eni', 3.25, 2.5, 3.75), R('walk', 'Kaldırım eni', 2, 1, 4), R('curb', 'Bordür kotu', 0.15, 0.08, 0.22), Bo('tactile', 'Hissedilebilir yüzey'), Bo('marks', 'Yol çizgileri')], (b, p) => {
    const L = p.n('length'), n = p.n('lanes'), w = n * p.n('lane'), s = p.n('walk'), h = p.n('curb')
    const crown = (x: number) => 0.02 + (1 - (2 * x / w) ** 2) * 0.035
    b.surface(mats.asphalt, (u, v) => V((u - 0.5) * w, crown((u - 0.5) * w) + Math.sin(u * 31) * Math.sin(v * L * 2.1) * 0.0015, (0.5 - v) * L), 40, Math.round(L * 3), 0.003)
    b.col([w, 0.05, L], [0, 0.01, 0])
    // kanalizasyon kapağı
    b.cyl(castIron('#3a3836'), 0.34, 0.012, [w * 0.2, crown(w * 0.2) - 0.002, L * 0.18])
    for (const r of [0.31, 0.24, 0.12]) b.ring(castIron('#2a2826'), r, 0.006, [w * 0.2, crown(w * 0.2) + 0.006, L * 0.18])
    for (const a of range(12)) b.box(castIron('#2a2826'), [0.1, 0.006, 0.02], [w * 0.2 + Math.cos((a * TAU) / 12) * 0.18, crown(w * 0.2) + 0.005, L * 0.18 + Math.sin((a * TAU) / 12) * 0.18], { r: 0.002, rot: [0, (-a * TAU) / 12, 0] })
    if (p.b('marks')) {
      const mark = mats.flat('#d9d7cc')
      for (let i = 1; i < n; i++) for (let z = -L / 2 + 0.4; z < L / 2 - 1.5; z += 4.5) b.box(mark, [0.12, 0.004, 1.5], [i * p.n('lane') - w / 2, crown(i * p.n('lane') - w / 2) + 0.003, z + 0.75], { r: 0 })
      for (const side of [-1, 1]) b.box(mark, [0.1, 0.004, L], [side * (w / 2 - 0.45), crown(w / 2 - 0.45) + 0.002, 0], { r: 0 })
    }
    for (const side of [-1, 1]) {
      const x0 = (side * w) / 2
      // yağmur oluğu
      const slabs = Math.round(L / 0.5)
      for (const j of range(slabs)) b.box(mats.concrete, [0.28, 0.05, L / slabs - 0.006], [x0 - side * 0.14, 0.0, -L / 2 + ((j + 0.5) * L) / slabs], { r: 0.006 })
      grate(b, x0 - side * 0.14, 0.03, side * L * 0.22, 0.26, 0.62, 9)
      // bordür taşları
      const curbs = Math.round(L / 0.75)
      for (const j of range(curbs)) {
        const z = -L / 2 + ((j + 0.5) * L) / curbs
        b.box(mats.granite, [0.18, h + 0.06, L / curbs - 0.009], [x0 + side * 0.09, (h + 0.06) / 2 - 0.04, z], { r: 0.022, tint: 0.88 + b.rand() * 0.2 })
      }
      // döşeme
      const inner = s - 0.18, cols = Math.max(1, Math.round(inner / 0.3)), rows = Math.round(L / 0.3)
      const cw = inner / cols, rl = L / rows
      const tactileCol = Math.floor(cols * 0.55)
      for (const i of range(cols)) for (const j of range(rows + 1)) {
        const off = i % 2 ? -rl / 2 : 0
        const z0 = Math.max(-L / 2, -L / 2 + j * rl + off), z1 = Math.min(L / 2, -L / 2 + (j + 1) * rl + off)
        if (z1 - z0 < 0.04) continue
        const x = x0 + side * (0.18 + cw * (i + 0.5))
        const tactile = p.b('tactile') && i === tactileCol
        b.box(tactile ? ['concrete', '#e2b23a'] : i === 0 ? mats.granite : mats.paving, [cw - 0.005, 0.06, z1 - z0 - 0.005], [x, h - 0.03 + (b.rand() - 0.5) * 0.004, (z0 + z1) / 2], { r: 0.007, cell: 1, tint: 0.9 + b.rand() * 0.18 })
        if (tactile && b.lod < 2) for (const k of [-1.5, -0.5, 0.5, 1.5]) b.box(['concrete', '#e2b23a'], [0.026, 0.006, z1 - z0 - 0.03], [x + k * cw * 0.22, h + 0.002, (z0 + z1) / 2], { r: 0.0028, cell: 1 })
      }
      b.col([s, h + 0.05, L], [x0 + (side * s) / 2, (h - 0.05) / 2, 0])
    }
  }),

  proc('P01-03', PACK, 'Apartman ve dükkân', [R('bays', 'Aks sayısı', 3, 2, 6, 1), R('bay', 'Aks aralığı', 3, 2.6, 4), R('floors', 'Konut katı', 4, 1, 7, 1), R('floorH', 'Kat yüksekliği', 3, 2.8, 3.4), R('depth', 'Derinlik', 7, 5, 12), R('shutter', 'Panjur kapalılığı', 0.3, 0, 1), R('ac', 'Klima sayısı', 4, 0, 12, 1), Bo('balcony', 'Balkonlar'), Tx('shop', 'Dükkân adı', 'ÇARŞI ECZANESİ'), Tx('shop2', 'İkinci dükkân', 'ADA FIRIN'), C('wall', 'Sıva rengi', '#f1dcc0'), C('wall2', 'İkinci sıva', '#c9825c'), C('awning', 'Tente rengi', '#8e2b26')], (b, p) => {
    const bays = p.n('bays'), bw = p.n('bay'), floors = p.n('floors'), fh = p.n('floorH'), D = p.n('depth')
    const W = bays * bw, G = 3.6, H = G + floors * fh
    const wall: M = ['plaster', p.c('wall')], wall2: M = ['plaster', p.c('wall2')]
    const frame: M = ['plastic', '#eeede8']
    const middle = Math.floor(bays / 2)
    const holes: [number, number, number, number][] = []
    const wins: { x: number; y: number; w: number; h: number; door: boolean }[] = []
    for (let f = 0; f < floors; f++) for (let i = 0; i < bays; i++) {
      const x = -W / 2 + (i + 0.5) * bw, base = G + f * fh
      const door = p.b('balcony') && i === middle
      const w = door ? 1.7 : Math.min(1.5, bw * 0.5), h = door ? 2.25 : 1.4, y = base + (door ? 0.14 : 0.95)
      holes.push([x - w / 2, x + w / 2, y, y + h])
      wins.push({ x, y, w, h, door })
    }
    wallWithHoles(b, wall, -W / 2, W / 2, G, H, 0, 0.25, holes)
    for (const q of wins) window3d(b, q.x, q.y, 0, q.w, q.h, { frame, shutter: Math.max(0, Math.min(1, p.n('shutter') + (b.rand() - 0.5) * 0.6)), curtain: ['#d9d3c4', '#b9c2c6', '#d8c4a8', '#a9b4a0'][Math.floor(b.rand() * 4)], door: q.door })
    // yan ve arka duvarlar, çatı döşemesi
    for (const s of [-1, 1]) b.box(wall, [0.25, H, D - 0.25], [s * (W / 2 - 0.125), H / 2, -0.25 - (D - 0.25) / 2], { r: 0, cell: 0.5 })
    b.box(wall, [W - 0.5, H, 0.25], [0, H / 2, -D + 0.125], { r: 0, cell: 0.5 })
    b.box(mats.concrete, [W, 0.18, D], [0, H - 0.09, -D / 2], { r: 0 })
    // kat silmeleri, köşe pilastrları
    for (let f = 0; f <= floors; f++) b.box(mats.plaster, [W + 0.1, 0.13, 0.09], [0, G + f * fh - 0.02, 0.02], { r: 0.018 })
    for (const s of [-1, 1]) b.box(wall2, [0.34, H - G, 0.07], [s * (W / 2 - 0.16), (H + G) / 2, 0.03], { r: 0.012 })
    // balkonlar
    if (p.b('balcony')) for (let f = 0; f < floors; f++) {
      const x = -W / 2 + (middle + 0.5) * bw, y = G + f * fh, w = bw * 0.94, d = 1.05
      b.box(wall2, [w, 0.16, d], [x, y + 0.05, d / 2], { r: 0.02 })
      b.box(mats.concrete, [w + 0.06, 0.035, d + 0.03], [x, y + 0.15, d / 2], { r: 0.008 })
      const iron = castIron('#2c3134')
      const pts: V3[] = [[x - w / 2 + 0.05, y + 1.14, 0], [x - w / 2 + 0.05, y + 1.14, d - 0.05], [x + w / 2 - 0.05, y + 1.14, d - 0.05], [x + w / 2 - 0.05, y + 1.14, 0]]
      b.tube(iron, pts, 0.028, { bend: 0.06 })
      b.tube(iron, pts.map((q) => [q[0], y + 0.25, q[2]] as V3), 0.016, { bend: 0.06 })
      for (const [a, c] of [[pts[0], pts[1]], [pts[1], pts[2]], [pts[2], pts[3]]]) {
        const k = Math.round(V(...a).distanceTo(V(...c)) / 0.12)
        for (let j = 0; j <= k; j++) { const q = V(...a).lerp(V(...c), j / k); b.rod(iron, [q.x, y + 0.17, q.z], [q.x, y + 1.14, q.z], 0.009, { sides: 6 }) }
      }
      // saksılar
      for (const k of [-1, 0.4]) { b.lathe(['plaster', '#b5643c'], [[0, 0], [0.09, 0], [0.13, 0.22], [0.14, 0.24], [0, 0.22]], [x + k * w * 0.32, y + 0.17, d - 0.22]); for (const j of range(b.n(18, 5))) b.sphere(mats.flat(j % 5 ? '#41682e' : '#b63a44'), 0.035 + b.rand() * 0.035, [x + k * w * 0.32 + (b.rand() - 0.5) * 0.18, y + 0.43 + b.rand() * 0.12, d - 0.22 + (b.rand() - 0.5) * 0.18]) }
      b.col([w, 0.2, d], [x, y + 0.07, d / 2]); b.col([w, 1, 0.08], [x, y + 0.65, d - 0.05])
    }
    // zemin kat: ayaklar, vitrinler, apartman kapısı, tabelalar
    b.box(mats.granite, [W + 0.06, 0.4, 0.3], [0, 0.2, -0.12], { r: 0.012 })
    const doorW = 1.15, doorX = W / 2 - 0.4 - doorW / 2
    const shopW = (W - doorW - 1.2) / 2
    const pier = (x: number, w: number) => { b.box(mats.granite, [w, G - 0.5, 0.3], [x, (G - 0.5) / 2, -0.1], { r: 0.012 }); b.col([w, G, 0.3], [x, G / 2, -0.1]) }
    pier(-W / 2 + 0.17, 0.34); pier(-W / 2 + 0.34 + shopW + 0.15, 0.3); pier(W / 2 - 0.17, 0.34); pier(doorX - doorW / 2 - 0.13, 0.26)
    b.box(wall, [W, 0.55, 0.28], [0, G - 0.27, -0.14], { r: 0 })
    const alu = castIron('#33383c')
    for (const [i, x] of [-W / 2 + 0.34 + shopW / 2, -W / 2 + 0.34 + shopW + 0.3 + (doorX - doorW / 2 - 0.26 - (-W / 2 + 0.34 + shopW + 0.3)) / 2].entries()) {
      const w = i ? doorX - doorW / 2 - 0.26 - (-W / 2 + 0.34 + shopW + 0.3) : shopW
      // iç mekân derinliği ve raflar
      b.box(mats.flat('#3b352c'), [w, 2.6, 0.04], [x, 1.7, -1.4], { r: 0, cell: 2 })
      for (const s of [-1, 1]) b.box(mats.flat('#6d6658'), [0.03, 2.6, 1.15], [x + (s * w) / 2, 1.7, -0.82], { r: 0, cell: 2 })
      b.box(mats.paving, [w, 0.05, 1.2], [x, 0.4, -0.8], { r: 0, cell: 2 })
      b.box(['light', '#fff1cf'], [w * 0.6, 0.02, 0.12], [x, 2.95, -0.7], { r: 0 })
      for (const y of [0.95, 1.5, 2.05]) {
        b.box(mats.wood, [w - 0.2, 0.035, 0.3], [x, y, -1.2], { r: 0.005, cell: 1 })
        for (let q = -w / 2 + 0.22; q < w / 2 - 0.2; q += 0.15) {
          const hh = 0.14 + b.rand() * 0.2
          b.box(mats.flat(['#d9d4c7', '#a8432f', '#3e6a8a', '#d2a23c', '#4f7a4a'][Math.floor(b.rand() * 5)]), [0.1, hh, 0.09], [x + q, y + 0.018 + hh / 2, -1.18], { r: 0.012, cell: 1 })
        }
      }
      b.box(mats.glass, [w - 0.06, 2.4, 0.012], [x, 1.65, -0.06], { r: 0 })
      for (const s of [-1, 1]) b.box(alu, [0.06, 2.5, 0.09], [x + s * (w / 2 - 0.03), 1.65, -0.06], { r: 0.008 })
      b.box(alu, [0.05, 2.5, 0.08], [x + (i ? -1 : 1) * (w / 2 - 0.95), 1.65, -0.06], { r: 0.008 })
      for (const y of [0.43, 2.4, 2.87]) b.box(alu, [w, 0.07, 0.1], [x, y, -0.06], { r: 0.008 })
      b.tube(mats.steel, [[x + (i ? -1 : 1) * (w / 2 - 0.82), 0.95, 0.03], [x + (i ? -1 : 1) * (w / 2 - 0.82), 1.6, 0.03]], 0.015)
      // kepenk kutusu ve ışıklı tabela
      b.box(mats.galv, [w + 0.05, 0.16, 0.16], [x, 2.99, 0.04], { r: 0.02 })
      b.box(castIron('#20262a'), [w + 0.02, 0.48, 0.09], [x, 3.33, 0.07], { r: 0.012 })
      b.sign([p.s(i ? 'shop2' : 'shop')], w - 0.08, 0.42, [x, 3.33, 0.117], { bg: i ? '#f3e7c8' : '#b31319', fg: i ? '#6b2a12' : '#ffffff', glow: 0.35 })
      b.col([w, 2.6, 0.06], [x, 1.7, -0.06])
      // körüklü tente
      const aw: M = ['fabric', p.c('awning')]
      const stripes = Math.max(4, Math.round(w / 0.3))
      for (const k of range(stripes)) {
        const a = x - w / 2 + (k * w) / stripes, m: M = k % 2 ? ['fabric', '#e9e2d0'] : aw
        b.surface(m, (u, v) => V(a + (u * w) / stripes, 2.98 - v * 0.42 - Math.sin(v * Math.PI) * 0.035, 0.14 + v * 0.95), 2, 6, 0.006)
        b.surface(m, (u, v) => V(a + (u * w) / stripes, 2.56 - v * (0.11 + Math.sin(u * Math.PI) * 0.05), 1.09), 6, 2, 0.005)
      }
      b.tube(mats.galv, [[x - w / 2, 2.56, 1.09], [x + w / 2, 2.56, 1.09]], 0.018)
      for (const s of [-1, 1]) b.tube(mats.galv, [[x + s * (w / 2 - 0.06), 2.3, 0.06], [x + s * (w / 2 - 0.06), 2.56, 1.06]], 0.012)
    }
    // apartman kapısı
    const door = castIron('#3a2f28')
    b.box(mats.flat('#17181a'), [doorW, 2.75, 0.05], [doorX, 1.38, -0.75], { r: 0 })
    for (const s of [-1, 1]) {
      const cx = doorX + (s * doorW) / 4
      b.box(mats.glass, [doorW / 2 - 0.09, 2, 0.01], [cx, 1.45, -0.2], { r: 0 })
      for (const e of [-1, 1]) b.box(door, [0.055, 2.4, 0.06], [cx + e * (doorW / 4 - 0.028), 1.25, -0.2], { r: 0.008 })
      for (const y of [0.1, 0.46, 2.43]) b.box(door, [doorW / 2, y === 0.1 ? 0.18 : 0.07, 0.06], [cx, y, -0.2], { r: 0.008 })
      for (const k of [-1, 0, 1]) b.rod(castIron('#1d1a18'), [cx + k * 0.12, 0.48, -0.16], [cx + k * 0.12, 2.4, -0.16], 0.008)
      b.tube(mats.steel, [[doorX + s * 0.07, 0.9, -0.14], [doorX + s * 0.07, 1.35, -0.14]], 0.014)
    }
    b.box(mats.granite, [doorW + 0.25, 0.12, 0.65], [doorX, 0.06, 0.16], { r: 0.015 })
    b.box(mats.glass, [doorW + 0.5, 0.025, 0.75], [doorX, 2.86, 0.4], { r: 0.008 })
    b.sign(['ÇINAR APT.', 'No: 54'], 0.75, 0.24, [doorX, 2.66, -0.02], { bg: '#1d3f78', fg: '#ffffff' })
    b.box(mats.steel, [0.13, 0.3, 0.025], [doorX - doorW / 2 - 0.13, 1.45, 0.065], { r: 0.006 })
    for (const k of range(8)) b.cyl(mats.black, 0.011, 0.01, [doorX - doorW / 2 - 0.155 + (k % 2) * 0.05, 1.54 - Math.floor(k / 2) * 0.055, 0.082], { rot: [Math.PI / 2, 0, 0] })
    // klima, yağmur borusu, doğalgaz borusu, kablolar
    const spots = wins.filter((w) => !w.door).map((w) => ({ w, k: b.rand() })).sort((a, c) => a.k - c.k).slice(0, p.n('ac'))
    for (const { w } of spots) acUnit(b, w.x + (w.x > 0 ? -0.35 : 0.35), w.y - 0.4, 0.0)
    for (const s of [-1, 1]) {
      const x = s * (W / 2 - 0.42)
      b.tube(mats.galv, [[x, H + 0.05, 0.22], [x, H - 0.25, 0.11], [x, 0.35, 0.11], [x, 0.22, 0.2]], 0.05, { bend: 0.12 })
      for (let y = 0.8; y < H - 0.4; y += 1.4) b.ring(castIron('#2c3134'), 0.056, 0.008, [x, y, 0.11])
    }
    b.tube(mats.paint('#e5b416'), [[-W / 2 + 0.1, 0.25, 0.09], [-W / 2 + 0.1, G + 0.3, 0.09], [-W / 2 + 0.75, G + 0.3, 0.09], [-W / 2 + 0.75, H - 0.5, 0.09]], 0.022, { bend: 0.06 })
    b.box(mats.paint('#e5b416'), [0.3, 0.38, 0.17], [-W / 2 + 0.1, 0.7, 0.13], { r: 0.025 })
    b.tube(mats.black, range(9).map((i) => [-W / 2 + (i * W) / 8, G + fh * 0.93 - Math.sin((i / 8) * Math.PI) * 0.16, 0.13] as V3), 0.006, { bend: 0.1, sides: 5 })
    // kiremit kırma çatı, saçak, oluk, baca, uydu anteni
    const o = 0.45, rise = Math.min(2.2, D * 0.24)
    const roofY = H + 0.06
    const tile: M = ['rooftile', '#e29a7c']
    b.box(mats.plaster, [W + o * 2, 0.11, D + o * 2], [0, H, -D / 2], { r: 0.015 })
    const ridge = Math.max(0.2, W / 2 - D * 0.32)
    const A = V(-W / 2 - o, roofY, o), B = V(W / 2 + o, roofY, o), Cc = V(W / 2 + o, roofY, -D - o), Dd = V(-W / 2 - o, roofY, -D - o)
    const E = V(-ridge, roofY + rise, -D / 2), F = V(ridge, roofY + rise, -D / 2)
    for (const [a, c, e, f] of [[A, B, E, F], [Cc, Dd, F, E], [B, Cc, F, F], [Dd, A, E, E]] as const) {
      b.surface(tile, (u, v) => a.clone().lerp(c, u).lerp(e.clone().lerp(f, u), v), 24, 10, 0.05)
      if (b.lod < 2) {
        const rows = Math.round(a.distanceTo(e) / 0.3)
        for (let r = 0; r < rows; r++) {
          const s0 = a.clone().lerp(e, r / rows), s1 = c.clone().lerp(f, r / rows)
          b.tube(tile, [s0.add(V(0, 0.035, 0)).toArray() as V3, s1.add(V(0, 0.035, 0)).toArray() as V3], 0.022, { bend: 0, sides: 6 })
          if (b.lod === 0) { const n = Math.round(s0.distanceTo(s1) / 0.22); for (let k = 1; k < n; k++) { const q0 = s0.clone().lerp(s1, (k + (r % 2) * 0.5) / n), q1 = q0.clone().lerp(a.clone().lerp(e, (r + 1) / rows).lerp(c.clone().lerp(f, (r + 1) / rows), (k + (r % 2) * 0.5) / n), 0.85); b.tube(tile, [q0.toArray() as V3, q1.toArray() as V3], 0.016, { bend: 0, sides: 5, caps: false }) } }
        }
      }
    }
    for (const [a, c] of [[E, F], [A, E], [B, F], [Cc, F], [Dd, E]]) b.tube(tile, [a.clone().add(V(0, 0.07, 0)).toArray() as V3, c.clone().add(V(0, 0.07, 0)).toArray() as V3], 0.085, { bend: 0 })
    b.tube(mats.galv, [[-W / 2 - o, H + 0.02, o + 0.05], [W / 2 + o, H + 0.02, o + 0.05]], 0.06, { bend: 0 })
    for (const x of [-W * 0.27, W * 0.22]) { b.box(wall, [0.45, 1.5, 0.45], [x, H + 0.9, -D * 0.62], { r: 0.012 }); b.box(mats.concrete, [0.58, 0.08, 0.58], [x, H + 1.68, -D * 0.62]); b.cyl(mats.galv, 0.09, 0.25, [x, H + 1.84, -D * 0.62]); b.lathe(mats.galv, [[0, 0], [0.17, 0], [0, 0.11]], [x, H + 1.98, -D * 0.62]) }
    b.tube(mats.galv, [[W * 0.3, H + 0.4, -0.7], [W * 0.3, H + 1.25, -0.7]], 0.022)
    b.lathe(['paint', '#d6d8d6'], [[0, 0], [0.15, 0.015], [0.3, 0.065], [0.36, 0.105], [0.35, 0.11], [0, 0.015]], [W * 0.3, H + 1.25, -0.62], { rot: [1.15, 0.3, 0] })
    b.col([W, H - G, D], [0, (H + G) / 2, -D / 2]); b.col([W, G, D - 1.5], [0, G / 2, -D / 2 - 0.75]); b.col([W, rise, D * 0.6], [0, H + rise / 2, -D / 2])
  }),

  { kind: 'scan', id: 'P01-04', pack: PACK, title: 'Geniş yapraklı ağaç', scan: 'tree_small_02' },

  proc('P01-05', PACK, 'LED sokak direği', [R('height', 'Yükseklik', 5.5, 3.5, 10), R('arm', 'Kol uzunluğu', 0.9, 0.4, 2), R('arms', 'Kol sayısı', 1, 1, 2, 1), Bo('lit', 'Işık açık'), Bo('banner', 'Bayrak flaması', false), C('frame', 'Gövde boyası', '#3a4247')], (b, p) => {
    const H = p.n('height'), a = p.n('arm'), m = castIron(p.c('frame'))
    b.cyl(mats.concrete, 0.24, 0.07, [0, 0.035, 0])
    b.lathe(m, [[0, 0], [0.165, 0], [0.165, 0.04], [0.13, 0.07], [0.115, 0.6], [0.125, 0.63], [0.085, 0.68], [0, 0.68]], [0, 0.07, 0])
    for (const k of range(4)) { const t = (k * TAU) / 4 + 0.78; b.bolt([Math.cos(t) * 0.14, 0.115, Math.sin(t) * 0.14], [0, 1, 0], 0.018) }
    b.box(m, [0.09, 0.28, 0.015], [0, 0.4, 0.118], { r: 0.006 })
    for (const y of [0.29, 0.51]) b.bolt([0, y, 0.127], [0, 0, 1], 0.007)
    b.tube(m, [[0, 0.7, 0], [0, H - 0.35, 0]], 0.08, { bend: 0, radiusEnd: 0.052 })
    for (const s of p.n('arms') === 2 ? [1, -1] : [1]) {
      b.tube(m, [[0, H - 0.4, 0], [0, H, 0], [s * a, H + 0.12, 0]], 0.038, { bend: 0.4 })
      const x = s * (a + 0.24)
      b.box(m, [0.52, 0.085, 0.27], [x, H + 0.13, 0], { r: 0.035, rot: [0, 0, s * 0.08] })
      for (const k of range(7)) b.box(m, [0.34, 0.02, 0.012], [x, H + 0.183, -0.09 + k * 0.03], { r: 0.004, rot: [0, 0, s * 0.08] })
      const lens: M = p.b('lit') ? ['light', '#ffe9c4'] : ['glass', '#c4ced2']
      b.box(lens, [0.34, 0.012, 0.19], [x + s * 0.04, H + 0.083, 0], { r: 0.005, rot: [0, 0, s * 0.08] })
      for (const i of range(6)) for (const j of range(3)) b.sphere(p.b('lit') ? ['light', '#fff6e0'] : ['plastic', '#e8d48a'], 0.009, [x - 0.1 + i * 0.048 + s * 0.04, H + 0.078 + (i - 2.5) * 0.0038 * s, -0.05 + j * 0.05])
    }
    b.lathe(m, [[0, 0], [0.065, 0], [0.04, 0.05], [0.015, 0.14], [0, 0.15]], [0, H - 0.37, 0])
    if (p.b('banner')) {
      for (const y of [H - 0.8, H - 2.2]) b.tube(mats.galv, [[0, y, 0], [-0.75, y, 0]], 0.014)
      for (const s of [-1, 1]) b.sign([], 0.66, 1.38, [-0.4, H - 1.5, s * 0.004], { rot: [0, s > 0 ? 0 : Math.PI, 0], draw: (x, w, h) => { x.fillStyle = '#e30a17'; x.fillRect(0, 0, w, h); x.save(); x.translate(0, h / 2 - w * 0.33); flagTR(x, w, w * 0.66); x.restore() } })
    }
    b.col([0.2, H, 0.2], [0, H / 2, 0])
  }),

  proc('P01-06', PACK, 'Drenaj ızgarası', [R('width', 'En', 0.35, 0.2, 0.8), R('length', 'Modül boyu', 0.75, 0.4, 1.2), R('bars', 'Çıta sayısı', 13, 6, 24, 1), R('modules', 'Modül sayısı', 3, 1, 10, 1)], (b, p) => {
    const w = p.n('width'), d = p.n('length'), n = p.n('modules')
    for (const i of range(n)) {
      const z = (i - (n - 1) / 2) * d
      grate(b, 0, 0.06, z, w - 0.012, d - 0.008, p.n('bars'))
      for (const s of [-1, 1]) b.box(mats.concrete, [0.09, 0.06, d - 0.006], [s * (w / 2 + 0.04), 0.03, z], { r: 0.008 })
    }
    b.box(mats.concrete, [w + 0.17, 0.012, n * d], [0, 0.006, 0], { r: 0.003 })
    b.col([w + 0.17, 0.06, n * d], [0, 0.03, 0])
  }),

  proc('P01-07', PACK, 'Kesme taş döşeme', [R('width', 'Genişlik', 2.4, 1, 6), R('depth', 'Derinlik', 2.4, 1, 6), R('stone', 'Taş boyu', 0.2, 0.1, 0.5), R('pattern', 'Desen (0 şaşırtmalı, 1 yay)', 0, 0, 1, 1), R('joint', 'Derz', 0.008, 0.003, 0.02, 0.001), R('uneven', 'Oturma farkı', 0.006, 0, 0.02, 0.001)], (b, p) => {
    const W = p.n('width'), D = p.n('depth'), s = p.n('stone'), j = p.n('joint')
    b.box(mats.sand, [W, 0.04, D], [0, 0.02, 0], { r: 0, cell: 0.5 })
    const rows = Math.ceil(D / s)
    for (const r of range(rows)) {
      let x = -W / 2
      const z = -D / 2 + (r + 0.5) * (D / rows)
      while (x < W / 2 - 0.02) {
        const len = Math.min(W / 2 - x, s * (0.75 + b.rand() * 0.7))
        const cx = x + len / 2
        const arc = p.n('pattern') ? Math.sin((cx / W) * Math.PI * 3) * s * 0.9 : 0
        const zz = z + arc
        if (Math.abs(zz) < D / 2 - s * 0.2) b.box(b.rand() < 0.14 ? ['granite', '#b9a99c'] : mats.granite, [len - j, 0.08, D / rows - j], [cx, 0.052 + (b.rand() - 0.5) * p.n('uneven') * 2, zz], { r: 0.014, rot: [(b.rand() - 0.5) * p.n('uneven') * 3, p.n('pattern') ? -Math.atan(Math.cos((cx / W) * Math.PI * 3) * s * 0.9 * 3 * Math.PI / W) : (b.rand() - 0.5) * 0.015, (b.rand() - 0.5) * p.n('uneven') * 3], cell: 0.15, tint: 0.72 + b.rand() * 0.45 })
        x += len
      }
    }
    b.col([W, 0.09, D], [0, 0.045, 0])
  }),

  proc('P01-08', PACK, 'Reflektörlü yaya babası', [R('height', 'Yükseklik', 0.9, 0.5, 1.2), R('radius', 'Yarıçap', 0.06, 0.04, 0.12, 0.005), R('count', 'Adet', 3, 1, 12, 1), R('gap', 'Aralık', 1.2, 0.8, 2.5), Bo('chain', 'Zincirli', false), R('bands', 'Reflektör bandı', 2, 0, 3, 1), C('frame', 'Boya', '#262b2e')], (b, p) => {
    const H = p.n('height'), r = p.n('radius'), n = p.n('count'), g = p.n('gap'), m = castIron(p.c('frame'))
    for (const i of range(n)) {
      const x = (i - (n - 1) / 2) * g
      b.lathe(m, [[0, 0], [r * 1.65, 0], [r * 1.65, 0.018], [r * 1.25, 0.045], [r * 1.05, 0.11], [r, H - 0.13], [r * 1.14, H - 0.12], [r * 1.14, H - 0.095], [r * 0.82, H - 0.08], [r * 0.8, H - 0.055], [r * 1.05, H - 0.03], [r * 0.85, H - 0.006], [r * 0.4, H], [0, H]], [x, 0, 0])
      for (const k of range(p.n('bands'))) {
        const y = H - 0.19 - k * 0.085
        b.cyl(['light', '#b8b4a2'], r * 1.012, 0.04, [x, y, 0], { bevel: 0.001 })
        for (const e of [-1, 1]) b.ring(m, r * 1.018, 0.003, [x, y + e * 0.022, 0])
      }
      for (const a of range(3)) b.bolt([x + Math.cos((a * TAU) / 3) * r * 1.42, 0.03, Math.sin((a * TAU) / 3) * r * 1.42], [0, 1, 0], 0.01)
      if (p.b('chain') && i < n - 1) for (const k of range(6)) {
        const q = (t: number): V3 => [x + r + t * (g - 2 * r), H - 0.16 - Math.sin(t * Math.PI) * 0.16, 0]
        b.chain(q(k / 6), q((k + 1) / 6), 0.05)
      }
      b.col([r * 2.4, H, r * 2.4], [x, H / 2, 0])
    }
  }),

  proc('P01-09', PACK, 'Yivli saksı', [R('height', 'Yükseklik', 0.62, 0.3, 1.2), R('radius', 'Ağız yarıçapı', 0.38, 0.2, 0.8), R('flutes', 'Yiv sayısı', 32, 0, 64, 4), R('plants', 'Bitki yoğunluğu', 1, 0, 2), C('pot', 'Saksı tonu', '#d7d0c0'), C('flower', 'Çiçek rengi', '#c42a4a')], (b, p) => {
    const H = p.n('height'), r = p.n('radius')
    const m: M = ['concrete', p.c('pot')]
    b.lathe(m, [[0, 0], [r * 0.68, 0], [r * 0.7, H * 0.06], [r * 0.62, H * 0.1], [r * 0.66, H * 0.13]], [0, 0, 0])
    b.lathe(m, [[r * 0.66, H * 0.13], [r * 0.93, H * 0.86]], [0, 0, 0], { flute: [p.n('flutes'), p.n('flutes') ? 0.028 : 0], sides: b.n(192, 24) })
    b.lathe(m, [[r * 0.93, H * 0.86], [r * 1.03, H * 0.88], [r * 1.05, H * 0.97], [r, H], [r * 0.88, H], [r * 0.85, H * 0.9], [r * 0.7, H * 0.55], [0, H * 0.55]], [0, 0, 0])
    b.surface(['ground', '#7a5a44'], (u, v) => { const a = u * TAU, d = Math.max(0.001, v) * r * 0.855; return V(Math.cos(a) * d, H * 0.9 + (1 - v * v) * 0.04, -Math.sin(a) * d) }, 40, 6, 0.004)
    const leaf = (len: number) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(len * 0.36, len * 0.45, 0, len); s.quadraticCurveTo(-len * 0.36, len * 0.45, 0, 0); return new THREE.ShapeGeometry(s, b.n(4, 2)) }
    const two = (mm: M, g: THREE.BufferGeometry, at: V3) => {
      const back = g.clone(), ix = back.index!
      for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, t) }
      const nr = back.attributes.normal
      for (let i = 0; i < nr.count; i++) nr.setXYZ(i, -nr.getX(i), -nr.getY(i), -nr.getZ(i))
      b.add(mm, g, { at }); b.add(mm, back, { at })
    }
    const total = Math.round(p.n('plants') * b.n(260, 50) * (r / 0.38))
    for (const i of range(total)) {
      const a = b.rand() * TAU, d = Math.sqrt(b.rand()) * r * 0.8
      const g = leaf(0.07 + b.rand() * 0.06)
      g.rotateX(-0.4 - b.rand() * 1.1); g.rotateY(a + (b.rand() - 0.5) * 2)
      const y = H * 0.92 + b.rand() * 0.16 * (1 - (d / r) * 0.5)
      two(mats.flat(['#3d6a2a', '#52832f', '#6a9a3c'][i % 3]), g, [Math.cos(a) * d, y, Math.sin(a) * d])
      if (i % 9 === 0) {
        const head: V3 = [Math.cos(a) * d, y + 0.13, Math.sin(a) * d]
        for (const k of range(6)) { const q = leaf(0.035); q.rotateX(-1.3); q.rotateY((k / 6) * TAU); two(mats.flat(p.c('flower')), q, head) }
        b.sphere(mats.flat('#e6bd2c'), 0.009, head)
      }
    }
    b.col([r * 2, H, r * 2], [0, H / 2, 0])
  }),

  proc('P01-10', PACK, 'Dövme demir korkuluk', [R('panels', 'Panel sayısı', 3, 1, 10, 1), R('length', 'Panel boyu', 2, 1.2, 2.5), R('height', 'Yükseklik', 1.1, 0.8, 1.8), R('spacing', 'Dikme aralığı', 0.12, 0.08, 0.2, 0.005), Bo('scroll', 'Kıvrım süsü'), C('frame', 'Boya', '#1f3328')], (b, p) => {
    const n = p.n('panels'), L = p.n('length'), H = p.n('height'), m = castIron(p.c('frame'))
    const x0 = (-n * L) / 2
    for (const i of range(n + 1)) {
      const x = x0 + i * L
      b.box(m, [0.065, H + 0.06, 0.065], [x, (H + 0.06) / 2, 0], { r: 0.006 })
      b.box(m, [0.13, 0.012, 0.13], [x, 0.006, 0], { r: 0.004 })
      for (const a of [-1, 1]) for (const c of [-1, 1]) b.bolt([x + a * 0.045, 0.014, c * 0.045], [0, 1, 0], 0.008)
      b.lathe(m, [[0, 0], [0.048, 0], [0.028, 0.02], [0.045, 0.06], [0.03, 0.095], [0, 0.115]], [x, H + 0.06, 0])
      b.col([0.07, H, 0.07], [x, H / 2, 0])
    }
    for (const i of range(n)) {
      const a = x0 + i * L
      for (const y of [0.13, H - 0.2, H]) b.box(m, [L - 0.06, 0.035, 0.022], [a + L / 2, y, 0], { r: 0.004 })
      const k = Math.round((L - 0.08) / p.n('spacing'))
      for (let j = 1; j < k; j++) {
        const x = a + (j * L) / k
        b.box(m, [0.016, H - 0.06, 0.016], [x, (H - 0.06) / 2 + 0.06, 0], { r: 0.003, cell: 0.4 })
        b.lathe(m, [[0, 0], [0.016, 0.012], [0.019, 0.03], [0.006, 0.075], [0, 0.1]], [x, H + 0.012, 0], { sides: b.n(10, 4) })
        b.weld([x, 0.148, 0], [0, 1, 0], 0.012)
        if (p.b('scroll') && j % 2 === 1 && b.lod < 2) {
          const w = L / k / 2
          for (const s of [-1, 1]) b.tube(m, range(16).map((t) => { const u = t / 15, ang = u * Math.PI * 2.4, rr = w * (1 - u * 0.65); return [x + w + s * (rr * Math.cos(ang) * 0.9), H - 0.1 + rr * Math.sin(ang) * 0.9, 0] as V3 }), 0.0055, { bend: 0, sides: 6 })
        }
      }
      b.col([L, H, 0.03], [a + L / 2, H / 2, 0])
    }
  }),

  proc('P01-11', PACK, 'Cam otobüs durağı', [R('width', 'Uzunluk', 3.6, 2, 6), R('depth', 'Derinlik', 1.5, 1.1, 2), R('height', 'Saçak kotu', 2.5, 2.3, 2.9), Bo('side', 'Yan camlar'), Bo('lit', 'Gece aydınlatması', false), Tx('stop', 'Durak adı', 'ORHAN CAMİİ'), Tx('lines', 'Hatlar', '19K · 22A · 26'), C('frame', 'Gövde boyası', '#2d3438'), C('brand', 'Kurumsal renk', '#1e7a4c')], (b, p) => {
    const W = p.n('width'), D = p.n('depth'), H = p.n('height'), m = castIron(p.c('frame'))
    const zb = -D / 2
    const bays = Math.max(2, Math.round(W / 1.2))
    for (const i of range(bays + 1)) {
      const x = -W / 2 + (i * W) / bays
      b.box(m, [0.08, H, 0.08], [x, H / 2, zb], { r: 0.012 })
      b.box(mats.galv, [0.18, 0.012, 0.18], [x, 0.006, zb])
      for (const a of [-1, 1]) b.bolt([x + a * 0.062, 0.014, zb + 0.062], [0, 1, 0], 0.01)
      b.tube(m, [[x, H - 0.05, zb], [x, H + 0.1, zb + 0.35], [x, H + 0.06, D / 2]], 0.032, { bend: 0.4 })
      b.col([0.09, H, 0.09], [x, H / 2, zb])
    }
    for (const i of range(bays)) {
      const x = -W / 2 + ((i + 0.5) * W) / bays, w = W / bays - 0.12
      b.box(mats.glass, [w, H - 0.55, 0.012], [x, (H - 0.55) / 2 + 0.22, zb], { r: 0.003 })
      for (const s of [-1, 1]) for (const y of [0.4, H - 0.55]) { b.cyl(mats.steel, 0.028, 0.025, [x + s * (w / 2), y, zb + 0.015], { rot: [Math.PI / 2, 0, 0] }); b.bolt([x + s * (w / 2), y, zb + 0.032], [0, 0, 1], 0.007) }
      b.box(['light', p.c('brand')], [w, 0.025, 0.004], [x, 1.35, zb + 0.009], { r: 0 })
      b.box(mats.glass, [W / bays - 0.05, 0.016, D - 0.04], [x, H + 0.12, 0.02], { r: 0.004, rot: [0.015, 0, 0] })
      if (p.b('lit')) b.box(['light', '#fff3da'], [w * 0.8, 0.02, 0.05], [x, H + 0.04, 0], { r: 0.006 })
    }
    b.box(m, [W + 0.1, 0.1, 0.07], [0, H + 0.07, D / 2], { r: 0.015 })
    b.box(m, [W + 0.1, 0.07, 0.07], [0, H - 0.03, zb], { r: 0.012 })
    if (p.b('side')) for (const s of [-1, 1]) {
      const x = (s * W) / 2
      b.box(m, [0.06, H - 0.02, 0.06], [x, H / 2, D / 2 - 0.45], { r: 0.01 })
      b.box(mats.glass, [0.012, H - 0.55, D - 0.58], [x, (H - 0.55) / 2 + 0.22, -0.22], { r: 0.003 })
      b.col([0.04, H - 0.4, D - 0.5], [x, H / 2, -0.22])
    }
    // oturma bankı
    for (const k of range(4)) b.box(mats.wood, [W * 0.64, 0.032, 0.085], [-W * 0.14, 0.47, zb + 0.16 + k * 0.095], { r: 0.01 })
    for (const s of [-0.9, 0, 0.9]) { const x = -W * 0.14 + s * W * 0.3; b.tube(m, [[x, 0, zb + 0.34], [x, 0.44, zb + 0.34], [x, 0.44, zb + 0.05]], 0.025, { bend: 0.08 }); b.tube(m, [[x, 0.43, zb + 0.18], [x, 0.43, zb + 0.46]], 0.018) }
    b.col([W * 0.64, 0.5, 0.4], [-W * 0.14, 0.25, zb + 0.3])
    // bilgi panosu ve tabela
    b.box(m, [0.72, 1.35, 0.07], [W / 2 - 0.55, 1.3, zb + 0.08], { r: 0.014 })
    b.sign([p.s('stop'), 'HAT      SEFER', p.s('lines'), '06.00 – 23.30', 'Kart54 geçerlidir', '• • •', 'Örnek bilgi panosu'], 0.64, 1.27, [W / 2 - 0.55, 1.3, zb + 0.118], { glow: p.b('lit') ? 0.7 : 0.08 })
    b.box(mats.paint(p.c('brand')), [W * 0.62, 0.26, 0.04], [0, H + 0.08, D / 2 + 0.05], { r: 0.012 })
    b.sign([p.s('stop') + ' DURAĞI'], W * 0.6, 0.22, [0, H + 0.08, D / 2 + 0.072], { bg: p.c('brand'), fg: '#ffffff', glow: p.b('lit') ? 0.8 : 0 })
    // durak direği
    const px = W / 2 + 0.55
    post(b, m, px, D / 2 - 0.2, 2.7, 0.035)
    for (const s of [-1, 1]) b.sign(['D', p.s('lines')], 0.42, 0.52, [px, 2.55, D / 2 - 0.2 + s * 0.04], { rot: [0, s > 0 ? 0 : Math.PI, 0], bg: '#1456a0', fg: '#ffffff' })
    b.col([W, 0.1, D], [0, H + 0.1, 0])
  }),
]
