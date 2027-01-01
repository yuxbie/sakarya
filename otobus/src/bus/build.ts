import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Spec } from "./specs";
import { frontSheet, rearSheet, sideSheet } from "./livery";
import { ledTexture, plateTexture, toTex } from "./draw";

type V3 = [number, number, number];

export interface BusRig {
  group: THREE.Group;
  spec: Spec;
  setDoors: (t: number) => void;
  spin: (dist: number) => void;
  setLed: (text: string) => void;
  dispose: () => void;
}

const std = (name: string, color: string, roughness = 0.6, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ name, color, roughness, metalness, ...extra });

/** Oyun için: hareketli düğümler (teker, kapı) dışındaki parçaları malzemeye göre birleştirir. */
function mergeByMaterial(root: THREE.Object3D, moving: Set<THREE.Object3D>) {
  root.updateMatrixWorld(true);
  const inverse = root.matrixWorld.clone().invert();
  const buckets = new Map<THREE.Material, { geos: THREE.BufferGeometry[]; order: number }>();
  const visit = (o: THREE.Object3D) => {
    for (const child of [...o.children]) {
      if (moving.has(child)) continue;
      visit(child);
      const m = child as THREE.Mesh;
      if (m.isMesh) {
        const g = m.geometry.clone().applyMatrix4(inverse.clone().multiply(m.matrixWorld));
        if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
        g.clearGroups();
        const mat = m.material as THREE.Material;
        const b = buckets.get(mat) ?? { geos: [], order: m.renderOrder };
        b.geos.push(g);
        buckets.set(mat, b);
      }
      o.remove(child);
    }
  };
  const kept = root.children.filter((c) => moving.has(c));
  visit(root);
  for (const [mat, { geos, order }] of buckets) {
    const mesh = new THREE.Mesh(mergeGeometries(geos), mat);
    mesh.name = `${root.name}_${mat.name || "parca"}`;
    mesh.renderOrder = order;
    mesh.castShadow = !mat.transparent;
    mesh.receiveShadow = true;
    root.add(mesh);
    geos.forEach((g) => g.dispose());
  }
  kept.forEach((k) => mergeByMaterial(k, new Set()));
}

export function buildBus(sp: Spec, ledText: string = sp.route): BusRig {
  const group = new THREE.Group();
  group.name = sp.nodeName;
  const { L, W, H, yBot } = sp;
  const HW = W / 2;
  const X = (d: number) => L / 2 - d;
  const RR = sp.roofR;
  const C = sp.corner;

  /* ------------------------------ malzemeler ------------------------------ */
  const black = std("siyah", "#0c0d0f", 0.45, 0.15);
  const gloss = new THREE.MeshPhysicalMaterial({ name: "parlak_siyah", color: "#07080a", roughness: 0.12, clearcoat: 1 });
  const rubber = std("lastik", "#141415", 0.9);
  const chrome = std("krom", "#dde1e5", 0.16, 1);
  const alu = std("jant", "#b8bdc2", 0.34, 0.92);
  const dark = std("alt_sasi", "#1b1d20", 0.85);
  const yellow = std("tutamak_sari", "#f0b400", 0.35, 0.3);
  const floorMat = std("ic_zemin", "#4a4e53", 0.85);
  const liner = std("ic_kaplama", "#c3c7ca", 0.8);
  const seat = std("koltuk", "#1f3c70", 0.9);
  const skin = std("koltuk_plastik", "#33363b", 0.6);
  const roofPaint = new THREE.MeshPhysicalMaterial({ name: "tavan_boya", color: sp.roofColor, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide });
  const capPaint = new THREE.MeshPhysicalMaterial({ name: "tavan_ekipman", color: sp.capColor, roughness: 0.45, clearcoat: 0.6 });
  const head = std("far", "#f4f7fb", 0.08, 0.2, { emissive: new THREE.Color("#fff3d6"), emissiveIntensity: 0.55 });
  const amber = std("sinyal", "#ff9508", 0.2, 0, { emissive: new THREE.Color("#ff8a00"), emissiveIntensity: 0.3 });
  const red = std("stop", "#b30d0d", 0.2, 0, { emissive: new THREE.Color("#c00000"), emissiveIntensity: 0.35 });
  const doorGlass = new THREE.MeshPhysicalMaterial({ name: "kapi_cami", color: "#16232c", roughness: 0.04, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });

  function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, pos: V3 = [0, 0, 0], parent: THREE.Object3D = group) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    m.castShadow = !mat.transparent;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  const box = (w: number, h: number, d: number, mat: THREE.Material, pos: V3, parent?: THREE.Object3D) => mesh(new THREE.BoxGeometry(w, h, d), mat, pos, parent);
  const rbox = (w: number, h: number, d: number, r: number, mat: THREE.Material, pos: V3, parent?: THREE.Object3D) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat, pos, parent);
  const tube = (pts: V3[], r: number, mat: THREE.Material, parent?: THREE.Object3D) =>
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "catmullrom", 0.2), pts.length * 10, r, 8), mat, [0, 0, 0], parent);
  /** ekseni verilen yönde olan silindir */
  const cyl = (r: number, h: number, axis: "x" | "y" | "z", mat: THREE.Material, pos: V3, parent?: THREE.Object3D, seg = 28) => {
    const g = new THREE.CylinderGeometry(r, r, h, seg);
    if (axis === "x") g.rotateZ(-Math.PI / 2);
    if (axis === "z") g.rotateX(Math.PI / 2);
    return mesh(g, mat, pos, parent);
  };

  function grid(nu: number, nv: number, f: (i: number, j: number) => { p: V3; uv?: [number, number] }, flip = false) {
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const v = f(i / nu, j / nv);
        pos.push(...v.p);
        uv.push(...(v.uv ?? [i / nu, j / nv]));
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = j * (nu + 1) + i;
        const b = a + 1;
        const c = a + nu + 1;
        const d = c + 1;
        if (flip) idx.push(a, c, b, b, c, d);
        else idx.push(a, b, c, b, d, c);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  /* --------------------- boyalı yüzey: opak + cam katmanı ------------------ */
  function skinMats(c: HTMLCanvasElement, name: string) {
    const map = toTex(c);
    return {
      solid: new THREE.MeshPhysicalMaterial({ name: name + "_boya", map, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06, alphaTest: 0.95 }),
      glass: new THREE.MeshPhysicalMaterial({ name: name + "_cam", map, roughness: 0.04, transparent: true, depthWrite: false, envMapIntensity: 2 }),
    };
  }
  function skinned(geo: THREE.BufferGeometry, m: ReturnType<typeof skinMats>) {
    mesh(geo, m.solid);
    mesh(geo, m.glass).renderOrder = 2;
  }

  /* ------------------------------ ön / arka yüzey -------------------------- */
  const halfW = (y: number) => (y <= H - RR ? HW : HW - RR + Math.sqrt(Math.max(0, RR * RR - (y - (H - RR)) ** 2)));
  /** uçtan içeri çekilme; t = z / yarı genişlik */
  function inset(dir: 1 | -1, t: number, y: number) {
    const a = Math.min(1, Math.abs(t));
    const w = halfW(y);
    const s = Math.max(0, (a * w - (w - C)) / C);
    const bow = 0.05;
    const plan = bow * a * a + (C - bow) * (1 - Math.sqrt(Math.max(0, 1 - s * s)));
    let back = y > H - RR ? 0.11 * (1 - Math.sqrt(Math.max(0, 1 - ((y - (H - RR)) / RR) ** 2))) : 0;
    if (dir === 1) back += Math.max(0, y - sp.rakeFrom) * sp.rake;
    else back += Math.max(0, y - 1.5) * 0.03;
    return plan + back * (1 - a ** 8);
  }
  const faceX = (dir: 1 | -1, z: number, y: number) => dir * (L / 2 - inset(dir, z / halfW(y), y));
  const ys: number[] = [];
  for (let i = 0; i <= 44; i++) ys.push(yBot + ((H - RR - yBot) * i) / 44);
  for (let i = 1; i <= 12; i++) ys.push(H - RR + RR * Math.sin((i / 12) * (Math.PI / 2)));

  const fm = skinMats(frontSheet(sp).c, "on");
  const rm = skinMats(rearSheet(sp).c, "arka");
  for (const dir of [1, -1] as const) {
    const geo = grid(
      80,
      ys.length - 1,
      (u, v) => {
        const y = ys[Math.round(v * (ys.length - 1))];
        const z = halfW(y) * Math.sin((u - 0.5) * Math.PI);
        return { p: [faceX(dir, z, y), y, z], uv: [dir === 1 ? (HW - z) / W : (z + HW) / W, (y - yBot) / (H - yBot)] };
      },
      dir === -1,
    );
    // dir=+1 için normal +x olmalı
    const n = geo.attributes.normal;
    const mid = Math.floor(ys.length / 2) * 81 + 40;
    if (Math.sign(n.getX(mid)) !== dir) {
      const ix = geo.index!;
      for (let i = 0; i < ix.count; i += 3) {
        const a = ix.getX(i);
        ix.setX(i, ix.getX(i + 2));
        ix.setX(i + 2, a);
      }
      geo.computeVertexNormals();
    }
    skinned(geo, dir === 1 ? fm : rm);
  }

  /** ön/arka yüzeye oturan yama (tabela, plaka) */
  function patch(dir: 1 | -1, z0: number, z1: number, y0: number, y1: number, mat: THREE.Material, off = 0.008) {
    const geo = grid(24, 8, (u, v) => {
      const z = dir === 1 ? z1 + (z0 - z1) * u : z0 + (z1 - z0) * u;
      const y = y0 + (y1 - y0) * v;
      return { p: [faceX(dir, z, y) + dir * off, y, z], uv: [u, v] };
    });
    return mesh(geo, mat);
  }

  /* -------------------------------- yan yüzler ----------------------------- */
  const sections: [number, number][] = sp.bellows ? [[C, sp.bellows[0]], [sp.bellows[1], L - C]] : [[C, L - C]];
  const sideTop = H - RR;

  function lowerShape(d0: number, d1: number, yTop: number) {
    const s = new THREE.Shape();
    const a0 = Math.asin((yBot - sp.tyreR) / sp.archR);
    const dx = Math.cos(a0) * sp.archR;
    s.moveTo(d0, yBot);
    for (const a of sp.axles) {
      if (a < d0 || a > d1) continue;
      s.lineTo(a - dx, yBot);
      s.absarc(a, sp.tyreR, sp.archR, Math.PI - a0, a0, true);
    }
    s.lineTo(d1, yBot);
    s.lineTo(d1, yTop);
    s.lineTo(d0, yTop);
    return s;
  }
  const rectShape = (d0: number, d1: number, y0: number, y1: number) =>
    new THREE.Shape([new THREE.Vector2(d0, y0), new THREE.Vector2(d1, y0), new THREE.Vector2(d1, y1), new THREE.Vector2(d0, y1)]);

  for (const side of [1, -1] as const) {
    const m = skinMats(sideSheet(sp, side).c, side === 1 ? "sag" : "sol");
    const piece = (shape: THREE.Shape) => {
      const geo = new THREE.ShapeGeometry(shape, 28);
      const p = geo.attributes.position;
      const uv = geo.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        const d = p.getX(i);
        const y = p.getY(i);
        uv.setXY(i, side === 1 ? (L - d) / L : d / L, (y - yBot) / (H - yBot));
        p.setXYZ(i, X(d), y, side * HW);
      }
      if (side === 1) {
        const ix = geo.index!;
        for (let i = 0; i < ix.count; i += 3) {
          const a = ix.getX(i);
          ix.setX(i, ix.getX(i + 2));
          ix.setX(i + 2, a);
        }
      }
      geo.computeVertexNormals();
      skinned(geo, m);
    };
    for (const [s0, s1] of sections) {
      const cuts = side === 1 ? sp.doors.filter(([a, b]) => a >= s0 && b <= s1) : [];
      let start = s0;
      for (const [a, b] of [...cuts, [s1, s1, 2] as const]) {
        if (a - start > 0.02) piece(lowerShape(start, a, sideTop));
        if (b > a) piece(rectShape(a, b, sp.doorTop, sideTop));
        start = b;
      }
      // tavan kenarı yuvarlaması
      mesh(
        grid(2, 10, (u, v) => {
          const th = (v * Math.PI) / 2;
          const d = s0 + (s1 - s0) * u;
          return { p: [X(d), H - RR + Math.sin(th) * RR, side * (HW - RR + Math.cos(th) * RR)] };
        }, side === -1),
        roofPaint,
      );
    }
  }

  // tavan sacı
  const caps: [(z: number) => number, (z: number) => number][] = sp.bellows
    ? [
        [() => X(sp.bellows![0]), (z) => faceX(1, z, H)],
        [(z) => faceX(-1, z, H), () => X(sp.bellows![1])],
      ]
    : [[(z) => faceX(-1, z, H), (z) => faceX(1, z, H)]];
  for (const [x0, x1] of caps)
    mesh(
      grid(2, 32, (u, v) => {
        const z = (HW - RR) * Math.sin((v - 0.5) * Math.PI);
        return { p: [x0(z) + (x1(z) - x0(z)) * u, H, z] };
      }, true),
      roofPaint,
    );

  /* --------------------------------- körük --------------------------------- */
  if (sp.bellows) {
    const [b0, b1] = sp.bellows;
    const bellowMat = std("koruk", "#8c9196", 0.75);
    const bellowDark = std("koruk_koyu", "#3a3e42", 0.85);
    const n = 13;
    for (let i = 0; i < n; i++) {
      const d = b0 + ((b1 - b0) * (i + 0.5)) / n;
      const out = i % 2 ? 0.015 : 0.085;
      const hw = HW - out;
      const y0 = yBot + 0.06 + out;
      const y1 = H - out * 0.6;
      const th = (b1 - b0) / n + 0.004;
      const ring = new THREE.Shape();
      const rr = (s: THREE.Shape | THREE.Path, w: number, a: number, b: number, r: number) => {
        s.moveTo(-w + r, a);
        s.lineTo(w - r, a);
        s.quadraticCurveTo(w, a, w, a + r);
        s.lineTo(w, b - r);
        s.quadraticCurveTo(w, b, w - r, b);
        s.lineTo(-w + r, b);
        s.quadraticCurveTo(-w, b, -w, b - r);
        s.lineTo(-w, a + r);
        s.quadraticCurveTo(-w, a, -w + r, a);
      };
      rr(ring, hw, y0, y1, 0.16);
      const hole = new THREE.Path();
      rr(hole, hw - 0.09, y0 + 0.1, y1 - 0.09, 0.12);
      ring.holes.push(hole);
      const g = new THREE.ExtrudeGeometry(ring, { depth: th, bevelEnabled: false });
      g.translate(0, 0, -th / 2);
      g.rotateY(Math.PI / 2);
      mesh(g, i % 2 ? bellowDark : bellowMat, [X(d), 0, 0]);
    }
    cyl(0.62, 0.04, "y", dark, [X((b0 + b1) / 2), 0.4, 0]);
  }

  /* --------------------------------- zemin, iç ------------------------------ */
  for (const [s0, s1] of sections) {
    // zemin tekerlek boşluklarını atlar
    let start = s0 + 0.05;
    const cuts = sp.axles.filter((a) => a > s0 && a < s1).map((a) => [a - sp.archR - 0.02, a + sp.archR + 0.02]);
    for (const [a, b] of [...cuts, [s1 - 0.05, s1 - 0.05]]) {
      if (a > start) box(a - start, 0.1, W - 0.16, floorMat, [X((start + a) / 2), 0.39, 0]);
      start = b;
    }
    box(s1 - s0 - 0.1, 0.03, W - 0.5, liner, [X((s0 + s1) / 2), H - 0.22, 0]);
    for (const z of [-0.5, 0.5]) box(s1 - s0 - 0.8, 0.012, 0.09, head, [X((s0 + s1) / 2), H - 0.245, z]);
    for (const side of [-1, 1]) tube([[X(s0 + 0.4), H - 0.62, side * 0.52], [X(s1 - 0.4), H - 0.62, side * 0.52]], 0.018, yellow);
  }
  const busy = (d: number, side: number) =>
    (side === 1 && sp.doors.some(([a, b]) => d > a - 0.35 && d < b + 0.25)) || (sp.bellows && d > sp.bellows[0] - 0.4 && d < sp.bellows[1] + 0.3);
  for (let d = 2.4; d < L - 0.9; d += 0.78)
    for (const side of [-1, 1]) {
      if (busy(d, side)) continue;
      const over = sp.axles.some((a) => Math.abs(a - d) < sp.archR + 0.25);
      const base = over ? 1.0 : 0.72;
      if (over) box(0.74, 0.5, 0.86, floorMat, [X(d), 0.68, side * (HW - 0.52)]);
      for (const k of [0.27, 0.73]) {
        const z = side * (HW - 0.08 - k * 0.9 + 0.0);
        rbox(0.42, 0.1, 0.4, 0.04, seat, [X(d), base + 0.14, z]);
        rbox(0.11, 0.62, 0.4, 0.05, seat, [X(d + 0.24), base + 0.47, z]);
        box(0.06, 0.1, 0.34, skin, [X(d + 0.25), base + 0.83, z]);
        box(0.08, base - 0.38, 0.08, skin, [X(d), (base + 0.5) / 2, z]);
      }
    }
  // dikmeler
  for (const [a, b] of sp.doors)
    for (const d of [a - 0.12, b + 0.12]) if (d > 0.5 && d < L - 0.5) cyl(0.018, H - 0.65, "y", yellow, [X(d), (H - 0.22 + 0.43) / 2, HW - 0.42]);
  for (let d = 3; d < L - 1; d += 1.6) if (!busy(d, -1)) cyl(0.018, H - 0.65, "y", yellow, [X(d), (H - 0.22 + 0.43) / 2, -0.28]);

  /* sürücü mahalli (sol ön) */
  const dz = -HW + 0.55;
  rbox(0.5, 0.12, 0.5, 0.05, skin, [X(1.38), 1.05, dz]);
  rbox(0.14, 0.8, 0.5, 0.06, seat, [X(1.68), 1.5, dz]);
  box(0.25, 0.6, 0.25, dark, [X(1.38), 0.72, dz]);
  rbox(0.38, 0.55, 0.95, 0.1, dark, [X(0.55), 1.02, dz]);
  rbox(0.34, 0.12, W - 0.4, 0.05, dark, [X(0.42), 1.22, 0]);
  const wheelSt = mesh(new THREE.TorusGeometry(0.23, 0.022, 10, 32), black, [X(0.88), 1.37, dz]);
  wheelSt.rotation.set(0, Math.PI / 2, 0);
  wheelSt.rotateX(-0.95);
  cyl(0.03, 0.4, "y", black, [X(0.82), 1.2, dz]);
  box(0.05, 1.0, 0.75, liner, [X(1.95), 0.95, dz]);
  // bilet okuyucu
  cyl(0.022, 0.8, "y", yellow, [X(1.05), 0.85, -0.05]);
  rbox(0.13, 0.28, 0.17, 0.04, capPaint, [X(1.05), 1.35, -0.05]);

  /* -------------------------------- kapılar -------------------------------- */
  const doorFns: ((t: number) => void)[] = [];
  const moving = new Set<THREE.Object3D>();
  sp.doors.forEach(([a, b, leaves], di) => {
    const w = (b - a) / leaves;
    const y0 = yBot + 0.04;
    const h = sp.doorTop - y0;
    box(b - a, 0.05, 0.24, alu, [X((a + b) / 2), y0 - 0.015, HW - 0.14]);
    box(b - a + 0.06, 0.07, 0.04, black, [X((a + b) / 2), sp.doorTop + 0.02, HW - 0.008]);
    for (const d of [a, b]) box(0.035, h, 0.06, black, [X(d), y0 + h / 2, HW - 0.035]);
    for (let i = 0; i < leaves; i++) {
      const leaf = leaves === 1 ? 1 : i === 0 ? 1 : -1; // +1: ön kanat
      const cx = X((a + b) / 2);
      const hinge = cx + (leaf * (b - a)) / 2;
      const pivot = new THREE.Group();
      pivot.name = `kapi_${di + 1}_kanat_${i + 1}`;
      pivot.position.set(hinge, y0 + h / 2, HW - 0.022);
      group.add(pivot);
      moving.add(pivot);
      const lx = (-leaf * w) / 2;
      const f = 0.06;
      box(w - 0.012, f, 0.04, gloss, [lx, h / 2 - f / 2, 0], pivot);
      box(w - 0.012, 0.13, 0.04, gloss, [lx, -h / 2 + 0.065, 0], pivot);
      box(f, h, 0.04, gloss, [lx - w / 2 + f / 2 + 0.006, 0, 0], pivot);
      box(f, h, 0.04, gloss, [lx + w / 2 - f / 2 - 0.006, 0, 0], pivot);
      box(0.014, h, 0.048, rubber, [lx - leaf * (w / 2 - 0.006), 0, 0], pivot);
      mesh(new THREE.PlaneGeometry(w - 0.1, h - 0.18), doorGlass, [lx, 0.035, 0], pivot).renderOrder = 3;
      // çapraz sarı korkuluklar
      for (const o of [-0.22, 0.14]) {
        const s = w / 2 - 0.09;
        tube([[lx + leaf * s, o - h * 0.12, -0.04], [lx - leaf * s, o + h * 0.12, -0.04]], 0.017, yellow, pivot);
      }
      doorFns.push((t) => (pivot.rotation.y = -leaf * t * Math.PI * 0.49));
    }
  });

  /* ------------------------------- tekerlekler ------------------------------ */
  const wheels: THREE.Group[] = [];
  const R = sp.tyreR;
  const TW = sp.tyreW;
  const rim = sp.rimR;
  const tyreProfile = [
    [rim, -TW / 2 + 0.02], [rim + 0.04, -TW / 2], [R - 0.05, -TW / 2 + 0.004], [R - 0.012, -TW / 2 + 0.03], [R, -TW / 2 + 0.05],
    [R, -0.055], [R - 0.012, -0.048], [R, -0.04], [R, 0.04], [R - 0.012, 0.048], [R, 0.055],
    [R, TW / 2 - 0.05], [R - 0.012, TW / 2 - 0.03], [R - 0.05, TW / 2 - 0.004], [rim + 0.04, TW / 2], [rim, TW / 2 - 0.02],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const tyreGeo = new THREE.LatheGeometry(tyreProfile, 56).rotateX(Math.PI / 2);
  const lathe = (pts: [number, number][]) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 48).rotateX(Math.PI / 2);
  sp.axles.forEach((a, ai) => {
    for (const side of [1, -1]) {
      const g = new THREE.Group();
      g.name = `teker_${ai + 1}_${side === 1 ? "sag" : "sol"}`;
      g.position.set(X(a), R, side * (HW - TW / 2 - 0.035));
      group.add(g);
      wheels.push(g);
      moving.add(g);
      const face = new THREE.Group();
      face.scale.z = 1;
      face.rotation.y = side === 1 ? 0 : Math.PI;
      g.add(face);
      mesh(tyreGeo, rubber, [0, 0, 0], face);
      const front = ai === 0;
      if (!front) mesh(tyreGeo, rubber, [0, 0, -TW - 0.03], face);
      // yanak halkası
      mesh(new THREE.TorusGeometry(rim + 0.085, 0.006, 6, 48), rubber, [0, 0, TW / 2], face);
      // jant: ön tekerlek bombeli, arka çukur
      const z = TW / 2;
      const prof: [number, number][] = front
        ? [[0.001, z + 0.03], [0.09, z + 0.025], [0.15, z + 0.005], [rim - 0.06, z - 0.015], [rim - 0.025, z - 0.035], [rim, z - 0.005], [rim + 0.012, z - 0.012]]
        : [[0.001, z - 0.05], [0.13, z - 0.06], [0.16, z - 0.12], [rim - 0.06, z - 0.11], [rim - 0.02, z - 0.04], [rim, z - 0.005], [rim + 0.012, z - 0.012]];
      const rimMesh = mesh(lathe(prof), alu, [0, 0, 0], face);
      (rimMesh.material as THREE.Material).side = THREE.DoubleSide;
      const holeZ = front ? z + 0.0 : z - 0.108;
      for (let i = 0; i < 8; i++) {
        const q = (i / 8) * Math.PI * 2;
        cyl(0.033, 0.012, "z", dark, [Math.cos(q) * (rim - 0.085), Math.sin(q) * (rim - 0.085), holeZ], face, 16);
      }
      const hubZ = front ? z + 0.045 : z - 0.02;
      cyl(0.075, front ? 0.06 : 0.14, "z", front ? chrome : alu, [0, 0, front ? hubZ : z - 0.05], face);
      for (let i = 0; i < 10; i++) {
        const q = (i / 10) * Math.PI * 2;
        cyl(0.014, 0.035, "z", chrome, [Math.cos(q) * 0.112, Math.sin(q) * 0.112, front ? z + 0.025 : z - 0.045], face, 8);
      }
      // davlumbaz
      const wr = sp.archR - 0.005;
      const well = new THREE.CylinderGeometry(wr, wr, 0.55, 36, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2);
      const wm = mesh(well, dark, [X(a), R, side * (HW - 0.285)]);
      (wm.material as THREE.Material).side = THREE.DoubleSide;
      // arch fitili
      const arch = new THREE.TorusGeometry(sp.archR, 0.022, 8, 40, Math.PI * 1.12);
      arch.rotateZ(-Math.PI * 0.06);
      mesh(arch, black, [X(a), R, side * (HW + 0.002)]);
      box(0.03, 0.24, TW + 0.08, rubber, [X(a + sp.archR + 0.02), 0.27, side * (HW - TW / 2 - 0.04)]);
    }
    cyl(0.07, W - 0.5, "z", dark, [X(a), R, 0]);
  });
  box(1.6, 0.25, W - 0.5, dark, [X(L - 1.2), 0.52, 0]);

  /* ------------------------------- ön donanım ------------------------------- */
  const led = ledTexture(ledText);
  const ledMat = std("led_tabela", "#222222", 0.5, 0, { map: led, emissive: new THREE.Color("#ffffff"), emissiveMap: led, emissiveIntensity: 1.1 });
  const plateMat = std("plaka", "#ffffff", 0.35, 0, { map: plateTexture(sp.plate) });
  const u2z = (u: number) => HW - u;
  const lamp = (dir: 1 | -1, z: number, y: number, r: number, mat: THREE.Material) => {
    const x = faceX(dir, z, y) + dir * 0.012;
    cyl(r * 1.22, 0.025, "x", chrome, [x - dir * 0.006, y, z]);
    const lens = mesh(new THREE.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat, [x + dir * 0.005, y, z]);
    lens.rotation.z = (-dir * Math.PI) / 2;
    lens.scale.y = 0.45;
  };
  const star = (x: number, y: number, z: number, r: number) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    group.add(g);
    cyl(r, 0.012, "x", gloss, [0, 0, 0], g);
    mesh(new THREE.TorusGeometry(r, r * 0.09, 10, 40).rotateY(Math.PI / 2), chrome, [0.01, 0, 0], g);
    for (let i = 0; i < 3; i++) {
      const s = new THREE.Shape([new THREE.Vector2(-r * 0.12, 0), new THREE.Vector2(0, r * 0.95), new THREE.Vector2(r * 0.12, 0), new THREE.Vector2(0, -r * 0.1)]);
      const geo = new THREE.ExtrudeGeometry(s, { depth: 0.01, bevelEnabled: false });
      geo.rotateZ((i * Math.PI * 2) / 3).rotateY(Math.PI / 2);
      mesh(geo, chrome, [0.006, 0, 0], g);
    }
  };

  if (sp.id === "conecto") {
    const u = (px: number) => ((px - 735) / 693) * W;
    const y = (py: number) => 0.3 + ((1118 - py) / 704) * 2.66;
    patch(1, u2z(u(1358)), u2z(u(812)), y(535), y(456), ledMat);
    star(faceX(1, u2z(u(1092)), y(1022)) + 0.016, y(1022), u2z(u(1092)), 0.105);
    star(faceX(1, u2z(u(1091)), y(918)) + 0.012, y(918), u2z(u(1091)), 0.038);
    for (const [px, mat, r] of [[774, amber, 0.042], [807, head, 0.052], [842, head, 0.056], [1339, head, 0.056], [1374, head, 0.052], [1407, amber, 0.042]] as const)
      lamp(1, u2z(u(px)), y(1023), r, mat);
    patch(1, u2z(u(1164)), u2z(u(1017)), y(1106), y(1072), plateMat, 0.016);
    for (const px of [826, 1340]) box(0.03, 0.04, 0.11, head, [faceX(1, u2z(u(px)), 2.88) + 0.01, 2.875, u2z(u(px))]);
    // ön cam iç kamera
    for (const px of [832, 1360]) mesh(new THREE.SphereGeometry(0.045, 16, 10), capPaint, [faceX(1, u2z(u(px)), y(582)) - 0.07, y(582), u2z(u(px))]);
  } else if (sp.id === "procity") {
    patch(1, -0.9, 0.9, 2.49, 2.8, ledMat);
    for (const k of [-1, 1]) {
      lamp(1, k * 1.07, 1.08, 0.068, head);
      lamp(1, k * 1.07, 0.9, 0.05, head);
      lamp(1, k * 1.07, 0.68, 0.058, head);
      lamp(1, k * 1.19, 0.99, 0.028, amber);
    }
    patch(1, -0.26, 0.26, 0.43, 0.55 - 0.03, plateMat, 0.014);
  } else {
    patch(1, -0.72, 0.72, 2.64, 2.87, ledMat);
    for (const k of [-1, 1]) {
      lamp(1, k * 0.99, 0.55, 0.062, head);
      lamp(1, k * 0.82, 0.55, 0.062, head);
      lamp(1, k * 0.68, 0.55, 0.035, amber);
    }
    patch(1, -0.26, 0.26, 0.4, 0.52, plateMat, 0.014);
  }

  // silecekler
  const wy = sp.rakeFrom + (sp.id === "doruk" ? 0.07 : 0.1);
  for (const [z0, z1] of [[HW * 0.72, -HW * 0.02], [-HW * 0.7, -HW * 0.08]]) {
    const pts: V3[] = [0, 0.5, 1].map((t) => {
      const z = z0 + (z1 - z0) * t;
      const y = wy + t * 0.17;
      return [faceX(1, z, y) + 0.035, y, z];
    });
    tube(pts, 0.012, black);
    tube([[pts[0][0] - 0.02, pts[0][1] - 0.04, pts[0][2]], pts[1]], 0.008, black);
    cyl(0.025, 0.05, "x", black, [pts[0][0] - 0.02, pts[0][1] - 0.04, pts[0][2]]);
  }

  // dikiz aynaları: sağ (kapı) tarafı yüksek, sürücü tarafı alçak
  for (const side of [1, -1]) {
    const yc = side === 1 ? 2.4 : sp.id === "conecto" ? 2.05 : 2.15;
    const mx = L / 2 + (side === 1 ? 0.22 : 0.08);
    const mz = side * (HW + 0.14);
    tube([[L / 2 - C, H - 0.22, side * (HW - 0.02)], [mx - 0.06, H - 0.3, side * (HW + 0.07)], [mx, yc + 0.3, mz]], 0.028, black);
    rbox(0.13, side === 1 ? 0.46 : 0.38, 0.22, 0.055, black, [mx, yc, mz]);
    rbox(0.12, 0.17, 0.2, 0.045, black, [mx, yc - (side === 1 ? 0.34 : 0.29), mz]);
    box(0.012, side === 1 ? 0.4 : 0.32, 0.18, chrome, [mx - 0.067, yc, mz]);
    box(0.05, 0.08, 0.012, amber, [mx, yc + 0.08, mz + side * 0.115]);
  }

  /* ------------------------------- arka donanım ----------------------------- */
  for (const k of [-1, 1]) {
    const z = k * (HW - 0.17);
    if (sp.id === "procity") {
      lamp(-1, z, 1.08, 0.062, red);
      lamp(-1, z, 0.93, 0.062, amber);
      lamp(-1, z, 0.78, 0.055, head);
    } else {
      patch(-1, z - 0.065, z + 0.065, 1.0, 1.3, red, 0.012);
      patch(-1, z - 0.065, z + 0.065, 0.86, 0.99, amber, 0.012);
      patch(-1, z - 0.065, z + 0.065, 0.73, 0.85, head, 0.012);
    }
    lamp(-1, k * (HW - 0.3), H - 0.16, 0.032, red);
  }
  patch(-1, -0.26, 0.26, 0.385, 0.505, plateMat, 0.014);
  patch(-1, -0.28, 0.28, 2.73, 2.79, red, 0.012);
  // motor havalandırma ızgarası (arkadan bakınca solda)
  const gz = sp.id === "procity" ? -0.48 : 0;
  const gw = sp.id === "procity" ? 0.7 : 1.25;
  const [g0, g1] = sp.id === "procity" ? [1.72, 2.66] : [0.68, 0.94];
  patch(-1, gz - gw / 2, gz + gw / 2, g0, g1, black, 0.008);
  for (let y = g0 + 0.035; y < g1 - 0.02; y += 0.062) box(0.022, 0.022, gw - 0.07, skin, [faceX(-1, gz, y) - 0.016, y, gz]);
  cyl(0.065, 0.16, "x", chrome, [-L / 2 + 0.22, 0.31, -HW + 0.4]);
  cyl(0.05, 0.17, "x", black, [-L / 2 + 0.215, 0.31, -HW + 0.4]);

  /* ------------------------------ tavan donanımı ---------------------------- */
  const pod = (d0: number, d1: number, hh: number, w: number) => {
    rbox(d1 - d0, hh + 0.08, w, 0.07, capPaint, [X((d0 + d1) / 2), H + hh / 2 - 0.04, 0]);
    const n = Math.floor((d1 - d0) / 0.5);
    for (let i = 0; i < n; i++)
      for (const side of [-1, 1]) box(0.3, 0.02, 0.012, dark, [X(d0 + 0.35 + i * 0.47), H + hh * 0.45, side * (w / 2 + 0.002)]);
  };
  const fan = (d: number) => {
    cyl(0.22, 0.03, "y", dark, [X(d), H + sp.height - H + 0.0, 0]);
    mesh(new THREE.TorusGeometry(0.22, 0.015, 8, 32).rotateX(Math.PI / 2), alu, [X(d), sp.height + 0.015, 0]);
  };
  const hh = sp.height - H;
  if (sp.id === "conecto") {
    pod(0.9, 2.9, hh * 0.8, 1.6);
    pod(4.3, 7.6, hh, 1.95);
    pod(11.8, 14.2, hh, 1.95);
    pod(15.0, 17.3, hh * 0.85, 2.0);
    fan(5.2);
    fan(12.8);
  } else if (sp.id === "procity") {
    pod(0.5, 1.6, hh * 0.6, 1.8);
    pod(3.9, 6.9, hh, 1.9);
    pod(10.4, 11.75, hh, 2.25);
    fan(4.6);
    fan(5.6);
    fan(6.4);
  } else {
    pod(0.7, 2.4, hh * 0.6, 1.5);
    pod(3.6, 6.2, hh, 1.75);
    pod(7.7, 9.0, hh * 0.8, 1.8);
    fan(4.4);
    fan(5.4);
  }
  for (const d of [2.4, L - 2.4]) if (!sp.bellows || d < sp.bellows[0] || d > sp.bellows[1]) rbox(0.62, 0.05, 0.62, 0.02, liner, [X(d), H + 0.012, 0]);

  mergeByMaterial(group, moving);

  return {
    group,
    spec: sp,
    setDoors: (t) => doorFns.forEach((f) => f(t)),
    spin: (dist) => wheels.forEach((w) => (w.rotation.z = -dist / R)),
    setLed: (text) => void ledTexture(text, led),
    dispose: () => {
      group.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        m.geometry.dispose();
        const mat = m.material as THREE.MeshStandardMaterial;
        mat.map?.dispose();
        mat.dispose();
      });
    },
  };
}
