import * as THREE from "three";
import { canvas, toTex, noiseTexture, signTexture, RED } from "./textures";

export type Weather = "bulutlu" | "acik" | "aksam" | "gece";

export const PRESETS: Record<Weather, { top: string; hor: string; cloud: string; shade: string; cover: number; sun: string; sunI: number; dir: [number, number, number]; hemi: number; env: number; exposure: number; night: number; fog: string }> = {
  bulutlu: { top: "#5f9bd6", hor: "#dfe8ef", cloud: "#ffffff", shade: "#aab4c0", cover: 0.62, sun: "#fff4e2", sunI: 2.1, dir: [0.45, 0.75, 0.5], hemi: 0.75, env: 1.0, exposure: 0.92, night: 0, fog: "#d3dde5" },
  acik: { top: "#0d4f9e", hor: "#79b4e4", cloud: "#ffffff", shade: "#b9c7d8", cover: 0.08, sun: "#ffefd2", sunI: 3.4, dir: [0.35, 0.65, 0.65], hemi: 0.5, env: 0.9, exposure: 0.9, night: 0, fog: "#9cc2e2" },
  aksam: { top: "#3a4a73", hor: "#f0a56c", cloud: "#ffc9a0", shade: "#57506a", cover: 0.48, sun: "#ff9a4d", sunI: 2.4, dir: [0.75, 0.2, 0.55], hemi: 0.45, env: 0.85, exposure: 1.0, night: 0.45, fog: "#a98a86" },
  gece: { top: "#050a1a", hor: "#243357", cloud: "#28344c", shade: "#0a0f1c", cover: 0.35, sun: "#8fa8ff", sunI: 0.35, dir: [-0.4, 0.7, 0.4], hemi: 0.3, env: 0.5, exposure: 1.15, night: 1, fog: "#111a2b" },
};

export function makeSky() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      top: { value: new THREE.Color() },
      hor: { value: new THREE.Color() },
      cloud: { value: new THREE.Color() },
      shade: { value: new THREE.Color() },
      sun: { value: new THREE.Color() },
      dir: { value: new THREE.Vector3() },
      cover: { value: 0.5 },
    },
    vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform vec3 top, hor, cloud, shade, sun, dir; uniform float cover; varying vec3 vP;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<6;i++){ v+=a*n(p); p=p*2.03+7.3; a*=.5; } return v; }
      void main(){
        vec3 d = normalize(vP);
        float t = pow(clamp(d.y,0.,1.), .55);
        vec3 c = mix(hor, top, t);
        vec2 uv = d.xz / (max(d.y,0.) + .22) * 1.6;
        float f = fbm(uv + fbm(uv*.6));
        float k = smoothstep(1.0-cover*.95, 1.22-cover*.8, f + .12) * smoothstep(-.02,.12,d.y);
        vec3 cc = mix(cloud, shade, smoothstep(.45,.85, fbm(uv*2.1+3.)));
        c = mix(c, cc, k);
        float s = max(dot(d, normalize(dir)), 0.);
        c += sun * (pow(s, 900.)*6. + pow(s, 12.)*.18) * (1.-k*.7);
        gl_FragColor = vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(700, 48, 32), mat);
}

const std = (color: THREE.ColorRepresentation, roughness = 0.8, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

export function buildEnvironment() {
  const root = new THREE.Group();
  const station = new THREE.Group();
  const nightMats: { m: THREE.MeshStandardMaterial; k: number }[] = [];
  const lampLights: THREE.PointLight[] = [];

  function add(geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = root, cast = false) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  const box = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, parent?: THREE.Object3D, cast = false) =>
    add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent, cast);
  const flat = (x0: number, x1: number, z0: number, z1: number, mat: THREE.Material, y: number, parent?: THREE.Object3D) => {
    const m = add(new THREE.PlaneGeometry(x1 - x0, z1 - z0), mat, (x0 + x1) / 2, y, (z0 + z1) / 2, parent);
    m.rotation.x = -Math.PI / 2;
    return m;
  };

  /* zemin ve yol */
  const grass = noiseTexture(256, 110, 60, 200, 200);
  flat(-400, 400, -400, 400, std("#69804a", 1, 0, { map: grass }), -0.03);
  const asphalt = noiseTexture(512, 118, 55, 45, 3);
  const bump = noiseTexture(512, 128, 120, 45, 3, false);
  flat(-78, 220, -4.6, 14, std("#6b6d70", 0.9, 0, { map: asphalt, bumpMap: bump, bumpScale: 0.6 }), 0);
  const yellow = std("#e0ac20", 0.6);
  const white = std("#d8d8d6", 0.6);
  for (let x = -76; x < 218; x += 5) flat(x, x + 2.4, 2.35, 2.5, yellow, 0.004);
  flat(-78, 220, -2.75, -2.62, yellow, 0.004);
  for (let x = -76; x < 218; x += 8) flat(x, x + 3, 7.9, 8.04, white, 0.004);
  flat(-78, 220, 13.4, 13.55, white, 0.004);
  const curb = std("#a9a8a3", 0.9);
  box(298, 0.18, 0.3, curb, 71, 0.09, -4.75);
  box(298, 0.18, 0.3, curb, 71, 0.09, 14.15);
  flat(-78, 220, 14.3, 18, std("#9b958c", 0.95, 0, { map: noiseTexture(256, 200, 50, 90, 2) }), 0.02);

  /* otokorkuluk (W profil) */
  const galv = std("#aab0b4", 0.4, 0.85);
  const prof = new THREE.Shape();
  const pts: [number, number][] = [[0, 0], [0.06, 0.05], [0, 0.11], [0, 0.17], [0.06, 0.23], [0, 0.31]];
  prof.moveTo(0, 0);
  pts.forEach(([x, y]) => prof.lineTo(x, y));
  [...pts].reverse().forEach(([x, y]) => prof.lineTo(x - 0.012, y));
  const rail = new THREE.ExtrudeGeometry(prof, { depth: 260, bevelEnabled: false });
  rail.rotateY(Math.PI / 2);
  add(rail, galv, -60, 0.52, -4.15, root, true);
  for (let x = -60; x < 200; x += 2) box(0.09, 0.85, 0.07, galv, x, 0.42, -4.24, root, true);
  for (let x = -60; x < 200; x += 12) box(0.08, 0.1, 0.02, std(RED, 0.4), x, 0.7, -4.08);

  /* aydınlatma direkleri */
  const pole = std("#8d9296", 0.45, 0.7);
  for (let x = -55; x <= 125; x += 30) {
    add(new THREE.CylinderGeometry(0.07, 0.12, 9, 10), pole, x, 4.5, -6, root, true);
    box(0.1, 0.1, 1.8, pole, x, 9, -5.15);
    const lm = std("#ddd", 0.3, 0, { emissive: "#ffd9a0", emissiveIntensity: 0 });
    nightMats.push({ m: lm, k: 5 });
    box(0.35, 0.12, 0.6, lm, x, 8.95, -4.3);
    const pl = new THREE.PointLight("#ffd39a", 0, 24, 1.4);
    pl.position.set(x, 8.5, -4);
    root.add(pl);
    lampLights.push(pl);
  }

  /* durak */
  const platform = std("#b7b2aa", 0.9, 0, { map: noiseTexture(256, 215, 40, 20, 2) });
  box(30, 0.32, 3.2, platform, -1, 0.16, 3.25, station);
  box(30, 0.02, 0.35, std("#d9a51b"), -1, 0.33, 2.35, station);
  flat(-16, 14, -1.9, 1.62, std("#b4403c", 0.85, 0, { map: asphalt }), 0.006, station);
  const cream = std("#e8e1d0", 0.55, 0.2);
  const pane = new THREE.MeshPhysicalMaterial({ color: "#bfd8df", transparent: true, opacity: 0.25, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide });
  for (let x = -14; x <= 12; x += 3.25) {
    box(0.14, 3.2, 0.14, cream, x, 1.9, 4.6, station, true);
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(x, 3.4, 4.65), new THREE.Vector3(x, 3.75, 3.8), new THREE.Vector3(x, 3.65, 2.65)]);
    add(new THREE.TubeGeometry(curve, 16, 0.07, 8), cream, 0, 0, 0, station, true);
    if (x < 12) {
      add(new THREE.PlaneGeometry(3.1, 2.1), pane, x + 1.62, 1.5, 4.65, station);
      box(2.2, 0.07, 0.45, std("#6e3f24", 0.6), x + 1.62, 0.8, 4.3, station, true);
    }
  }
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-4.8, 3.42);
  roofShape.quadraticCurveTo(-3.8, 4.0, -2.55, 3.68);
  roofShape.lineTo(-2.55, 3.76);
  roofShape.quadraticCurveTo(-3.8, 4.1, -4.8, 3.5);
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 27, bevelEnabled: false });
  roofGeo.rotateY(Math.PI / 2);
  add(roofGeo, cream, -14.5, 0, 0, station, true);
  const sign = add(new THREE.PlaneGeometry(2.6, 0.5), std("#fff", 0.4, 0, { map: signTexture("SAKARYA METROBÜS", RED, "#fff", 768, 148) }), 6, 2.9, 4.5, station);
  sign.rotation.y = Math.PI;
  station.visible = false;
  root.add(station);

  /* ---------------- Cami ---------------- */
  const mosque = new THREE.Group();
  const stone = std("#d9d3c4", 0.85);
  const marble = std("#dedfde", 0.7);
  const lead = std("#6c737d", 0.45, 0.6);
  const dark = std("#30343d", 0.4, 0.55);
  const gold = std("#d6aa45", 0.28, 0.95);
  const winTex = (cols: number, rows: number, base: string, win: string, tall = 0.75) => {
    const [c, g] = canvas(1024, 256);
    g.fillStyle = base;
    g.fillRect(0, 0, 1024, 256);
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const w = 1024 / cols;
        const h = 256 / rows;
        g.fillStyle = win;
        g.fillRect(i * w + w * 0.22, j * h + h * (1 - tall) * 0.5, w * 0.56, h * tall);
      }
    return toTex(c);
  };
  const cyl = (rt: number, rb: number, h: number, mat: THREE.Material, x: number, y: number, z: number, seg = 40) =>
    add(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z, mosque, true);
  const dome = (r: number, sy: number, mat: THREE.Material, x: number, y: number, z: number) => {
    const m = add(new THREE.SphereGeometry(r, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2), mat, x, y, z, mosque, true);
    m.scale.y = sy;
    return m;
  };
  const finial = (x: number, y: number, z: number, s: number) => {
    cyl(0.08 * s, 0.15 * s, 3 * s, gold, x, y + 1.5 * s, z, 8);
    for (const [h, r] of [[0.5, 0.55], [1.4, 0.38], [2.1, 0.25]]) add(new THREE.SphereGeometry(r * s, 12, 8), gold, x, y + h * s, z, mosque);
    const cr = add(new THREE.TorusGeometry(0.4 * s, 0.09 * s, 8, 20, Math.PI * 1.5), gold, x, y + 3.2 * s, z, mosque);
    cr.rotation.y = Math.PI / 2;
    cr.rotation.x = Math.PI * 0.75;
  };
  box(30, 9, 36, std("#fff", 0.8, 0, { map: winTex(14, 3, "#d8d0bc", "#36414e", 0.55) }), 0, 4.5, 0, mosque, true);
  box(31, 0.7, 37, std("#c99b3f", 0.6), 0, 9.2, 0, mosque);
  cyl(14.5, 14.5, 7, std("#fff", 0.7, 0, { map: winTex(40, 1, "#d9d2c0", "#28303d", 0.85) }), 0, 13, 0, 64);
  cyl(15.3, 15.3, 0.6, std("#c99b3f", 0.5, 0.3), 0, 16.7, 0, 64);
  dome(15, 0.55, lead, 0, 17, 0);
  for (let i = 0; i < 24; i++) {
    const rib = add(new THREE.TorusGeometry(15.02, 0.07, 6, 30, Math.PI / 2), dark, 0, 17, 0, mosque);
    rib.rotation.y = (i / 24) * Math.PI * 2;
    rib.scale.y = 0.55;
  }
  cyl(7.4, 7.4, 2.6, std("#fff", 0.7, 0, { map: winTex(60, 1, "#e0ddd2", "#596272", 0.65) }), 0, 25.4, 0);
  cyl(7.8, 7.8, 0.4, lead, 0, 26.9, 0);
  dome(7.4, 0.62, lead, 0, 27, 0);
  finial(0, 31.3, 0, 1.3);
  box(12, 6, 13, stone, 18, 3, 6, mosque, true);
  dome(5.2, 0.9, gold, 17, 11, 6);
  cyl(5.6, 5.6, 5, std("#fff", 0.8, 0, { map: winTex(18, 1, "#e2dac6", "#2f3a48", 0.6) }), 17, 8.5, 6);
  finial(17, 15.5, 6, 0.75);
  for (const [x, z, s] of [[14, 20, 1], [14, -18, 1], [-15, 21, 0.9], [-15, -19, 0.9]]) {
    const g = new THREE.Group();
    const part = (rt: number, rb: number, h: number, y: number, mat: THREE.Material, seg = 8) => add(new THREE.CylinderGeometry(rt, rb, h, seg), mat, 0, y, 0, g, true);
    part(2.2, 4.4, 11, 5.5, marble, 4).rotation.y = Math.PI / 4;
    part(1.6, 1.9, 13, 17.5, marble);
    part(2.7, 1.6, 2.2, 25, marble);
    part(2.7, 2.7, 0.9, 26.5, stone);
    part(1.45, 1.55, 7, 30.5, marble);
    part(2.4, 1.45, 1.8, 34.8, marble);
    part(2.4, 2.4, 0.8, 36.1, stone);
    part(1.25, 1.35, 7, 40, marble);
    part(0.04, 1.55, 10, 48.5, dark, 16);
    part(0.07, 0.07, 2.4, 54.5, gold, 6);
    add(new THREE.SphereGeometry(0.28, 10, 8), gold, 0, 54.2, 0, g);
    for (let y = 13; y < 43; y += 2.7) for (const a of [0, Math.PI / 2]) {
      const r = y < 25 ? 1.65 : y < 34 ? 1.42 : 1.23;
      const w = add(new THREE.BoxGeometry(0.28, 1, 0.08), dark, Math.sin(a) * r, y, Math.cos(a) * r, g);
      w.rotation.y = a;
    }
    g.position.set(x, 0, z);
    g.scale.setScalar(s);
    mosque.add(g);
  }
  mosque.position.set(-118, 0, -5);
  mosque.rotation.y = 0.5;
  root.add(mosque);
  const ozbas = add(new THREE.PlaneGeometry(6, 2.6), std("#fff", 0.6, 0, { map: signTexture("özbaş AVM", "#d51820", "#fff", 512, 220) }), -80, 8, 22);
  ozbas.rotation.y = Math.PI / 2;
  box(0.4, 8, 0.4, pole, -80.3, 4, 22);

  /* binalar */
  const cols = ["#d9c3a8", "#e4ddd0", "#c99a84", "#d5d7d9"];
  const bmats = cols.map((c) => std("#fff", 0.85, 0, { map: winTex(12, 5, c, "#3d4a59", 0.55) }));
  const roofM = std("#93503c", 0.8);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let x = -70; x < 200; x += 17) {
    const h = 7 + rnd() * 9;
    const z = 36 + rnd() * 22;
    box(11, h, 10, bmats[Math.floor(rnd() * 4)], x, h / 2, z, root, true);
    add(new THREE.ConeGeometry(8, 2.2, 4), roofM, x, h + 1.1, z).rotation.y = Math.PI / 4;
  }

  /* ağaçlar */
  const [lc, lg] = canvas(256, 256);
  for (let i = 0; i < 90; i++) {
    const x = 128 + (rnd() - 0.5) * 190;
    const y = 128 + (rnd() - 0.5) * 190;
    lg.save();
    lg.translate(x, y);
    lg.rotate(rnd() * 7);
    lg.fillStyle = `hsl(${85 + rnd() * 25}, ${38 + rnd() * 20}%, ${24 + rnd() * 22}%)`;
    lg.beginPath();
    lg.ellipse(0, 0, 20, 9, 0, 0, 7);
    lg.fill();
    lg.restore();
  }
  const trees: [number, number, number][] = [];
  for (let x = -75; x < 190; x += 5.5) {
    trees.push([x + rnd() * 3, -11 - rnd() * 4, 0.8 + rnd() * 0.45]);
    trees.push([x + rnd() * 4, -20 - rnd() * 16, 1 + rnd() * 0.6]);
  }
  for (let x = -60; x < 190; x += 11) if (x < -35 || x > 45) trees.push([x, 22 + rnd() * 5, 0.75 + rnd() * 0.3]);
  const PER = 420;
  const leafMat = std("#ffffff", 0.9, 0, { map: toTex(lc), alphaTest: 0.45, side: THREE.DoubleSide, emissive: "#182408", emissiveIntensity: 0.25 });
  const trunkMat = std("#5b4636", 1);
  const o = new THREE.Object3D();
  const col = new THREE.Color();
  const plant = (list: [number, number, number][]) => {
    const g = new THREE.Group();
    const leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.95, 0.95), leafMat, list.length * PER);
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.24, 3, 8), trunkMat, list.length);
    let n = 0;
    list.forEach(([x, z, s], t) => {
      o.position.set(x, 1.5 * s, z);
      o.rotation.set(0, 0, 0);
      o.scale.setScalar(s);
      o.updateMatrix();
      trunks.setMatrixAt(t, o.matrix);
      const tint = 0.75 + rnd() * 0.35;
      for (let i = 0; i < PER; i++) {
        const v = new THREE.Vector3().randomDirection().multiplyScalar(0.45 + 0.55 * Math.cbrt(rnd()));
        o.position.set(x + v.x * 2.6 * s, (5 + v.y * 3.1) * s, z + v.z * 2.6 * s);
        o.rotation.set(rnd() * 3, rnd() * 6, rnd() * 3);
        o.scale.setScalar(s * (0.7 + rnd() * 0.6));
        o.updateMatrix();
        leaves.setMatrixAt(n, o.matrix);
        leaves.setColorAt(n++, col.setScalar(tint * (0.8 + (v.y + 1) * 0.2)));
      }
    });
    leaves.castShadow = trunks.castShadow = true;
    g.add(leaves, trunks);
    root.add(g);
    return g;
  };
  const leftTrees = plant(trees.filter((t) => t[1] < 0));
  plant(trees.filter((t) => t[1] > 0));

  /* uzak tepeler */
  const hill = std("#5c7358", 1);
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2;
    const m = add(new THREE.SphereGeometry(60 + rnd() * 35, 24, 12), hill, Math.cos(a) * 340, -28, Math.sin(a) * 340);
    m.scale.y = 0.6;
  }

  return {
    root,
    station,
    leftTrees,
    setNight: (k: number) => {
      nightMats.forEach((e) => (e.m.emissiveIntensity = k * e.k));
      lampLights.forEach((l) => (l.intensity = k > 0.8 ? 40 : 0));
    },
  };
}

