import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { assetUrl } from './assets'
import { Builder } from './builder'
import { material, preloadPhotos, type Look } from './tex'
import type { AssetDef, P, Values } from './types'
import { GLOBAL } from './types'

export type Light = 'gunduz' | 'aksam' | 'yagmur' | 'studyo'
export type Stats = { triangles: number; calls: number; materials: number; frameMs: number; buildMs: number; size: [number, number, number]; lod: number; colliders: number }
export type Collider = { p: THREE.Vector3; s: [number, number, number]; q: THREE.Quaternion }
export type Built = { object: THREE.Group; colliders: Collider[] }
export type SceneItem = { def: AssetDef; values?: Values; at: [number, number, number]; rot?: number }

export function reader(def: AssetDef, values: Values): P {
  const defs = new Map([...GLOBAL, ...(def.kind === 'proc' ? def.params : [])].map((p) => [p.k, p.def]))
  const get = (k: string) => {
    if (!defs.has(k)) throw new Error(`${def.id}: tanımsız parametre ${k}`)
    return values[k] ?? defs.get(k)!
  }
  return { n: (k) => Number(get(k)), c: (k) => String(get(k)), b: (k) => Boolean(get(k)), s: (k) => String(get(k)) }
}
export function lookOf(values: Values, lod: number): Look {
  const n = (k: string) => Number(values[k] ?? GLOBAL.find((p) => p.k === k)!.def)
  return { wear: n('wear'), dirt: n('dirt'), wet: n('wet'), gloss: n('gloss'), texScale: n('texScale'), lod }
}

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const scanCache = new Map<string, Promise<THREE.Group>>()
function loadModel(def: Exclude<AssetDef, { kind: 'proc' }>, lod: number) {
  const key = def.kind === 'glb' ? def.url : `scan/${def.scan}_LOD${lod}.glb`
  let p = scanCache.get(key)
  if (!p) {
    p = (def.kind === 'glb' ? Promise.resolve(key) : assetUrl(key)).then((u) => loader.loadAsync(u)).then((g) => g.scene)
    p.catch(() => scanCache.delete(key))
    scanCache.set(key, p)
  }
  return p
}

let photos: Promise<void> | null = null

export async function buildAsset(def: AssetDef, values: Values, lod: number): Promise<Built> {
  await (photos ??= preloadPhotos())
  const look = lookOf(values, lod)
  if (def.kind === 'proc') {
    const p = reader(def, values)
    const b = new Builder(lod, p.n('seed'))
    def.build(b, p)
    const object = b.build(look)
    object.name = `${def.id}_LOD${lod}`
    return { object, colliders: b.allColliders() }
  }
  const src = await loadModel(def, lod)
  const object = new THREE.Group()
  const inner = src.clone(true)
  const scale = Number(values.scale ?? 1)
  const tint = new THREE.Color(String(values.tint ?? '#ffffff'))
  inner.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    if (def.kind === 'glb') {
      m.userData.shared = true
      m.castShadow = m.receiveShadow = true
      return
    }
    const mat = (m.material as THREE.MeshStandardMaterial).clone()
    mat.color.multiply(tint).multiplyScalar(1 - look.wet * 0.25).lerp(new THREE.Color('#8a7a62'), look.dirt * 0.14)
    mat.roughness = Math.min(1, mat.roughness * look.gloss * (1 - look.wet * 0.72))
    if (mat.transparent || mat.alphaTest > 0) {
      mat.transparent = false
      mat.alphaTest = 0.4
      mat.side = THREE.DoubleSide
    }
    // GLB aktarımında PNG şişmesin; alfa kesmeli renk dokusu PNG kalır
    for (const t of [mat.map, mat.normalMap, mat.roughnessMap, mat.aoMap]) if (t && !(t === mat.map && mat.alphaTest > 0)) t.userData.mimeType = 'image/jpeg'
    mat.color.r = Math.min(1, mat.color.r); mat.color.g = Math.min(1, mat.color.g); mat.color.b = Math.min(1, mat.color.b)
    m.material = mat
    m.castShadow = m.receiveShadow = true
  })
  if (def.kind === 'scan') inner.scale.setScalar(scale * (def.fit ?? 1))
  // pivot: taban ortası
  const box = new THREE.Box3().setFromObject(inner)
  const c = box.getCenter(new THREE.Vector3())
  inner.position.set(-c.x, -box.min.y, -c.z)
  object.add(inner)
  object.name = `${def.id}_LOD${lod}`
  const s = box.getSize(new THREE.Vector3())
  // bitkide yalnız gövde çarpışır
  const plant = def.pack.startsWith('P06')
  const colliders: Collider[] = [{ p: new THREE.Vector3(0, plant ? s.y * 0.25 : s.y / 2, 0), s: plant ? [0.35, s.y * 0.5, 0.35] : [s.x, s.y, s.z], q: new THREE.Quaternion() }]
  return { object, colliders }
}

export function countTriangles(o: THREE.Object3D) {
  let n = 0
  o.traverse((c) => {
    const m = c as THREE.InstancedMesh
    if (!m.isMesh) return
    const g = m.geometry
    n += ((g.index?.count ?? g.attributes.position.count) / 3) * (m.isInstancedMesh ? m.count : 1)
  })
  return Math.round(n)
}

export function disposeObject(o: THREE.Object3D) {
  o.traverse((c) => {
    const m = c as THREE.Mesh
    if (!m.isMesh) return
    // taranmış modellerin geometri/dokuları önbellekte paylaşılır
    if (!m.userData.shared) for (const mat of Array.isArray(m.material) ? m.material : [m.material]) mat.dispose()
  })
}

export function createViewer(host: HTMLElement, onStats: (s: Stats) => void) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  host.appendChild(renderer.domElement)
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(36, 1, 0.05, 600)
  camera.position.set(5, 3, 6)
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.maxPolarAngle = Math.PI * 0.52

  const sun = new THREE.DirectionalLight('#fff2de', 3)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.00015
  sun.shadow.normalBias = 0.012
  sun.shadow.radius = 3
  scene.add(sun, sun.target)

  const pmrem = new THREE.PMREMGenerator(renderer)
  const room = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  const envs = new Map<string, Promise<{ env: THREE.Texture; sky: THREE.Texture }>>()
  const loadEnv = (name: string) => {
    let p = envs.get(name)
    if (!p) {
      p = assetUrl(`hdr/${name}.hdr`).then((u) => new RGBELoader().loadAsync(u)).then((t) => {
        t.mapping = THREE.EquirectangularReflectionMapping
        return { env: pmrem.fromEquirectangular(t).texture, sky: t }
      })
      envs.set(name, p)
    }
    return p
  }

  const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 96).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#888' }))
  ground.receiveShadow = true
  ground.position.y = -0.002
  scene.add(ground)
  let light: Light = 'gunduz'
  function groundMaterial() {
    const wet = light === 'yagmur' ? 0.9 : 0
    ;(ground.material as THREE.Material).dispose()
    if (light === 'studyo') {
      ground.material = new THREE.MeshStandardMaterial({ color: '#77787a', roughness: 0.9 })
      return
    }
    const m = material('paving', '#b9b6ae', { wear: 0, dirt: 0, wet, gloss: 1, texScale: 1, lod: 0 })
    m.vertexColors = false
    m.aoMap = null
    const g = ground.geometry
    const uv = g.attributes.uv, pos = g.attributes.position
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i), pos.getZ(i))
    uv.needsUpdate = true
    ground.material = m
  }

  async function setLight(l: Light) {
    light = l
    await (photos ??= preloadPhotos())
    groundMaterial()
    const dir = l === 'aksam' ? [-0.8, 0.3, 0.45] : [0.5, 0.75, 0.55]
    sunDir.set(dir[0], dir[1], dir[2]).normalize()
    sun.color.set(l === 'aksam' ? '#ffb066' : l === 'yagmur' ? '#cfd8e6' : '#fff1dc')
    sun.intensity = l === 'aksam' ? 3.2 : l === 'yagmur' ? 0.9 : l === 'studyo' ? 2 : 3
    renderer.toneMappingExposure = l === 'aksam' ? 0.9 : 1
    placeSun()
    invalidate()
    if (l === 'studyo') {
      scene.environment = room
      scene.background = new THREE.Color('#3a3c40')
      scene.environmentIntensity = 0.75
      return
    }
    try {
      const { env, sky } = await loadEnv(l === 'aksam' ? 'evening' : 'day')
      if (light !== l) return
      scene.environment = env
      scene.background = sky
      scene.backgroundBlurriness = 0.04
      scene.environmentIntensity = l === 'yagmur' ? 0.75 : l === 'aksam' ? 0.7 : 0.9
      scene.backgroundIntensity = l === 'yagmur' ? 0.55 : 1
      invalidate()
    } catch {
      scene.environment = room
      scene.background = new THREE.Color('#9db4c9')
    }
  }

  const sunDir = new THREE.Vector3(0.5, 0.75, 0.55).normalize()
  let focus = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2)
  function placeSun() {
    const r = Math.max(2, focus.radius * 1.4)
    sun.target.position.copy(focus.center)
    sun.position.copy(focus.center).addScaledVector(sunDir, r * 3)
    const c = sun.shadow.camera
    c.left = c.bottom = -r
    c.right = c.top = r
    c.near = 0.1
    c.far = r * 6
    c.updateProjectionMatrix()
  }

  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 })
  const composer = new EffectComposer(renderer, target)
  composer.addPass(new RenderPass(scene, camera))
  const gtao = new GTAOPass(scene, camera, 1, 1)
  gtao.updateGtaoMaterial({ radius: 0.28, distanceExponent: 1.6, thickness: 0.5, scale: 1.1 })
  gtao.blendIntensity = 0.8
  composer.addPass(gtao)
  composer.addPass(new OutputPass())
  let ao = true

  let dirty = 4
  function resize() {
    const w = host.clientWidth || 1, h = host.clientHeight || 1
    renderer.setSize(w, h)
    composer.setSize(w, h)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    dirty = 4
  }
  const ro = new ResizeObserver(resize)
  ro.observe(host)
  resize()

  const content = new THREE.Group()
  const overlay = new THREE.Group()
  const human = makeHuman()
  human.visible = false
  scene.add(content, overlay, human)
  let colliders: Collider[] = []
  let wire = false, animate = true, showCol = false, lodMode: number | 'auto' = 0
  let current: { items: SceneItem[] } | null = null
  let token = 0, shownLod = 0, buildMs = 0

  function lodFor() {
    if (current?.items.length === 1 && current.items[0].def.kind === 'glb') return 0
    if (lodMode !== 'auto') return lodMode
    const d = camera.position.distanceTo(focus.center) / Math.max(0.5, focus.radius)
    return d < 5 ? 0 : d < 11 ? 1 : 2
  }

  async function rebuild() {
    if (!current) return
    const mine = ++token
    const lod = lodFor()
    const t0 = performance.now()
    const built = await Promise.all(current.items.map(async (it) => ({ it, b: await buildAsset(it.def, it.values ?? {}, lod) })))
    if (mine !== token) return
    buildMs = performance.now() - t0
    shownLod = lod
    for (const c of [...content.children]) { disposeObject(c); content.remove(c) }
    colliders = []
    for (const { it, b } of built) {
      b.object.position.set(...it.at)
      b.object.rotation.y = it.rot ?? 0
      content.add(b.object)
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), it.rot ?? 0)
      colliders.push(...b.colliders.map((c) => ({ p: c.p.clone().applyQuaternion(q).add(new THREE.Vector3(...it.at)), s: c.s, q: q.clone().multiply(c.q) })))
    }
    applyWire()
    drawColliders()
    const box = new THREE.Box3().setFromObject(content)
    focus = box.getBoundingSphere(new THREE.Sphere())
    human.position.set(box.max.x + 0.55, 0, Math.min(box.max.z, 1))
    placeSun()
    invalidate(true)
  }

  function applyWire() {
    content.traverse((o) => {
      const m = o as THREE.Mesh
      if (m.isMesh) (m.material as THREE.MeshStandardMaterial).wireframe = wire
    })
  }
  function drawColliders() {
    overlay.clear()
    if (!showCol) return
    const mat = new THREE.LineBasicMaterial({ color: '#37ff8b' })
    const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1))
    for (const c of colliders) {
      const l = new THREE.LineSegments(edges, mat)
      l.position.copy(c.p)
      l.quaternion.copy(c.q)
      l.scale.set(...c.s)
      overlay.add(l)
    }
  }

  function frameView(yaw = 0.65, pitch = 0.28, zoom = 1) {
    const box = new THREE.Box3().setFromObject(content)
    if (box.isEmpty()) return
    const s = box.getBoundingSphere(new THREE.Sphere())
    const fov = (camera.fov * Math.PI) / 180
    const fit = Math.min(1, camera.aspect)
    const d = (s.radius / Math.sin(fov / 2) / fit) * 0.92 * zoom
    controls.target.copy(s.center)
    camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(d).add(s.center)
    controls.update()
  }

  // yalnız bir şey değişince çizilir: pil ve zayıf cihaz için
  let raf = 0, last = performance.now(), time = 0, drawMs = 0, statsDue = false
  function render() {
    if (ao && !wire) composer.render()
    else renderer.render(scene, camera)
  }
  const moving = () => { let n = false; content.traverse((o) => { const a = o.userData.anim; if (a && (a.amp === undefined ? a.speed : a.amp)) n = true }); return n }
  function tick(now: number) {
    raf = requestAnimationFrame(tick)
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    const changed = controls.update()
    if (lodMode === 'auto' && current && lodFor() !== shownLod) { shownLod = lodFor(); rebuild() }
    const play = animate && moving()
    if (!changed && !play && dirty <= 0) return
    dirty--
    if (play) time += dt
    content.traverse((o) => {
      const a = o.userData.anim
      if (!a) return
      if (a.amp === undefined) o.rotation[a.axis as 'y'] = time * a.speed
      else o.rotation[a.axis as 'x'] = animate ? Math.sin(time * a.speed + (a.phase ?? 0)) * a.amp : 0
    })
    const t0 = performance.now()
    render()
    drawMs = drawMs ? drawMs * 0.8 + (performance.now() - t0) * 0.2 : performance.now() - t0
    if (statsDue) {
      statsDue = false
      const size = new THREE.Box3().setFromObject(content).getSize(new THREE.Vector3())
      const mats = new Set<THREE.Material>()
      let meshes = 0
      content.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { meshes++; mats.add(m.material as THREE.Material) } })
      onStats({ triangles: countTriangles(content), calls: meshes, materials: mats.size, frameMs: drawMs, buildMs, size: [size.x, size.y, size.z], lod: shownLod, colliders: colliders.length })
    }
  }
  const invalidate = (stats = false) => { dirty = Math.max(dirty, 4); if (stats) statsDue = true }
  raf = requestAnimationFrame(tick)
  setLight('gunduz')

  async function exportGLB(def: AssetDef, values: Values, mode: 'lod' | 'paket') {
    const root = new THREE.Group()
    root.name = def.id
    const lods = mode === 'paket' ? [0, 1, 2] : [shownLod]
    let cols: Collider[] = []
    for (const l of lods) {
      const b = await buildAsset(def, values, l)
      if (l === lods[0]) cols = b.colliders
      root.add(b.object)
    }
    if (mode === 'paket') {
      const cm = new THREE.MeshBasicMaterial({ name: 'carpisma', visible: false })
      cols.forEach((c, i) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(...c.s), cm)
        m.name = `UCX_${def.id}_LOD0_${String(i).padStart(2, '0')}`
        m.position.copy(c.p)
        m.quaternion.copy(c.q)
        root.add(m)
      })
    }
    root.userData = { id: def.id, unit: 'm', up: 'Y', values }
    const data = await new GLTFExporter().parseAsync(root, { binary: true, onlyVisible: false, maxTextureSize: 2048 })
    return new Blob([data as ArrayBuffer], { type: 'model/gltf-binary' })
  }

  async function measure(def: AssetDef) {
    const tris: number[] = []
    let calls = 0, colliders = 0, ms = 0, title = def.title
    for (const lod of [0, 1, 2]) {
      const t = performance.now()
      const b = await buildAsset(def, {}, lod)
      if (lod === 0) {
        ms = Math.round(performance.now() - t)
        colliders = b.colliders.length
        b.object.traverse((o) => { if ((o as THREE.Mesh).isMesh) calls++ })
      }
      tris.push(countTriangles(b.object))
      disposeObject(b.object)
    }
    return { title, tris, calls, colliders, ms } as { title: string; tris: number[]; calls: number; colliders: number; ms: number; glb?: string; mb?: string; meshes?: number }
  }
  /** GLB paketini dışa aktarır, yeniden içe aktarır ve doğrulama için base64 döndürür */
  async function roundTrip(def: AssetDef) {
    const blob = await exportGLB(def, {}, 'paket')
    const back = await loader.parseAsync(await blob.arrayBuffer(), '')
    let meshes = 0
    back.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes++ })
    const glb = await new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.readAsDataURL(blob) })
    return { glb, mb: (blob.size / 1e6).toFixed(2), meshes }
  }

  return {
    measure,
    roundTrip,
    /** Karşılaştırma: dışarıdan bir GLB'yi aynı ışık ve kamerayla gösterir */
    async showExternal(url: string) {
      current = null
      token++
      const g = await loader.loadAsync(url)
      for (const c of [...content.children]) content.remove(c)
      g.scene.traverse((o) => { o.castShadow = o.receiveShadow = true })
      content.add(g.scene)
      focus = new THREE.Box3().setFromObject(content).getBoundingSphere(new THREE.Sphere())
      placeSun()
      frameView()
    },
    async show(items: SceneItem[], reframe = true) {
      current = { items }
      await rebuild()
      if (reframe) frameView()
    },
    setLight,
    setLod(v: number | 'auto') { lodMode = v; return rebuild() },
    setWire(v: boolean) { wire = v; applyWire(); invalidate() },
    setAnimate(v: boolean) { animate = v; invalidate() },
    setColliders(v: boolean) { showCol = v; drawColliders(); invalidate() },
    setHuman(v: boolean) { human.visible = v; invalidate() },
    setAO(v: boolean) { ao = v; invalidate() },
    frame: frameView,
    render,
    exportGLB,
    screenshot: () => { render(); return renderer.domElement.toDataURL('image/jpeg', 0.92) },
    dispose() {
      cancelAnimationFrame(raf)
      ro.disconnect()
      controls.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}

// ölçek referansı: 1,75 m
function makeHuman() {
  const g = new THREE.Group()
  const m = new THREE.MeshStandardMaterial({ color: '#c9ccd1', roughness: 0.8, transparent: true, opacity: 0.55 })
  const add = (geo: THREE.BufferGeometry, x: number, y: number) => { const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, 0); g.add(mesh) }
  add(new THREE.SphereGeometry(0.115, 24, 16), 0, 1.635)
  add(new THREE.CapsuleGeometry(0.17, 0.44, 8, 16), 0, 1.17)
  for (const s of [-1, 1]) {
    add(new THREE.CapsuleGeometry(0.075, 0.72, 6, 12), s * 0.095, 0.44)
    add(new THREE.CapsuleGeometry(0.048, 0.6, 6, 12), s * 0.24, 1.11)
  }
  return g
}
