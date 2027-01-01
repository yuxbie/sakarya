// Köşe renklerine pişirilen ortam kapanımı (voksel ışını) ve nedene bağlı kir:
// zemine yakın yağmur sıçraması, yatay yüzeylerde toz, alt yüzlerde is.
import * as THREE from 'three'
import type { Look } from './tex'

const DIRS: THREE.Vector3[] = Array.from({ length: 14 }, (_, i) => {
  const z = 1 - (i + 0.5) / 14, r = Math.sqrt(1 - z * z), a = i * 2.39996
  return new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, z)
})

export function bakeShading(group: THREE.Group, look: Look, originY: number) {
  const meshes = group.children.filter((c): c is THREE.Mesh => (c as THREE.Mesh).isMesh && !(c as THREE.InstancedMesh).isInstancedMesh)
  if (!meshes.length) return
  const box = new THREE.Box3()
  for (const m of meshes) { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox!) }
  const size = box.getSize(new THREE.Vector3())
  const cell = Math.max(0.028, Math.max(size.x, size.y, size.z) / 190)
  const occ = new Set<number>()
  const key = (x: number, y: number, z: number) => (Math.floor(x / cell) + 512) * 1048576 + (Math.floor(y / cell) + 512) * 1024 + (Math.floor(z / cell) + 512)
  const ao = look.lod === 0
  if (ao) {
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3()
    for (const m of meshes) {
      if ((m.material as THREE.Material).transparent) continue
      const p = m.geometry.attributes.position, ix = m.geometry.index!
      for (let t = 0; t < ix.count; t += 3) {
        a.fromBufferAttribute(p, ix.getX(t)); b.fromBufferAttribute(p, ix.getX(t + 1)); c.fromBufferAttribute(p, ix.getX(t + 2))
        const n = Math.min(40, Math.ceil(Math.max(a.distanceTo(b), a.distanceTo(c), b.distanceTo(c)) / cell))
        for (let i = 0; i <= n; i++)
          for (let j = 0; j <= n - i; j++) {
            const u = i / n, v = j / n, w = 1 - u - v
            occ.add(key(a.x * w + b.x * u + c.x * v, a.y * w + b.y * u + c.y * v, a.z * w + b.z * u + c.z * v))
          }
      }
    }
  }
  const noise = (x: number, y: number, z: number) => {
    const s = Math.sin(x * 13.1 + Math.sin(z * 7.3) * 2) * Math.sin(y * 11.7 + Math.sin(x * 5.9)) * Math.sin(z * 9.4 + y * 3.1)
    return 0.5 + s * 0.5
  }
  const P = new THREE.Vector3(), N = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1)
  const memo = new Map<string, number>()
  for (const m of meshes) {
    const g = m.geometry, p = g.attributes.position, nr = g.attributes.normal, col = g.attributes.color as THREE.BufferAttribute
    const skipAo = (m.material as THREE.Material).transparent || m.name.startsWith('isik')
    for (let i = 0; i < p.count; i++) {
      P.fromBufferAttribute(p, i); N.fromBufferAttribute(nr, i)
      let open = 1
      if (ao && !skipAo) {
        const mk = `${(P.x / cell) | 0},${(P.y / cell) | 0},${(P.z / cell) | 0},${Math.round(N.x * 2)},${Math.round(N.y * 2)},${Math.round(N.z * 2)}`
        const known = memo.get(mk)
        if (known !== undefined) open = known
        else {
          q.setFromUnitVectors(Z, N)
          let hit = 0
          for (const dir of DIRS) {
            d.copy(dir).applyQuaternion(q)
            for (let s = 2; s <= 8; s++) {
              const t = s * cell
              const y = P.y + d.y * t
              if (y + originY < -0.01 || occ.has(key(P.x + d.x * t + N.x * cell * 0.8, y + N.y * cell * 0.8, P.z + d.z * t + N.z * cell * 0.8))) {
                hit += 1 - (s - 2) / 8
                break
              }
            }
          }
          open = 1 - (hit / DIRS.length) * 0.72
          memo.set(mk, open)
        }
      }
      const h = P.y + originY
      const n = noise(P.x * 1.7, h * 2.3, P.z * 1.7), n2 = noise(P.x * 5.3, h * 4.1, P.z * 5.9)
      // zeminden sıçrayan çamur
      const splash = Math.max(0, 1 - Math.max(0, h) / (0.22 + n * 0.3)) * look.dirt * (0.35 + n2 * 0.65)
      // yatay yüzeyde toz, yamalı
      const dust = Math.max(0, N.y - 0.7) * look.dirt * Math.max(0, n - 0.35) * 0.9
      const soot = Math.max(0, -N.y) * look.dirt * 0.22
      const r = col.getX(i), gg = col.getY(i), b = col.getZ(i)
      const k = open * (1 - soot) * (1 - Math.max(0, n * n2 - 0.25) * look.dirt * 0.4)
      col.setXYZ(i, Math.min(1, r * k * (1 - splash * 0.34 - dust * 0.06)), Math.min(1, gg * k * (1 - splash * 0.46 - dust * 0.14)), Math.min(1, b * k * (1 - splash * 0.6 - dust * 0.3)))
    }
  }
}
