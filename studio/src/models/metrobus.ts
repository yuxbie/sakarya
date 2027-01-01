// P08-01 • Otokar KENT XL metrobüs, sıfırdan yeniden üretim. Ölçüler: üretici broşürü (20,995 × 2,540 × 3,245 m).
// +X araç önü, +Z kapılı taraf. Yan pencere yerleşimi, tavan ekipmanı ve iç mekân yorumdur.
import * as THREE from 'three'
import { mats, type Builder, type M, type V3 } from '../engine/builder'
import { proc, R, C, Bo, Tx, type AssetDef } from '../engine/types'
import { V, TAU, range } from './common'
import { flagTR } from './p01'

const L = 20.995, HW = 1.27, NOSE = L / 2
const X = (d: number) => NOSE - d
const Y = { bottom: 0.32, glass: 1.38, top: 2.86, roof: 3.04 }
const AXLES = [2.7, 8.6, 15.985, 17.585]
const DOORS: [number, number][] = [[0.46, 1.86], [6.2, 7.55], [12.65, 14.0], [18.75, 20.1]]
const SECTIONS: [number, number][] = [[0.26, 10.75], [12.25, L - 0.26]]
const TYRE = 0.478

const paint = (c: string): M => ['carpaint', c]

/** Yan panel: d (önden mesafe) aralığında, kapı boşlukları atlanmış, davlumbaz kesikli */
function sideSkirt(b: Builder, m: M, z: number, from: number, to: number, doors: boolean) {
  const cuts = doors ? DOORS.filter(([a, c]) => c > from && a < to) : []
  let d = from
  for (const [a, c] of [...cuts, [to, to] as [number, number]]) {
    if (a - d > 0.02) {
      const s = new THREE.Shape()
      s.moveTo(X(d), Y.bottom)
      s.lineTo(X(d), Y.glass)
      s.lineTo(X(a), Y.glass)
      s.lineTo(X(a), Y.bottom)
      for (const ax of [...AXLES].reverse()) {
        if (ax > d + 0.1 && ax < a - 0.1) {
          const r = TYRE + 0.09
          s.lineTo(X(ax) - r, Y.bottom)
          s.absarc(X(ax), TYRE, r, Math.PI - Math.asin((Y.bottom - TYRE) / r), Math.asin((Y.bottom - TYRE) / r), true)
        }
      }
      s.closePath()
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: b.lod === 0, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: b.n(24, 6) })
      b.add(m, g, { at: [0, 0, z > 0 ? z - 0.04 : z] })
    }
    d = c
  }
}

function wheel(b: Builder, name: string, x: number, z: number, side: number, speed: number) {
  const w = b.pivot(name, [x, TYRE, z], speed ? { axis: 'z', speed } : undefined)
  const rot: V3 = [side > 0 ? Math.PI / 2 : -Math.PI / 2, 0, 0]
  const r = TYRE
  // lastik profili: dişli sırt ve yanak
  w.lathe(mats.blackRubber, [[0.292, -0.135], [0.33, -0.15], [0.43, -0.145], [r - 0.012, -0.12], [r, -0.1], [r, -0.062], [r - 0.012, -0.055], [r - 0.012, -0.045], [r, -0.038], [r, 0.038], [r - 0.012, 0.045], [r - 0.012, 0.055], [r, 0.062], [r, 0.1], [r - 0.012, 0.12], [0.43, 0.145], [0.33, 0.15], [0.292, 0.135]], [0, 0, 0], { rot, sides: w.n(72, 18) })
  w.ring(mats.blackRubber, 0.385, 0.006, [0, 0, side * 0.15], { rot: [0, 0, 0] })
  // çelik jant
  w.lathe(['steel', '#b9bec2'], [[0.295, -0.13], [0.295, 0.132], [0.275, 0.14], [0.262, 0.11], [0.215, 0.05], [0.14, 0.04], [0.12, 0.09], [0.075, 0.125], [0, 0.13]], [0, 0, 0], { rot, sides: w.n(64, 16) })
  for (const i of range(8)) {
    const a = (i * TAU) / 8
    w.cyl(mats.flat('#0c0d0e'), 0.036, 0.008, [Math.cos(a) * 0.2, Math.sin(a) * 0.2, side * 0.066], { rot: [Math.PI / 2, 0, 0] })
  }
  for (const i of range(10)) { const a = (i * TAU) / 10; w.bolt([Math.cos(a) * 0.105, Math.sin(a) * 0.105, side * 0.098], [0, 0, side], 0.018) }
}

function ledBoard(b: Builder, at: V3, rotY: number, w: number, h: number, text: string, flags: boolean) {
  b.sign([], w, h, at, {
    rot: [0, rotY, 0], bg: '#070707', glow: 1.0,
    draw: (x, cw, ch) => {
      const rows = 20, dot = ch / rows, cols = Math.floor(cw / dot)
      const m = document.createElement('canvas')
      m.width = cols; m.height = rows
      const c = m.getContext('2d')!
      const fw = flags ? Math.round(rows * 1.35) : 0
      c.fillStyle = '#fff'; c.font = '800 16px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'
      c.fillText(text.toLocaleUpperCase('tr'), cols / 2, rows / 2 + 1, cols - fw * 2 - 4)
      const px = c.getImageData(0, 0, cols, rows).data
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const on = px[(j * cols + i) * 4 + 3] > 110
        x.fillStyle = on ? '#fff3d0' : '#1b1a18'
        x.beginPath(); x.arc((i + 0.5) * dot, (j + 0.5) * dot, dot * 0.38, 0, TAU); x.fill()
      }
      if (flags) for (const left of [dot, cw - (fw - 1) * dot - dot]) {
        x.save(); x.translate(left, ch * 0.08); flagTR(x, (fw - 1) * dot, ch * 0.84); x.restore()
      }
    },
  })
}

export const METROBUS: AssetDef = proc('P08-01', 'P08 Ulaşım', 'Otokar KENT XL metrobüs', [
  Tx('led', 'LED tabela', 'HAYIRLI OLSUN'), Tx('route', 'Yan hat yazısı', 'M1 KORUCUK – ORHAN CAMİİ'), Tx('plate', 'Plaka', '54 B 1070'),
  Bo('flags', 'LED yanında Türk bayrağı'), Bo('open', 'Kapılar açık', false), R('spin', 'Teker dönüş hızı', 0, 0, 12, 0.5), Bo('interior', 'İç mekân'), Bo('lit', 'Farlar açık', false),
  C('body', 'Gövde rengi', '#c30f17'), C('upper', 'Üst bant', '#101215'), C('seat', 'Koltuk kumaşı', '#1c3f7c'),
], (b, p) => {
  const red = paint(p.c('body')), black = paint(p.c('upper')), white = paint('#eef0f0')
  const lit = p.b('lit')

  // alt gövde panelleri ve üst bant
  for (const side of [-1, 1]) {
    const z = side * HW
    for (const [a, c] of SECTIONS) {
      sideSkirt(b, red, z, a, c, side > 0)
      b.box(black, [c - a, Y.roof - Y.top, 0.05], [X((a + c) / 2), (Y.roof + Y.top) / 2, z - side * 0.025], { r: 0.012, cell: 0.8 })
      b.box(mats.black, [c - a, 0.07, 0.015], [X((a + c) / 2), Y.bottom + 0.06, z + side * 0.006], { r: 0.004, cell: 1 })
      // camlar ve dikmeler (kapı aralıkları hariç)
      const doors = side > 0 ? DOORS.filter(([q, w]) => w > a && q < c) : []
      let d = a
      for (const [q, w] of [...doors, [c, c] as [number, number]]) {
        const len = q - d
        if (len > 0.08) {
          const n = Math.max(1, Math.round(len / 1.45))
          for (const i of range(n)) {
            const u = d + ((i + 0.5) * len) / n
            b.box(mats.glass, [len / n - 0.05, Y.top - Y.glass, 0.012], [X(u), (Y.top + Y.glass) / 2, z - side * 0.02], { r: 0.003 })
            // üst sürgülü vasistas
            b.box(mats.black, [len / n - 0.08, 0.035, 0.02], [X(u), Y.top - 0.38, z - side * 0.015], { r: 0.006 })
            b.box(mats.black, [0.022, 0.34, 0.02], [X(u), Y.top - 0.2, z - side * 0.012], { r: 0.005 })
          }
          for (const i of range(n + 1)) b.box(black, [0.065, Y.top - Y.glass, 0.035], [X(d + (i * len) / n), (Y.top + Y.glass) / 2, z - side * 0.03], { r: 0.008 })
          b.col([len, Y.roof - Y.bottom, 0.06], [X(d + len / 2), (Y.roof + Y.bottom) / 2, z - side * 0.03])
        }
        d = w
      }
      b.box(mats.black, [c - a, 0.035, 0.014], [X((a + c) / 2), Y.glass, z + side * 0.004], { r: 0.004, cell: 1 })
    }
    // davlumbaz lastikleri
    for (const ax of AXLES) b.ring(mats.blackRubber, TYRE + 0.1, 0.028, [X(ax), TYRE, z + side * 0.002], { rot: [0, 0, -0.3], arc: Math.PI + 0.6 })
    // sinyal ve yan işaret lambaları, servis kapakları
    for (const d of [1.95, 5, 9.6, 13.8, 20.35]) b.box(['light', '#ff9a1a'], [0.1, 0.045, 0.012], [X(d), 0.62, z + side * 0.008], { r: 0.005 })
    for (const [d, w] of [[4.3, 1.3], [10, 0.9], [14.9, 0.7], [19.6, 0.8]]) {
      if (side > 0 && DOORS.some(([q, e]) => d + w / 2 > q && d - w / 2 < e)) continue
      for (const s of [-1, 1]) { b.box(mats.black, [0.006, 0.5, 0.004], [X(d + (s * w) / 2), 0.8, z + side * 0.01], { r: 0 }); b.box(mats.black, [w, 0.006, 0.004], [X(d), 0.8 + s * 0.25, z + side * 0.01], { r: 0 }) }
      b.cyl(mats.galv, 0.018, 0.012, [X(d), 0.98, z + side * 0.012], { rot: [Math.PI / 2, 0, 0] })
    }
    const ry = side > 0 ? 0 : Math.PI
    for (const d of [4.4, 16.5]) {
      b.sign(['SAKARYA BÜYÜKŞEHİR'], 2.6, 0.24, [X(d), 1.17, z + side * 0.012], { rot: [0, ry, 0], bg: p.c('body'), fg: '#ffffff' })
      b.sign(['METROBÜS'], 1.1, 0.2, [X(d), 0.92, z + side * 0.012], { rot: [0, ry, 0], bg: p.c('body'), fg: '#ffffff' })
    }
    ledBoard(b, [X(side > 0 ? 3.9 : 3.5), 2.95, z + side * 0.003], ry, 2.2, 0.15, p.s('route'), false)
  }

  // kapılar: her biri iki kanatlı, içeri döner; pivot menteşede
  DOORS.forEach(([a, c], k) => {
    const w = (c - a) / 2, h = Y.top - 0.36
    b.box(mats.black, [c - a + 0.1, 0.08, 0.07], [X((a + c) / 2), Y.top - 0.02, HW - 0.04])
    b.box(mats.galv, [c - a, 0.035, 0.12], [X((a + c) / 2), Y.bottom + 0.02, HW - 0.06])
    for (const s of [-1, 1]) {
      // s=+1 ön menteşe
      const hinge = X((a + c) / 2) + s * w
      const leaf = b.pivot(`kapi_${k + 1}_kanat_${s > 0 ? 'on' : 'arka'}`, [hinge, 0.36, HW - 0.05])
      const q = p.b('open') ? s * 1.45 : 0
      const at = (u: number, y: number, dz = 0): V3 => [-s * u * Math.cos(q) + s * 0 + dz * Math.sin(q), y, -Math.abs(Math.sin(q)) * u + dz * Math.cos(q)]
      const rot: V3 = [0, q === 0 ? 0 : -s * Math.abs(q), 0]
      leaf.box(mats.glass, [w - 0.13, h - 0.16, 0.012], at(w / 2, h / 2), { r: 0.003, rot })
      for (const u of [0.035, w - 0.032]) leaf.box(black, [0.06, h, 0.045], at(u, h / 2), { r: 0.012, rot })
      for (const y of [0.05, h - 0.04]) leaf.box(black, [w - 0.06, 0.09, 0.045], at(w / 2, y), { r: 0.012, rot })
      leaf.box(mats.blackRubber, [0.016, h, 0.05], at(w - 0.006, h / 2), { r: 0.006, rot })
      leaf.tube(mats.paint('#e9b517'), [at(w * 0.72, 0.75, -0.06), at(w * 0.72, 1.55, -0.06)], 0.016)
    }
    if (!p.b('open')) b.col([c - a, h, 0.06], [X((a + c) / 2), 0.36 + h / 2, HW - 0.05])
  })

  // tavan: kavisli kabuk
  for (const [a, c] of SECTIONS) {
    b.surface(white, (u, v) => { const k = v * 2 - 1; return V(X(a + (c - a) * u), Y.roof - 0.015 + 0.115 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(k), 5)), 0.6), k * (HW - 0.015)) }, Math.round((c - a) * 2), 18, 0.02)
    b.col([c - a, 0.14, HW * 2], [X((a + c) / 2), Y.roof + 0.05, 0])
  }
  // klima ve gaz tankı kapakları, kapaklar
  for (const [d, len, h] of [[4.2, 3.2, 0.14], [8.4, 2.2, 0.13], [14.8, 3.4, 0.14], [19.2, 1.6, 0.12]]) {
    b.box(white, [len, h, 1.75], [X(d), 3.14 + h / 2 - 0.035, 0], { r: 0.06 })
    for (const s of [-1, 1]) for (const i of range(Math.floor(len / 0.14))) b.box(mats.flat('#23272a'), [0.055, 0.007, 0.5], [X(d) - len / 2 + 0.14 + i * 0.13, 3.105 + h + 0.001, s * 0.42], { r: 0.002, cell: 1 })
  }

  // ön yüz
  b.box(red, [0.3, 0.74, HW * 2 - 0.06], [NOSE - 0.17, 0.72, 0], { r: 0.13 })
  b.box(mats.black, [0.22, 0.16, HW * 2 - 0.1], [NOSE - 0.14, 0.36, 0], { r: 0.06 })
  const front = (u: number, y: number, off = 0) => V(NOSE - 0.02 - 0.2 * Math.pow(Math.abs(u), 4) - Math.max(0, y - 1.3) * 0.07 + off, y, u * (HW - 0.1))
  b.surface(mats.glass, (u, v) => front(u * 2 - 1, 1.1 + v * 1.62), 24, 8, 0.012)
  b.surface(black, (u, v) => front(u * 2 - 1, 2.72 + v * 0.34, 0.004), 24, 3, 0.04)
  b.surface(black, (u, v) => front(u * 2 - 1, 1.06 + v * 0.12, 0.008), 24, 2, 0.02)
  for (const s of [-1, 1]) {
    b.tube(black, range(7).map((i) => front(s, 0.4 + (i * 2.65) / 6, -0.04).setZ(s * (HW - 0.09)).toArray() as V3), 0.085, { bend: 0.1 })
    // far kümeleri
    b.box(mats.black, [0.07, 0.24, 0.5], [NOSE - 0.035, 0.76, s * 0.86], { r: 0.035, rot: [s * -0.22, 0, 0] })
    for (const [dz, r] of [[-0.12, 0.065], [0.05, 0.065], [0.18, 0.04]]) {
      const y = 0.76 + dz * 0.22, z = s * (0.86 + dz)
      b.ring(mats.steel, r, 0.009, [NOSE + 0.002, y, z], { rot: [0, Math.PI / 2, 0] })
      b.sphere(dz > 0.1 ? ['light', '#ff9a1a'] : lit ? ['light', '#fff8e8'] : mats.glass, r * 0.92, [NOSE - 0.006, y, z], { scale: [0.3, 1, 1] })
    }
    // aynalar
    b.tube(mats.black, [[NOSE - 0.25, 2.93, s * (HW - 0.06)], [NOSE + 0.2, 2.95, s * (HW + 0.08)], [NOSE + 0.24, 2.4, s * (HW + 0.12)]], 0.025, { bend: 0.18 })
    b.box(mats.black, [0.12, 0.46, 0.22], [NOSE + 0.24, 2.17, s * (HW + 0.13)], { r: 0.05 })
    b.box(mats.black, [0.11, 0.17, 0.2], [NOSE + 0.24, 1.83, s * (HW + 0.13)], { r: 0.045 })
    b.box(mats.steel, [0.008, 0.4, 0.18], [NOSE + 0.178, 2.17, s * (HW + 0.13)], { r: 0.003 })
    // silecek
    b.tube(mats.black, [front(s * 0.12, 1.15, 0.035).toArray() as V3, front(s * 0.62, 1.34, 0.04).toArray() as V3], 0.009, { bend: 0 })
    b.tube(mats.blackRubber, [front(s * 0.25, 1.4, 0.03).toArray() as V3, front(s * 0.8, 1.28, 0.03).toArray() as V3], 0.012, { bend: 0 })
    b.box(['light', '#ff9a1a'], [0.03, 0.05, 0.12], [front(s * 0.93, 3.0).x + 0.028, 3.0, s * 1.05], { r: 0.01 })
  }
  ledBoard(b, [front(0, 2.89).x + 0.03, 2.89, 0], Math.PI / 2, 1.86, 0.25, p.s('led'), p.b('flags'))
  const fs = (lines: string[], w: number, h: number, y: number, x: number, bg: string, fg = '#ffffff') => b.sign(lines, w, h, [x, y, 0], { rot: [0, Math.PI / 2, 0], bg, fg })
  fs(['OTOKAR'], 0.52, 0.09, 1.12, front(0, 1.12).x + 0.022, p.c('upper'))
  fs(['BÜYÜKŞEHİR'], 1.3, 0.24, 0.9, NOSE - 0.015, p.c('body'))
  fs(['www.sakarya.bel.tr'], 0.9, 0.09, 0.66, NOSE - 0.015, p.c('body'))
  fs([p.s('plate')], 0.52, 0.115, 0.48, NOSE - 0.01, '#f4f4f2', '#0b0b0b')
  b.col([0.3, 2.9, HW * 2], [NOSE - 0.15, 1.75, 0])

  // arka yüz
  const back = -NOSE
  b.box(red, [0.24, 1.5, HW * 2 - 0.04], [back + 0.13, 1.08, 0], { r: 0.11 })
  b.box(black, [0.16, 0.36, HW * 2 - 0.06], [back + 0.1, 2.9, 0], { r: 0.07 })
  b.box(mats.glass, [0.012, 0.86, 1.9], [back + 0.06, 2.28, 0], { r: 0.003 })
  b.box(black, [0.06, 0.92, 0.12], [back + 0.08, 2.28, -1.1]); b.box(black, [0.06, 0.92, 0.12], [back + 0.08, 2.28, 1.1])
  for (const i of range(9)) b.box(mats.black, [0.015, 0.022, 1.5], [back + 0.005, 0.72 + i * 0.055, 0], { r: 0.006 })
  for (const s of [-1, 1]) {
    for (const [y, c] of [[1.5, '#d5121a'], [1.34, '#ff9a1a'], [1.18, '#e8eef0']] as const) { b.ring(mats.black, 0.065, 0.012, [back + 0.005, y, s * 1.07], { rot: [0, Math.PI / 2, 0] }); b.sphere(['light', c], 0.06, [back + 0.014, y, s * 1.07], { scale: [0.3, 1, 1] }) }
    b.tube(black, [[back + 0.13, 0.4, s * (HW - 0.07)], [back + 0.13, 3.04, s * (HW - 0.07)]], 0.075)
  }
  b.sign(['SAKARYA'], 1.1, 0.22, [back + 0.008, 1.55, 0], { rot: [0, -Math.PI / 2, 0], bg: p.c('body'), fg: '#ffffff' })
  b.sign([p.s('plate')], 0.52, 0.115, [back + 0.008, 0.55, 0], { rot: [0, -Math.PI / 2, 0], bg: '#f4f4f2', fg: '#0b0b0b' })
  b.col([0.25, 2.8, HW * 2], [back + 0.12, 1.75, 0])

  // körük: kıvrımlı kabuk
  const ribs = 12
  b.surface(mats.rubber('#3a3d40'), (u, v) => {
    const a = v * TAU, k = 1 - 0.035 * (0.5 - 0.5 * Math.cos(u * ribs * TAU))
    const cy = (Y.roof + 0.42) / 2, hh = (Y.roof + 0.08 - 0.42) / 2
    const sq = (q: number) => Math.sign(q) * Math.pow(Math.abs(q), 0.22)
    return V(X(10.75 + u * 1.5), cy + sq(Math.sin(a)) * hh * k, sq(Math.cos(a)) * (HW - 0.03) * k)
  }, ribs * 8, 56, 0.012)
  for (const d of [10.75, 11.5, 12.25]) {
    for (const s of [-1, 1]) b.box(mats.galv, [0.09, 2.62, 0.05], [X(d), 1.73, s * (HW - 0.02)], { r: 0.015 })
    b.box(mats.galv, [0.09, 0.05, HW * 2 - 0.08], [X(d), Y.roof + 0.09, 0], { r: 0.015 })
  }
  b.cyl(mats.black, 0.75, 0.12, [X(11.5), 0.38, 0])
  b.col([1.5, 2.75, HW * 2], [X(11.5), 1.75, 0])

  // tekerlekler ve şasi
  AXLES.forEach((d, i) => {
    for (const s of [-1, 1]) {
      wheel(b, `teker_${i + 1}_${s > 0 ? 'sag' : 'sol'}`, X(d), s * (HW - 0.17), s, -p.n('spin'))
      b.box(mats.flat('#0a0b0c'), [TYRE * 2 + 0.2, 0.05, 0.42], [X(d), TYRE * 2 + 0.09, s * (HW - 0.25)], { r: 0.01, cell: 1 })
    }
    b.cyl(mats.black, 0.09, HW * 1.6, [X(d), TYRE, 0], { rot: [Math.PI / 2, 0, 0] })
  })
  for (const [a, c] of SECTIONS) b.box(mats.flat('#15171a'), [c - a, 0.14, 1.6], [X((a + c) / 2), 0.43, 0], { r: 0.01, cell: 1 })

  // iç mekân
  if (p.b('interior') && b.lod < 2) {
    for (const [a, c] of SECTIONS) {
      b.box(mats.rubber('#55585c'), [c - a, 0.05, HW * 2 - 0.1], [X((a + c) / 2), 0.54, 0], { r: 0, cell: 0.8 })
      b.box(['light', '#f4f7ff'], [c - a - 0.8, 0.012, 0.09], [X((a + c) / 2), 2.99, 0.55], { r: 0 })
      b.box(['light', '#f4f7ff'], [c - a - 0.8, 0.012, 0.09], [X((a + c) / 2), 2.99, -0.55], { r: 0 })
      for (const z of [-0.5, 0.5]) b.tube(mats.paint('#e9b517'), [[X(a + 1.6), 2.5, z], [X(c - 0.3), 2.5, z]], 0.017)
    }
    const seat = (x: number, z: number) => {
      b.box(mats.fabric(p.c('seat')), [0.43, 0.09, 0.44], [x, 0.99, z], { r: 0.035 })
      b.box(mats.fabric(p.c('seat')), [0.09, 0.62, 0.44], [x - 0.2, 1.33, z], { r: 0.04, rot: [0, 0, 0.1] })
      b.box(mats.plastic('#3a3f45'), [0.3, 0.4, 0.06], [x - 0.02, 0.76, z], { r: 0.015 })
      b.tube(mats.paint('#e9b517'), [[x - 0.26, 1.55, z - 0.2], [x - 0.27, 1.74, z - 0.16], [x - 0.27, 1.74, z + 0.16], [x - 0.26, 1.55, z + 0.2]], 0.014, { bend: 0.06 })
    }
    for (let d = 2.4; d < 20.2; d += 0.82) {
      if (d > 10.2 && d < 12.9) continue
      for (const z of [-0.98, -0.52]) seat(X(d), z)
      if (!DOORS.some(([a, c]) => d > a - 0.5 && d < c + 0.5)) for (const z of [0.98]) seat(X(d), z)
    }
    for (const [a, c] of DOORS) for (const d of [a - 0.06, c + 0.06]) if (d > 0.7 && d < L - 0.5) b.tube(mats.paint('#e9b517'), [[X(d), 0.56, 0.72], [X(d), 3.0, 0.72]], 0.019)
    // sürücü yeri
    seat(X(1.35), -0.62)
    b.box(mats.plastic('#1b1e21'), [0.42, 0.46, 1.2], [X(0.55), 0.98, -0.55], { r: 0.1 })
    b.ring(mats.blackRubber, 0.23, 0.018, [X(0.82), 1.32, -0.62], { rot: [0, 0, Math.PI / 2 - 0.5] })
    b.cyl(mats.black, 0.025, 0.3, [X(0.72), 1.22, -0.62], { rot: [0, 0, -0.9] })
  }
})
