// Poly Haven (CC0) doku, HDRI ve taranmış modelleri indirir; oyun için LOD0/1/2 GLB üretir.
// Kullanım: node tools/fetch-assets.mjs [tex|hdr|scan] [id...]
// Gerekli: @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
const require = createRequire((process.env.TOOLS || process.cwd()) + '/x.js')
const sharp = require('sharp')
const { NodeIO } = require('@gltf-transform/core')
const { ALL_EXTENSIONS } = require('@gltf-transform/extensions')
const F = require('@gltf-transform/functions')
const { MeshoptSimplifier, MeshoptEncoder, MeshoptDecoder } = require('meshoptimizer')

const OUT = 'public/assets'
const get = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(r.status + ' ' + url); return Buffer.from(await r.arrayBuffer()) }
const files = async (id) => (await fetch('https://api.polyhaven.com/files/' + id)).json()

// id: [kısa ad, çözünürlük]
export const TEXTURES = {
  fine_grained_wood: ['wood', 1024], weathered_planks: ['planks', 1024], brushed_concrete: ['concrete', 1024],
  rusty_metal_02: ['rust', 1024], bark_platanus: ['bark', 1024], concrete_pavement_02: ['paving', 2048],
  sandy_gravel_02: ['sand', 1024], forrest_ground_01: ['ground', 1024], granite_tile: ['granite', 1024],
  rough_plaster_03: ['plaster', 1024], asphalt_02: ['asphalt', 1024], roof_tiles_14: ['rooftile', 1024],
}
export const HDRIS = { kloofendal_48d_partly_cloudy_puresky: 'day', venice_sunset: 'evening' }
// id: [LOD0 üçgen hedefi, doku boyutu]
export const SCANS = {
  tree_small_02: [180000, 1024], island_tree_02: [160000, 1024], shrub_02: [30000, 512], shrub_04: [30000, 512],
  grass_medium_01: [12000, 512], flower_gazania: [16000, 512], periwinkle_plant: [20000, 512],
  wooden_picnic_table: [20000, 1024], painted_wooden_bench: [20000, 1024], modular_street_seating: [30000, 1024],
  street_lamp_01: [20000, 1024], metal_trash_can: [16000, 1024], exterior_aircon_unit: [20000, 1024],
  security_camera_01: [14000, 512], modular_chainlink_fence: [40000, 1024], water_manhole_cover: [8000, 1024],
  concrete_road_barrier: [16000, 1024], fire_hydrant: [24000, 1024], utility_box_01: [6000, 1024],
  stone_fire_pit: [8000, 1024], boulder_01: [20000, 1024], plastic_monobloc_chair_01: [6000, 512],
  planter_box_02: [12000, 512], outdoor_table_chair_set_01: [16000, 512],
}

async function texture(id) {
  const [name, size] = TEXTURES[id]
  if (fs.existsSync(`${OUT}/tex/${name}_arm.webp`)) return
  const f = await files(id)
  const res = size > 1024 ? '2k' : '1k'
  for (const [key, out] of [['Diffuse', 'diff'], ['nor_gl', 'nor'], ['arm', 'arm']]) {
    const url = f[key]?.[res]?.jpg?.url
    if (!url) { console.log('eksik', id, key); continue }
    await sharp(await get(url)).resize(size, size).webp({ quality: out === 'nor' ? 88 : 80 }).toFile(`${OUT}/tex/${name}_${out}.webp`)
  }
  console.log('doku', name)
}
async function hdri(id) {
  const out = `${OUT}/hdr/${HDRIS[id]}.hdr`
  if (fs.existsSync(out)) return
  const f = await files(id)
  fs.writeFileSync(out, await get(f.hdri['1k'].hdr.url))
  console.log('hdr', id)
}

const triangles = (doc) => {
  let n = 0
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) n += (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3
  return Math.round(n)
}
async function scan(id) {
  const [budget, tex] = SCANS[id]
  if (fs.existsSync(`${OUT}/scan/${id}_LOD2.glb`)) return
  const f = await files(id)
  const g = f.gltf['1k'].gltf
  const dir = fs.mkdtempSync('/tmp/ph-')
  fs.writeFileSync(path.join(dir, 'm.gltf'), await get(g.url))
  for (const [rel, v] of Object.entries(g.include)) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true })
    fs.writeFileSync(path.join(dir, rel), await get(v.url))
  }
  await MeshoptEncoder.ready
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })
  const meta = { id, source: 'https://polyhaven.com/a/' + id, license: 'CC0', lods: [] }
  for (const [lod, ratio, size] of [[0, 1, tex], [1, 0.28, tex / 2], [2, 0.07, Math.max(128, tex / 4)]]) {
    const doc = await io.read(path.join(dir, 'm.gltf'))
    await doc.transform(F.weld())
    meta.sourceTriangles = triangles(doc)
    const target = Math.min(1, (budget * ratio) / meta.sourceTriangles)
    if (target < 0.98) await doc.transform(F.simplify({ simplifier: MeshoptSimplifier, ratio: target, error: [0.004, 0.02, 0.08][lod], lockBorder: false }))
    // yaprak kartları hata sınırında takılırsa gevşek (sloppy) sadeleştirme
    if (triangles(doc) > budget * ratio * 1.6) {
      for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
        const pos = p.getAttribute('POSITION'), ind = p.getIndices()
        const src = new Uint32Array(ind.getArray())
        const verts = new Float32Array(pos.getCount() * 3), el = []
        for (let i = 0; i < pos.getCount(); i++) { pos.getElement(i, el); verts.set(el, i * 3) }
        const want = Math.min(src.length, Math.max(36, Math.floor((src.length * Math.min(1, (budget * ratio) / triangles(doc))) / 3) * 3))
        const [out] = MeshoptSimplifier.simplifySloppy(src, verts, 3, null, want, 0.05)
        if (out.length >= 36) ind.setArray(new Uint32Array(out))
      }
    }
    await doc.transform(F.prune(), F.textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [size, size], quality: 82 }), F.reorder({ encoder: MeshoptEncoder }), F.quantize(), F.dedup())
    const { EXTMeshoptCompression } = require('@gltf-transform/extensions')
    doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE })
    const bytes = await io.writeBinary(doc)
    fs.writeFileSync(`${OUT}/scan/${id}_LOD${lod}.glb`, bytes)
    meta.lods.push({ lod, triangles: triangles(doc), bytes: bytes.length, texture: size })
  }
  fs.writeFileSync(`${OUT}/scan/${id}.json`, JSON.stringify(meta))
  fs.rmSync(dir, { recursive: true, force: true })
  console.log('model', id, meta.sourceTriangles, meta.lods.map((l) => l.triangles + '/' + (l.bytes / 1e6).toFixed(2) + 'MB').join(' '))
}

const [kind, ...ids] = process.argv.slice(2)
for (const [k, table, fn] of [['tex', TEXTURES, texture], ['hdr', HDRIS, hdri], ['scan', SCANS, scan]]) {
  if (kind && kind !== k) continue
  for (const id of ids.length ? ids : Object.keys(table)) await fn(id).catch((e) => console.log('HATA', id, e.message, String(e.stack).split('\n').slice(1,5).join(' | ')))
}
