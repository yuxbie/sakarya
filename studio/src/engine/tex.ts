// PBR malzeme kütüphanesi: Poly Haven (CC0) dokuları + prosedürel boya/galvaniz/plastik/kauçuk/halat haritaları.
// Bütün UV'ler metre cinsindendir; doku ölçeği texture.repeat ile verilir (glTF KHR_texture_transform).
import * as THREE from 'three'
import { assetUrl } from './assets'

export type Look = { wear: number; dirt: number; wet: number; gloss: number; texScale: number; lod: number }
export type MatKind =
  | 'paint' | 'galv' | 'steel' | 'plastic' | 'rubber' | 'rope' | 'wood' | 'planks' | 'concrete' | 'sand' | 'ground'
  | 'granite' | 'plaster' | 'asphalt' | 'rooftile' | 'paving' | 'bark' | 'rust' | 'glass' | 'light' | 'water' | 'fabric' | 'flat' | 'carpaint'

const photo: Partial<Record<MatKind, [string, number, number]>> = {
  // tür: [dosya, karo boyu (m), metalik]
  wood: ['wood', 1.1, 0], planks: ['planks', 1.6, 0], concrete: ['concrete', 1.8, 0], sand: ['sand', 1.6, 0],
  ground: ['ground', 2.4, 0], granite: ['granite', 1.2, 0], plaster: ['plaster', 2.4, 0], asphalt: ['asphalt', 3, 0],
  rooftile: ['rooftile', 1.8, 0], paving: ['paving', 2.4, 0], bark: ['bark', 1, 0], rust: ['rust', 0.9, 0.35],
}

// karanlık taranmış dokular için doğrusal parlaklık kazancı
const GAIN: Partial<Record<MatKind, number>> = { wood: 2.1, planks: 1.5, granite: 1.7, rooftile: 1.25, bark: 1.4 }

const images = new Map<string, HTMLImageElement>()
export async function preloadPhotos() {
  const names = [...new Set(Object.values(photo).map((p) => p![0]))]
  await Promise.all(
    names.flatMap((n) =>
      ['diff', 'nor', 'arm'].map(async (k) => {
        const img = new Image()
        img.crossOrigin = 'anonymous'
        const url = await assetUrl(`tex/${n}_${k}.webp`)
        await new Promise<void>((ok, fail) => {
          img.onload = () => ok()
          img.onerror = () => fail(new Error('doku yüklenemedi: ' + url))
          img.src = url
        })
        images.set(`${n}_${k}`, img)
      }),
    ),
  )
}

// ---------- döşenebilir gürültü alanları ----------
const N = 512
const fields = new Map<string, Float32Array>()
const hash = (x: number, y: number, s: number) => {
  let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
function fbm(seed: number, base: number, octaves: number, fall = 0.55) {
  const key = `f${seed}.${base}.${octaves}.${fall}`
  let out = fields.get(key)
  if (out) return out
  out = new Float32Array(N * N)
  let amp = 1, total = 0
  for (let o = 0; o < octaves; o++) {
    const cells = base << o
    if (cells > N) break
    for (let y = 0; y < N; y++) {
      const fy = (y / N) * cells, iy = fy | 0, ty = fy - iy, sy = ty * ty * (3 - 2 * ty)
      for (let x = 0; x < N; x++) {
        const fx = (x / N) * cells, ix = fx | 0, tx = fx - ix, sx = tx * tx * (3 - 2 * tx)
        const a = hash(ix, iy, seed + o), b = hash((ix + 1) % cells, iy, seed + o)
        const c = hash(ix, (iy + 1) % cells, seed + o), d = hash((ix + 1) % cells, (iy + 1) % cells, seed + o)
        out[y * N + x] += amp * (a + (b - a) * sx + (c - a + (a - b - c + d) * sx) * sy)
      }
    }
    total += amp
    amp *= fall
  }
  for (let i = 0; i < out.length; i++) out[i] /= total
  fields.set(key, out)
  return out
}
function cells(seed: number, count: number) {
  const key = `v${seed}.${count}`
  let out = fields.get(key)
  if (out) return out
  out = new Float32Array(N * N)
  const size = N / count
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const cx = Math.floor(x / size), cy = Math.floor(y / size)
      let best = 1e9, id = 0
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const a = (cx + i + count) % count, b = (cy + j + count) % count
          const dx = x - (cx + i + hash(a, b, seed)) * size, dy = y - (cy + j + hash(a, b, seed + 1)) * size
          const d = dx * dx + dy * dy
          if (d < best) { best = d; id = hash(a, b, seed + 2) }
        }
      out[y * N + x] = id
    }
  fields.set(key, out)
  return out
}

type Maps = { map: THREE.Texture; normal: THREE.Texture; arm: THREE.Texture; tile: number }
const cache = new Map<string, Maps>()

function canvasTex(size: number, data: Uint8ClampedArray<ArrayBuffer>, srgb: boolean) {
  const full = document.createElement('canvas')
  full.width = full.height = N
  full.getContext('2d')!.putImageData(new ImageData(data, N, N), 0, 0)
  let c = full
  if (size !== N) {
    c = document.createElement('canvas')
    c.width = c.height = size
    c.getContext('2d')!.drawImage(full, 0, 0, size, size)
  }
  const t = new THREE.CanvasTexture(c)
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  return t
}
function imageTex(img: HTMLImageElement, max: number, srgb: boolean, filter = 'none') {
  const size = Math.min(max, img.width)
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')!
  ctx.filter = filter
  ctx.drawImage(img, 0, 0, size, size)
  const t = new THREE.CanvasTexture(c)
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  return t
}

function procedural(kind: MatKind, color: string, wear: number, size: number): Maps {
  const c = new THREE.Color(color)
  const srgb = c.getHexString(THREE.SRGBColorSpace)
  const base = [0, 2, 4].map((i) => parseInt(srgb.slice(i, i + 2), 16))
  const alb = new Uint8ClampedArray(N * N * 4), nor = new Uint8ClampedArray(N * N * 4), arm = new Uint8ClampedArray(N * N * 4)
  const height = new Float32Array(N * N)
  const big = fbm(3, 4, 5), mid = fbm(11, 16, 4), fine = fbm(23, 128, 2), chipN = fbm(41, 12, 6, 0.65), streak = fbm(57, 6, 5)
  const spangle = kind === 'galv' ? cells(7, 22) : null
  const grains = kind === 'rubber' ? cells(9, 150) : null
  let tile = 1, bump = 1
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = y * N + x
      let r = base[0], g = base[1], b = base[2], rough = 0.5, metal = 0, h = 0
      const m = mid[i] - 0.5, f = fine[i] - 0.5, B = big[i] - 0.5
      if (kind === 'paint' || kind === 'steel') {
        // toz boya: portakal kabuğu dokusu, darbe kopukları → astar → pas
        const shade = 1 + B * 0.1 * (0.4 + wear) + f * 0.04
        r *= shade; g *= shade; b *= shade
        rough = 0.34 + m * 0.18 + wear * 0.22
        h = f * 0.25
        const edge = 0.79 - wear * 0.17
        const chip = chipN[i] * 0.75 + mid[(i * 3) % (N * N)] * 0.25
        if (chip > edge && wear > 0.08) {
          const deep = chip > edge + 0.025
          if (deep) { r = 92 + f * 90; g = 52 + f * 60; b = 32 + f * 40; rough = 0.82; metal = 0.25; h = -0.6 + f }
          else { r = 128; g = 124; b = 118; rough = 0.62; h = -0.35 }
        } else if (chip > edge - 0.05 && wear > 0.35) { r = r * 0.8 + 30; g = g * 0.8 + 16; b = b * 0.8 + 8 }
        if (kind === 'steel') { metal = Math.max(metal, 0.9); rough = 0.28 + m * 0.2 + wear * 0.2 }
        // ince çizikler
        if (hash(x >> 5, y, 77) > 1 - wear * 0.025) { r += 26; g += 26; b += 26; rough += 0.12 }
        tile = 0.9; bump = 2.2
      } else if (kind === 'galv') {
        const s = spangle![i] - 0.5
        const v = 1 + s * 0.22 * (1 - wear * 0.6) + B * 0.16
        r *= v; g *= v; b *= v * 1.01
        metal = 0.86 - wear * 0.25
        rough = 0.42 + s * 0.2 + wear * 0.25 + m * 0.1
        if (chipN[i] > 0.78 - wear * 0.12 && wear > 0.5) { r = 112; g = 74; b = 48; metal = 0.2; rough = 0.85 }
        h = f * 0.15; tile = 0.7; bump = 1.5
      } else if (kind === 'plastic') {
        // rotasyon kalıp PE: mat tanecik, güneşte solma, sürtünme izi
        const fade = Math.max(0, B + 0.12) * wear * 0.55
        r = r + (215 - r) * fade; g = g + (215 - g) * fade; b = b + (210 - b) * fade
        const v = 1 + f * 0.05
        r *= v; g *= v; b *= v
        rough = 0.36 + m * 0.16 + wear * 0.24
        if (hash(x >> 6, y, 31) > 1 - wear * 0.05) { r += 20; g += 20; b += 20; rough += 0.15; h -= 0.2 }
        h += f * 0.35; tile = 0.8; bump = 1.6
      } else if (kind === 'rubber') {
        const gr = grains![i]
        const fleck = gr > 0.9 ? 1.45 : gr < 0.25 ? 0.72 : 0.92 + gr * 0.2
        const v = fleck * (1 + B * 0.25 * wear)
        r *= v; g *= v; b *= v
        rough = 0.86 + f * 0.1
        h = gr * 1.6 + f * 0.6; tile = 0.6; bump = 2.6
      } else if (kind === 'rope') {
        const strand = Math.sin(((x * 10 + y * 24) / N) * Math.PI * 2)
        const v = 0.82 + strand * 0.2 + f * 0.35 - Math.max(0, B) * wear * 0.5
        r *= v; g *= v; b *= v
        rough = 0.9; h = strand * 1.5 + f; tile = 0.14; bump = 3
      } else if (kind === 'fabric') {
        const weave = (Math.sin((x / N) * Math.PI * 256) + Math.sin((y / N) * Math.PI * 256)) * 0.5
        const v = 1 + weave * 0.08 + B * 0.18 * wear
        r *= v; g *= v; b *= v
        rough = 0.82; h = weave; tile = 0.5; bump = 1.4
      } else {
        const v = 1 + B * 0.08 + f * 0.03
        r *= v; g *= v; b *= v
        rough = 0.55 + m * 0.15; h = f * 0.2
      }
      // ortak yağmur akıntısı kiri
      const run = Math.max(0, streak[((y >> 3) * N + x) % (N * N)] - 0.58) * wear * 0.9
      r *= 1 - run * 0.5; g *= 1 - run * 0.55; b *= 1 - run * 0.62
      const o = i * 4
      alb[o] = r; alb[o + 1] = g; alb[o + 2] = b; alb[o + 3] = 255
      arm[o] = 255 - Math.max(0, -h) * 60; arm[o + 1] = Math.min(1, Math.max(0.05, rough)) * 255; arm[o + 2] = metal * 255; arm[o + 3] = 255
      height[i] = h
    }
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const dx = (height[y * N + ((x + 1) % N)] - height[y * N + ((x + N - 1) % N)]) * bump * 0.35
      const dy = (height[((y + 1) % N) * N + x] - height[((y + N - 1) % N) * N + x]) * bump * 0.35
      const l = Math.hypot(dx, dy, 1), o = (y * N + x) * 4
      nor[o] = (-dx / l) * 127.5 + 127.5; nor[o + 1] = (dy / l) * 127.5 + 127.5; nor[o + 2] = (1 / l) * 127.5 + 127.5; nor[o + 3] = 255
    }
  return { map: canvasTex(size, alb, true), normal: canvasTex(size, nor, false), arm: canvasTex(size, arm, false), tile }
}

function maps(kind: MatKind, color: string, look: Look): Maps {
  const p = photo[kind]
  const wear = Math.round(look.wear * 5) / 5
  const size = [p ? (kind === 'paving' ? 2048 : 1024) : 512, 512, 256][look.lod]
  const key = p ? `${p[0]}.${size}.${GAIN[kind] ?? 1}.${kind === 'plaster'}` : `${kind}.${color}.${wear}.${size}`
  let m = cache.get(key)
  if (!m) {
    if (p)
      m = {
        // sıva boyanacağı için renksizleştirilip açılır
        map: imageTex(images.get(p[0] + '_diff')!, size, true, kind === 'plaster' ? 'grayscale(0.92) brightness(1.62)' : `brightness(${Math.pow(GAIN[kind] ?? 1, 0.46).toFixed(2)})`),
        normal: imageTex(images.get(p[0] + '_nor')!, size, false),
        arm: imageTex(images.get(p[0] + '_arm')!, size, false),
        tile: p[1],
      }
    else m = procedural(kind, color, wear, size)
    for (const t of [m.map, m.normal, m.arm]) {
      t.userData.mimeType = 'image/jpeg'
      t.wrapS = t.wrapT = THREE.RepeatWrapping
      t.anisotropy = 8
    }
    // kayıt sınırı: renk denemeleri belleği şişirmesin
    if (cache.size > 90) {
      const first = cache.keys().next().value!
      const old = cache.get(first)!
      old.map.dispose(); old.normal.dispose(); old.arm.dispose()
      cache.delete(first)
    }
    cache.set(key, m)
  }
  return m
}

export function material(kind: MatKind, color: string, look: Look): THREE.MeshStandardMaterial {
  const wet = look.wet
  if (kind === 'glass')
    return new THREE.MeshPhysicalMaterial({
      name: 'cam', color, roughness: 0.04 + look.dirt * 0.18, metalness: 0, transparent: true, opacity: 0.24 + look.dirt * 0.2,
      envMapIntensity: 1.6, clearcoat: 1, clearcoatRoughness: 0.03, side: THREE.DoubleSide, depthWrite: false, vertexColors: true,
    })
  if (kind === 'carpaint')
    return new THREE.MeshPhysicalMaterial({
      name: 'arac_boyasi', color, roughness: Math.max(0.08, (0.42 + look.dirt * 0.2) * look.gloss * (1 - wet * 0.6)), metalness: 0.12,
      clearcoat: 1 - look.wear * 0.5, clearcoatRoughness: 0.06 + look.wear * 0.2, envMapIntensity: 1.1, vertexColors: true,
    })
  if (kind === 'water')
    return new THREE.MeshPhysicalMaterial({ name: 'su', color, roughness: 0.03, transparent: true, opacity: 0.78, clearcoat: 1, envMapIntensity: 1.5, vertexColors: true })
  if (kind === 'light')
    return new THREE.MeshStandardMaterial({ name: 'isik', color, emissive: color, emissiveIntensity: 1.6, roughness: 0.3, vertexColors: true })
  if (kind === 'flat')
    return new THREE.MeshStandardMaterial({ name: 'duz', color, roughness: 0.55 * (1 - wet * 0.6), vertexColors: true })
  const m = maps(kind, color, look)
  const isPhoto = !!photo[kind]
  const mat = new THREE.MeshStandardMaterial({
    name: isPhoto ? kind : `${kind}_${color.slice(1)}`,
    color: isPhoto ? color : '#ffffff',
    vertexColors: true,
    map: m.map.clone(), normalMap: m.normal.clone(), aoMap: m.arm.clone(),
    roughness: 1, metalness: 1, envMapIntensity: 1,
  })
  mat.roughnessMap = mat.metalnessMap = mat.aoMap
  const rep = 1 / (m.tile * look.texScale)
  for (const t of [mat.map!, mat.normalMap!, mat.aoMap!]) t.repeat.set(rep, rep)
  mat.roughness = Math.max(0.05, look.gloss * (1 - wet * 0.72))
  if (kind === 'plaster') mat.aoMapIntensity = 0.35
  if (isPhoto) { mat.metalness = photo[kind]![2] }
  mat.color.multiplyScalar(1 - wet * (kind === 'sand' || kind === 'concrete' || kind === 'ground' || kind === 'rubber' ? 0.42 : 0.18))
  if (look.lod === 2) {
    mat.normalMap = null
    mat.aoMap = mat.roughnessMap = mat.metalnessMap = null
    mat.roughness = 0.75 * (1 - wet * 0.6)
    mat.metalness = kind === 'galv' || kind === 'steel' ? 0.7 : 0
  }
  return mat
}
