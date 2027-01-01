// Parametrik ağaçlar: incelen dallar, kök yayılması, türe uygun yaprak demetleri (instanced) ve rüzgâr maskesi.
import * as THREE from 'three'
import { type Builder, type M, type V3, type LeafShape } from '../engine/builder'
import { proc, R, C, type AssetDef, type P } from '../engine/types'
import { V, TAU, range } from './common'

type Form = { leaf: LeafShape; crown: 'round' | 'column' | 'cone' | 'cedar'; bark: string }

const params = (h: number, crown: number, trunk: number, leaves: number, color: string) => [
  R('height', 'Boy', h, 2, 18, 0.1), R('crown', 'Taç yarıçapı', crown, 0.4, 7, 0.1), R('trunk', 'Gövde yarıçapı', trunk, 0.06, 0.6, 0.01),
  R('density', 'Yaprak yoğunluğu', 1, 0, 1.6, 0.05), R('leafSize', 'Demet boyu', leaves, 0.15, 0.9), C('leaf', 'Yaprak rengi', color),
]

function tree(b: Builder, p: P, f: Form) {
  const H = p.n('height'), Rc = p.n('crown'), r0 = p.n('trunk'), size = p.n('leafSize')
  const bark: M = ['bark', f.bark]
  const clusters: THREE.Vector3[] = []
  const jitter = (k: number) => (b.rand() - 0.5) * k
  const branch = (pts: THREE.Vector3[], ra: number, rb: number) =>
    b.tube(bark, pts.map((q) => q.toArray() as V3), ra, { radiusEnd: rb, bend: ra * 3, sides: b.n(Math.max(5, Math.min(22, ra * 90)), 4), caps: false })
  // kök yayılması
  b.lathe(bark, [[r0 * 1.9, 0], [r0 * 1.35, r0 * 0.5], [r0 * 1.1, r0 * 1.4], [r0, r0 * 2.6]], [0, 0, 0], { sides: b.n(28, 8), flute: [7, 0.1] })
  for (const i of range(6)) {
    const a = (i * TAU) / 6 + jitter(0.5)
    branch([V(0, r0 * 0.9, 0), V(Math.cos(a) * r0 * 1.9, r0 * 0.18, Math.sin(a) * r0 * 1.9), V(Math.cos(a) * r0 * 3.3, -0.02, Math.sin(a) * r0 * 3.3)], r0 * 0.36, r0 * 0.04)
  }
  const add = (c: THREE.Vector3, spread: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const v = V(jitter(2), jitter(1.6), jitter(2))
      if (v.lengthSq() > 1) v.multiplyScalar(0.6)
      clusters.push(c.clone().addScaledVector(v, spread))
    }
  }
  if (f.crown === 'round') {
    const fork = H * 0.34
    branch([V(0, r0 * 2, 0), V(jitter(r0), fork * 0.6, jitter(r0)), V(jitter(r0), fork, jitter(r0))], r0, r0 * 0.78)
    const center = V(0, H - Math.min(Rc, (H - fork) * 0.55), 0)
    const ry = H - center.y
    const limbs = 9
    for (const i of range(limbs)) {
      const a = i * 2.39996 + jitter(0.3)
      const up = i / (limbs - 1)
      const out = Math.sin(0.5 + up * 2.3) * Rc * 0.82
      const end = V(Math.cos(a) * out, center.y - ry * 0.45 + up * ry * 1.25, Math.sin(a) * out)
      const start = V(0, fork * (0.82 + up * 0.35), 0)
      const mid = start.clone().lerp(end, 0.5).add(V(jitter(0.3), Rc * 0.14, jitter(0.3)))
      branch([start, mid, end], r0 * (0.52 - up * 0.18), r0 * 0.1)
      add(end, Rc * 0.33, 34)
      for (const k of range(4)) {
        const t = 0.35 + k * 0.17
        const s = (t < 0.5 ? start.clone().lerp(mid, t * 2) : mid.clone().lerp(end, t * 2 - 1))
        const a2 = a + (k % 2 ? 1 : -1) * (0.7 + b.rand() * 0.6)
        const e = s.clone().add(V(Math.cos(a2) * Rc * 0.36, Rc * (0.05 + b.rand() * 0.28), Math.sin(a2) * Rc * 0.36))
        branch([s, s.clone().lerp(e, 0.5).add(V(0, Rc * 0.06, 0)), e], r0 * 0.15, r0 * 0.025)
        add(e, Rc * 0.24, 20)
      }
    }
    for (let i = 0; i < 260; i++) {
      const v = V(jitter(2), jitter(2), jitter(2))
      if (v.lengthSq() > 1) continue
      clusters.push(center.clone().add(V(v.x * Rc * 0.9, v.y * ry * 0.9, v.z * Rc * 0.9)))
    }
  } else {
    branch([V(0, r0 * 2, 0), V(jitter(r0 * 0.4), H * 0.5, jitter(r0 * 0.4)), V(0, H * 0.97, 0)], r0, r0 * 0.08)
    const base = f.crown === 'column' ? 0.08 : f.crown === 'cone' ? 0.24 : 0.2
    const tiers = f.crown === 'cedar' ? 10 : 22
    for (const i of range(tiers)) {
      const t = i / (tiers - 1)
      const y = H * (base + t * (0.95 - base))
      const profile = f.crown === 'column' ? Math.sin(Math.PI * (0.18 + t * 0.8)) : (1 - t) * 0.92 + 0.08
      const reach = Rc * profile
      const arms = f.crown === 'cedar' ? 5 : 4
      for (const k of range(arms)) {
        const a = (k * TAU) / arms + i * 1.1 + jitter(0.4)
        const rise = f.crown === 'column' ? H * 0.07 : f.crown === 'cedar' ? 0.05 * reach : -0.12 * reach
        const s = V(0, y - (f.crown === 'column' ? H * 0.04 : 0), 0)
        const e = V(Math.cos(a) * reach, y + rise, Math.sin(a) * reach)
        branch([s, s.clone().lerp(e, 0.55).add(V(0, reach * 0.08, 0)), e], r0 * 0.24 * (1 - t * 0.6), r0 * 0.02)
        const n = f.crown === 'column' ? 14 : f.crown === 'cedar' ? 22 : 11
        for (let j = 0; j < n; j++) {
          const q = s.clone().lerp(e, 0.25 + b.rand() * 0.8)
          const w = reach * 0.3 + 0.08
          q.add(V(jitter(w), jitter(f.crown === 'cedar' ? 0.16 : f.crown === 'column' ? H * 0.06 : 0.3), jitter(w)))
          clusters.push(q)
        }
      }
    }
    add(V(0, H * 0.96, 0), Rc * 0.18 + 0.1, 20)
  }
  // LOD'da demet azalır, büyür: siluet korunur
  const density = p.n('density') * [1, 0.34, 0.11][b.lod]
  const grow = [1, 1.55, 2.5][b.lod]
  const base = new THREE.Color(p.c('leaf'))
  for (const c of clusters) {
    if (b.rand() > density) continue
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(jitter(1.5), b.rand() * TAU, jitter(1.5)))
    const s = size * grow * (0.75 + b.rand() * 0.5)
    // taç içi gölge, dışı aydınlık
    const depth = Math.min(1, Math.hypot(c.x, c.z) / Math.max(0.3, Rc))
    const tint = base.clone().offsetHSL(jitter(0.035), jitter(0.1), jitter(0.08)).multiplyScalar(0.72 + depth * 0.38)
    b.leaf(f.leaf, new THREE.Matrix4().compose(c, q, new THREE.Vector3(s, s, s)), tint)
  }
  b.col([r0 * 2, H * 0.45, r0 * 2], [0, H * 0.225, 0])
}

const t = (id: string, pack: string, title: string, form: Form, prm: ReturnType<typeof params>) => proc(id, pack, title, prm, (b, p) => tree(b, p, form))
const P06 = 'P06 Bitki örtüsü'

export const TREES: AssetDef[] = [
  t('P01-04', 'P01 Atölye (yenilendi)', 'Geniş yapraklı ağaç', { leaf: 'plane', crown: 'round', bark: '#d8c8b0' }, params(7, 2.8, 0.19, 0.46, '#63803a')),
  t('P06-01', P06, 'Çınar', { leaf: 'plane', crown: 'round', bark: '#fff2d8' }, params(11, 4.6, 0.38, 0.62, '#6f8a3e')),
  t('P06-02', P06, 'Ihlamur', { leaf: 'linden', crown: 'round', bark: '#b0a090' }, params(8, 3, 0.22, 0.46, '#577a3c')),
  t('P06-03', P06, 'Akçaağaç', { leaf: 'maple', crown: 'round', bark: '#c4b09c' }, params(7, 2.9, 0.2, 0.46, '#828f38')),
  t('P06-04', P06, 'Kavak', { leaf: 'linden', crown: 'column', bark: '#e8e4d4' }, params(13, 1.5, 0.23, 0.4, '#6c8644')),
  t('P06-05', P06, 'Sedir', { leaf: 'needle', crown: 'cedar', bark: '#a08a78' }, params(9, 3.4, 0.27, 0.6, '#4a6e55')),
  t('P06-06', P06, 'Çam', { leaf: 'needle', crown: 'cone', bark: '#c09070' }, params(9, 2.6, 0.22, 0.55, '#46603a')),
  t('P06-07', P06, 'Servi', { leaf: 'scale', crown: 'column', bark: '#a89080' }, params(8, 0.75, 0.14, 0.36, '#2f5230')),
]
