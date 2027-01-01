import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { buildBus, type BusRig } from "./bus/build";
import { SPECS, type BusId } from "./bus/specs";

export type View = "capraz" | "on" | "sag" | "sol" | "arka" | "ust";

const DIRS: Record<View, [number, number, number]> = {
  capraz: [0.8, 0.22, 0.56],
  on: [1, 0.04, 0],
  sag: [0, 0.06, 1],
  sol: [0, 0.06, -1],
  arka: [-1, 0.14, 0.34],
  ust: [0.35, 0.8, 0.5],
};

export function createViewer(el: HTMLElement) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.9;
  el.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#c9ced4");
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.02).texture;
  scene.environmentIntensity = 0.75;

  const sun = new THREE.DirectionalLight("#ffffff", 1.5);
  sun.position.set(9, 16, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 10, bottom: -10 });
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);

  const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 64), new THREE.ShadowMaterial({ opacity: 0.28 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 500);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI * 0.52;
  controls.minDistance = 2;
  controls.maxDistance = 120;

  let rig: BusRig | null = null;
  let view: View = "capraz";
  let doorT = 0;
  let doorTarget = 0;

  function frame(v: View) {
    view = v;
    if (!rig) return;
    const sp = rig.spec;
    const dir = new THREE.Vector3(...DIRS[v]).normalize();
    const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), dir).normalize();
    const up = new THREE.Vector3().crossVectors(dir, right);
    const target = new THREE.Vector3(0, sp.height / 2, 0);
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    let dist = 0;
    // kutunun 8 köşesini kadraja sığdır
    for (const x of [-sp.L / 2, sp.L / 2 + 0.3])
      for (const y of [0, sp.height])
        for (const z of [-sp.W / 2 - 0.25, sp.W / 2 + 0.25]) {
          const p = new THREE.Vector3(x, y, z).sub(target);
          const need = Math.max(Math.abs(p.dot(right)) / (tan * camera.aspect), Math.abs(p.dot(up)) / tan);
          dist = Math.max(dist, p.dot(dir) + need * 1.12);
        }
    camera.position.copy(target).addScaledVector(dir, dist);
    controls.target.copy(target);
    controls.update();
  }

  function show(id: BusId, led?: string) {
    if (rig) {
      scene.remove(rig.group);
      rig.dispose();
    }
    rig = buildBus(SPECS[id], led);
    doorT = doorTarget = 0;
    scene.add(rig.group);
    frame(view);
  }

  const resize = () => {
    const w = el.clientWidth || 1;
    const h = el.clientHeight || 1;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    frame(view);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(el);
  resize();

  renderer.setAnimationLoop(() => {
    if (rig && doorT !== doorTarget) {
      doorT += THREE.MathUtils.clamp(doorTarget - doorT, -0.025, 0.025);
      rig.setDoors(doorT);
    }
    controls.update();
    renderer.render(scene, camera);
  });

  /** Oyuna aktarım için GLB (metre, +X ön, Y yukarı) */
  async function exportGLB() {
    if (!rig) throw new Error("model yok");
    rig.setDoors(0);
    const data = (await new GLTFExporter().parseAsync(rig.group, { binary: true, maxTextureSize: 4096 })) as ArrayBuffer;
    rig.setDoors(doorT);
    return data;
  }

  return {
    show,
    frame,
    exportGLB,
    setDoors: (open: boolean) => (doorTarget = open ? 1 : 0),
    setLed: (t: string) => rig?.setLed(t),
    dispose: () => {
      ro.disconnect();
      renderer.setAnimationLoop(null);
      rig?.dispose();
      controls.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
