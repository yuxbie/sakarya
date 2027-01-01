import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { buildBus } from "./bus";
import { buildEnvironment, makeSky, PRESETS, type Weather } from "./environment";
import { setMaxTexture, canvas, toTex } from "./textures";
import { SPEC, HW, NOSE, X, AXLES } from "./spec";

export type View = "led" | "foto" | "sag" | "sol" | "on" | "arka" | "drone" | "ic" | "durak";

const VIEWS: Record<View, { p: [number, number, number]; t: [number, number, number]; fov: number }> = {
  led: { p: [NOSE + 3.35, 2.82, 0.001], t: [NOSE - 0.084, 2.82, 0], fov: 22 },
  foto: { p: [23, 2.1, 7.8], t: [4.5, 2.4, 0], fov: 32 },
  sag: { p: [1.5, 3.4, 28], t: [0, 0.4, 0], fov: 40 },
  sol: { p: [0, 8, -27], t: [0, 0.3, 0], fov: 40 },
  on: { p: [20.5, 1.9, 0.01], t: [10, 1.75, 0], fov: 28 },
  arka: { p: [-20.5, 2.4, 2.5], t: [-9, 1.6, 0], fov: 30 },
  drone: { p: [25, 19, 17], t: [0, 0.5, 0], fov: 38 },
  ic: { p: [X(2.5), 2.25, 0.05], t: [X(3.1), 2.1, 0.05], fov: 72 },
  durak: { p: [21, 2.9, 3.6], t: [4, 1.8, 1], fov: 40 },
};

function label(text: string) {
  const [c, g] = canvas(640, 128);
  g.fillStyle = "rgba(8,10,14,0.88)";
  g.beginPath();
  g.roundRect(4, 14, 632, 100, 24);
  g.fill();
  g.fillStyle = "#ffd54a";
  g.font = "700 58px 'Barlow Semi Condensed', sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 320, 66, 600);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: toTex(c), depthTest: false }));
  s.scale.set(4, 0.8, 1);
  s.renderOrder = 20;
  return s;
}

function buildDimensions() {
  const g = new THREE.Group();
  const mat = new THREE.LineBasicMaterial({ color: "#ffd54a", depthTest: false });
  const line = (a: THREE.Vector3, b: THREE.Vector3, tick: THREE.Vector3) => {
    const pts = [a, b, a.clone().sub(tick), a.clone().add(tick), b.clone().sub(tick), b.clone().add(tick)];
    const l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), mat);
    l.renderOrder = 19;
    g.add(l);
  };
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const dim = (a: THREE.Vector3, b: THREE.Vector3, tick: THREE.Vector3, text: string, off = V(0, 0, 0), s = 1) => {
    line(a, b, tick);
    const l = label(text);
    l.position.copy(a).lerp(b, 0.5).add(off);
    l.scale.multiplyScalar(s);
    g.add(l);
  };
  const up = V(0, 0.15, 0);
  dim(V(NOSE, 4, HW), V(-NOSE, 4, HW), up, "Uzunluk 20.995 m", V(0, 0.4, 0), 1.2);
  dim(V(NOSE + 0.7, 0, -HW), V(NOSE + 0.7, 0, HW), V(0.15, 0, 0), "Genişlik 2.540 m", V(0.5, 0.15, 0), 0.75);
  dim(V(-NOSE - 0.6, 0, HW), V(-NOSE - 0.6, SPEC.height, HW), V(0.15, 0, 0), "Yükseklik 3.245 m", V(-0.9, 0.3, 0), 0.85);
  const names = ["5.900 m", "7.385 m", "1.600 m"];
  for (let i = 0; i < 3; i++) dim(V(X(AXLES[i]), 0.06, HW + 0.7), V(X(AXLES[i + 1]), 0.06, HW + 0.7), V(0, 0, 0.15), names[i], V(0, 0, 0.5), i === 2 ? 0.55 : 0.8);
  dim(V(NOSE, 0.06, HW + 0.7), V(X(AXLES[0]), 0.06, HW + 0.7), V(0, 0, 0.15), "2.700 m", V(0, 0, 1.1), 0.65);
  dim(V(X(AXLES[3]), 0.06, HW + 0.7), V(-NOSE, 0.06, HW + 0.7), V(0, 0, 0.15), "3.410 m", V(0, 0, 1.1), 0.65);
  g.visible = false;
  return g;
}

export function createViewer(el: HTMLElement, ledText: string) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 2));
  renderer.setSize(el.clientWidth, el.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  el.appendChild(renderer.domElement);
  setMaxTexture(small ? Math.min(4096, renderer.capabilities.maxTextureSize) : renderer.capabilities.maxTextureSize);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.08, 1600);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.maxDistance = 120;
  controls.maxPolarAngle = Math.PI * 0.52;

  const rig = buildBus(ledText);
  const busRoot = new THREE.Group();
  busRoot.add(rig.group);
  scene.add(busRoot);
  const env = buildEnvironment();
  scene.add(env.root);
  const dims = buildDimensions();
  busRoot.add(dims);

  // temas gölgesi
  const [sc, sg] = canvas(512, 96);
  sg.filter = "blur(10px)";
  sg.fillStyle = "#000";
  sg.fillRect(20, 18, 472, 60);
  const contact = new THREE.Mesh(
    new THREE.PlaneGeometry(SPEC.length + 1.4, SPEC.width + 0.8),
    new THREE.MeshBasicMaterial({ map: toTex(sc), transparent: true, opacity: 0.55, depthWrite: false }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.012;
  busRoot.add(contact);

  const sky = makeSky();
  scene.add(sky);
  const hemi = new THREE.HemisphereLight("#cfe3ff", "#6a6459", 0.7);
  const sun = new THREE.DirectionalLight("#fff", 2);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 2048 : 4096);
  Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 16, bottom: -16, near: 10, far: 120 });
  sun.shadow.bias = -0.0002;
  sun.shadow.normalBias = 0.035;
  sun.shadow.radius = 2.5;
  scene.add(hemi, sun, sun.target);

  const pmrem = new THREE.PMREMGenerator(renderer);
  let envRT: THREE.WebGLRenderTarget | null = null;
  const envScene = new THREE.Scene();
  const envGround = new THREE.Mesh(new THREE.CircleGeometry(600, 32), new THREE.MeshBasicMaterial({ color: "#55564f" }));
  envGround.rotation.x = -Math.PI / 2;
  envGround.position.y = -2;
  const envTrees = new THREE.Mesh(new THREE.CylinderGeometry(60, 60, 10, 48, 1, true), new THREE.MeshBasicMaterial({ color: "#3d4a35", side: THREE.BackSide }));
  envScene.add(new THREE.Mesh(sky.geometry, sky.material), envGround, envTrees);

  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.1, 0.35, 1.2);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const setWeather = (w: Weather) => {
    const p = PRESETS[w];
    const u = (sky.material as THREE.ShaderMaterial).uniforms;
    u.top.value.set(p.top);
    u.hor.value.set(p.hor);
    u.cloud.value.set(p.cloud);
    u.shade.value.set(p.shade);
    u.sun.value.set(p.sun);
    u.dir.value.set(...p.dir).normalize();
    u.cover.value = p.cover;
    sun.color.set(p.sun);
    sun.intensity = p.sunI;
    hemi.intensity = p.hemi;
    renderer.toneMappingExposure = p.exposure;
    scene.fog = new THREE.Fog(p.fog, 120, 560);
    (envGround.material as THREE.MeshBasicMaterial).color.set("#55564f").multiplyScalar(1 - p.night * 0.9);
    (envTrees.material as THREE.MeshBasicMaterial).color.set("#3d4a35").multiplyScalar(1 - p.night * 0.9);
    envRT?.dispose();
    envRT = pmrem.fromScene(envScene, 0, 0.1, 1200);
    scene.environment = envRT.texture;
    scene.environmentIntensity = p.env;
    rig.setNight(p.night);
    env.setNight(p.night);
    bloom.strength = 0.06 + p.night * 0.35;
  };

  let baseFov = 34;
  const applyFov = () => {
    const a = camera.aspect;
    const need = 1.45;
    camera.fov = a < need && baseFov < 60 ? THREE.MathUtils.radToDeg(2 * Math.atan((Math.tan(THREE.MathUtils.degToRad(baseFov) / 2) * need) / a)) : baseFov;
    camera.fov = Math.min(camera.fov, 85);
    camera.updateProjectionMatrix();
  };
  const resize = () => {
    const w = el.clientWidth;
    const h = el.clientHeight;
    renderer.setSize(w, h);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
    camera.aspect = w / h;
    applyFov();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(el);

  let tween: { t: number; p0: THREE.Vector3; t0: THREE.Vector3; p1: THREE.Vector3; t1: THREE.Vector3; f0: number; f1: number } | null = null;
  let offset = 0;
  const setView = (v: View, instant = false) => {
    const s = VIEWS[v];
    const shift = new THREE.Vector3(offset, 0, 0);
    const p1 = new THREE.Vector3(...s.p).add(shift);
    const t1 = new THREE.Vector3(...s.t).add(shift);
    controls.minDistance = v === "ic" ? 0.1 : 3;
    controls.maxPolarAngle = v === "ic" ? Math.PI * 0.85 : Math.PI * 0.52;
    const inside = v === "ic" || camera.position.distanceTo(controls.target) < 1.5;
    if (instant || inside) {
      camera.position.copy(p1);
      controls.target.copy(t1);
      baseFov = s.fov;
      applyFov();
      tween = null;
    } else tween = { t: 0, p0: camera.position.clone(), t0: controls.target.clone(), p1, t1, f0: baseFov, f1: s.fov };
  };

  let doorTarget = 0;
  let door = 0;
  let driving = false;
  let speed = 0;
  const timer = new THREE.Timer();
  let raf = 0;
  const loop = (time: number) => {
    raf = requestAnimationFrame(loop);
    timer.update(time);
    const raw = timer.getDelta();
    const dt = Math.min(raw, 0.05);
    if (tween) {
      tween.t = Math.min(1, tween.t + raw / 1.1);
      const k = tween.t * tween.t * (3 - 2 * tween.t);
      camera.position.lerpVectors(tween.p0, tween.p1, k);
      controls.target.lerpVectors(tween.t0, tween.t1, k);
      baseFov = THREE.MathUtils.lerp(tween.f0, tween.f1, k);
      applyFov();
      if (tween.t >= 1) tween = null;
    }
    door += THREE.MathUtils.clamp(doorTarget - door, -dt * 0.7, dt * 0.7);
    rig.setDoors(door * door * (3 - 2 * door));
    // sürüş: kapılar tamamen kapanmadan hareket yok
    const want = driving && door < 0.01 ? 9 : 0;
    speed += THREE.MathUtils.clamp(want - speed, -dt * 5, dt * 2.5);
    if (speed > 0.001) {
      let step = speed * dt;
      rig.spin(step);
      if (offset + step > 110) step -= 150;
      offset += step;
      busRoot.position.x = offset;
      camera.position.x += step;
      controls.target.x += step;
      if (tween) for (const v of [tween.p0, tween.p1, tween.t0, tween.t1]) v.x += step;
    }
    rig.group.position.y = speed > 0.1 ? Math.sin(time * 0.017) * 0.0035 : 0;
    sun.target.position.set(offset, 0, 0);
    sun.position.copy((sky.material as THREE.ShaderMaterial).uniforms.dir.value).multiplyScalar(60).add(sun.target.position);
    sky.position.copy(camera.position);
    controls.update();
    // sol taraftan bakarken ağaçlar görüşü kapatmasın
    env.leftTrees.visible = camera.position.z > -9;
    if (camera.position.y < 0.25) camera.position.y = 0.25;
    composer.render();
  };

  resize();
  setWeather("bulutlu");
  setView("foto", true);
  raf = requestAnimationFrame(loop);

  const save = (blob: Blob, name: string) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };

  return {
    setView,
    setWeather,
    setDoors: (open: boolean) => (doorTarget = open ? 1 : 0),
    setDriving: (v: boolean) => (driving = v),
    setStation: (v: boolean) => {
      env.station.visible = v;
      env.station.position.x = offset;
    },
    setDims: (v: boolean) => (dims.visible = v),
    setRotate: (v: boolean) => {
      controls.autoRotate = v;
      controls.autoRotateSpeed = 0.7;
    },
    setLed: rig.setLed,
    screenshot: () => {
      composer.render();
      renderer.domElement.toBlob((b) => b && save(b, "sakarya-metrobus.png"));
    },
    exportGLB: async () => {
      const copy = rig.group.clone(true);
      const lights: THREE.Object3D[] = [];
      copy.traverse((o) => (o as THREE.Light).isLight && lights.push(o));
      lights.forEach((l) => l.removeFromParent());
      const data = (await new GLTFExporter().parseAsync(copy, { binary: true, maxTextureSize: 4096 })) as ArrayBuffer;
      save(new Blob([data], { type: "model/gltf-binary" }), "sakarya-metrobus-1-1.glb");
    },
    dispose: () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      composer.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
