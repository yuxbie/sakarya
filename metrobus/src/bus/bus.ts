import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { SPEC, HW, NOSE, X, AXLES, Y, CORNER, SECTIONS, DOORS, DOOR_TOP } from "./spec";
import { sideTexture, frontTexture, rearTexture, plateTexture, ledTexture, warningTexture, canvas, toTex, FACE } from "./textures";

type V3 = [number, number, number];

const std = (color: string | number, roughness = 0.6, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

export interface BusRig {
  group: THREE.Group;
  setDoors: (t: number) => void;
  spin: (dist: number) => void;
  setNight: (n: number) => void;
  setLed: (text: string) => void;
}

export function buildBus(ledText: string): BusRig {
  const group = new THREE.Group();
  group.name = "Sakarya_Metrobus_OtokarKentXL";

  const paintWhite = new THREE.MeshPhysicalMaterial({ color: "#e9eae9", roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.1 });
  const black = std("#0b0c0e", 0.45, 0.2);
  const gloss = new THREE.MeshPhysicalMaterial({ color: "#050607", roughness: 0.12, clearcoat: 1 });
  const rubber = std("#121213", 0.88);
  const chrome = std("#d8dce0", 0.18, 1);
  const alu = std("#b9bec3", 0.32, 0.95);
  const plastic = std("#2b2d31", 0.7);
  const yellow = std("#f2b705", 0.35, 0.3);
  const inner = std("#b9bcc0", 0.8);
  const seatMat = std("#23406e", 0.85);
  const doorGlass = new THREE.MeshPhysicalMaterial({ color: "#0a1118", roughness: 0.03, transparent: true, opacity: 0.6, depthWrite: false, envMapIntensity: 1.6, side: THREE.DoubleSide });

  const emissives: { m: THREE.MeshStandardMaterial; day: number; night: number }[] = [];
  const glow = (color: string, day: number, night: number, base = color) => {
    const m = std(base, 0.15, 0, { emissive: new THREE.Color(color), emissiveIntensity: day });
    emissives.push({ m, day, night });
    return m;
  };
  const headWhite = glow("#fff6e0", 1.6, 3.5);
  const amber = glow("#ff9a00", 0.25, 2.5);
  const tailRed = glow("#ff1a10", 0.25, 3, "#7a0505");
  const ceilLight = glow("#fff3d8", 0.15, 3, "#dddddd");

  function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, pos: V3 = [0, 0, 0], parent: THREE.Object3D = group, cast = true) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    m.castShadow = cast;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  const box = (w: number, h: number, d: number, mat: THREE.Material, pos: V3, parent?: THREE.Object3D) =>
    mesh(new THREE.BoxGeometry(w, h, d), mat, pos, parent);
  const rbox = (w: number, h: number, d: number, r: number, mat: THREE.Material, pos: V3, parent?: THREE.Object3D) =>
    mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat, pos, parent);
  const tube = (pts: V3[], r: number, mat: THREE.Material, parent?: THREE.Object3D) =>
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "catmullrom", 0.15), Math.max(8, pts.length * 10), r, 10), mat, [0, 0, 0], parent);

  /* ------------------------------ Yan duvarlar ------------------------------ */
  const sideMats = ([1, -1] as const).map((s) => {
    const map = sideTexture(s);
    return {
      solid: new THREE.MeshPhysicalMaterial({ map, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.05, alphaTest: 0.95 }),
      glass: new THREE.MeshPhysicalMaterial({ map, roughness: 0.03, transparent: true, depthWrite: false, envMapIntensity: 2.6 }),
      back: new THREE.MeshBasicMaterial({ color: "#0b1016", transparent: true, opacity: 0.22, depthWrite: false, side: THREE.BackSide }),
    };
  });

  // (d, y) düzleminde bir parça -> yan yüzey
  function sidePiece(side: 1 | -1, shape: THREE.Shape, glass: boolean) {
    const geo = new THREE.ShapeGeometry(shape, 24);
    const p = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const d = p.getX(i);
      const y = p.getY(i);
      uv.setXY(i, side === 1 ? (SPEC.length - d) / SPEC.length : d / SPEC.length, (y - 0.3) / (3.07 - 0.3));
      p.setXYZ(i, X(d), y, side * HW);
    }
    // +d yönü -X olduğundan sağ tarafta sarım yönünü çevir
    if (side === 1) {
      const idx = geo.index!;
      for (let i = 0; i < idx.count; i += 3) {
        const a = idx.getX(i);
        idx.setX(i, idx.getX(i + 2));
        idx.setX(i + 2, a);
      }
    }
    geo.computeVertexNormals();
    const m = sideMats[side === 1 ? 0 : 1];
    mesh(geo, m.solid);
    // içeriden bakınca yazılar ters görünmesin: yalnızca hafif cam filmi
    if (glass) mesh(geo, m.back, [0, 0, 0], group, false).renderOrder = 1;
    if (glass) mesh(geo, m.glass, [0, 0, 0], group, false).renderOrder = 2;
  }

  const rectShape = (d0: number, d1: number, y0: number, y1: number) =>
    new THREE.Shape([new THREE.Vector2(d0, y0), new THREE.Vector2(d1, y0), new THREE.Vector2(d1, y1), new THREE.Vector2(d0, y1)]);

  const AR = 0.57;
  function lowerShape(d0: number, d1: number) {
    const s = new THREE.Shape();
    const a0 = Math.asin((Y.bottom - SPEC.tyreR) / AR);
    s.moveTo(d0, Y.bottom);
    for (const a of AXLES) {
      if (a < d0 || a > d1) continue;
      const dx = Math.cos(a0) * AR;
      s.lineTo(Math.max(d0, a - dx), Y.bottom);
      s.absarc(a, SPEC.tyreR, AR, Math.PI - a0, a0, true);
    }
    s.lineTo(d1, Y.bottom);
    s.lineTo(d1, Y.glass);
    s.lineTo(d0, Y.glass);
    return s;
  }

  for (const side of [1, -1] as const) {
    for (const [s0, s1] of SECTIONS) {
      const cuts = side === 1 ? DOORS.filter(([a, b]) => a >= s0 && b <= s1) : [];
      let start = s0;
      const segs: [number, number][] = [];
      for (const [a, b] of cuts) {
        segs.push([start, a]);
        start = b;
      }
      segs.push([start, s1]);
      for (const [a, b] of segs) {
        if (b - a < 0.02) continue;
        sidePiece(side, lowerShape(a, b), false);
        sidePiece(side, rectShape(a, b, Y.glass, Y.roof), true);
        // iç kaplama
        const liner = mesh(new THREE.PlaneGeometry(b - a, Y.glass - 0.45), inner, [X((a + b) / 2), (Y.glass + 0.45) / 2, side * (HW - 0.07)], group, false);
        if (side === 1) liner.rotation.y = Math.PI;
        if (AXLES.some((x) => x > a - 0.5 && x < b + 0.5)) liner.visible = false;
      }
      for (const [a, b] of cuts) sidePiece(side, rectShape(a, b, DOOR_TOP, Y.roof), true);
    }
  }

  /* ---------------------------------- Kapılar ---------------------------------- */
  const doorUpdaters: ((t: number) => void)[] = [];
  DOORS.forEach(([a, b], di) => {
    const w = (b - a) / 2;
    const h = DOOR_TOP - 0.36;
    // basamak ve üst kasa
    box(b - a, 0.07, 0.25, alu, [X((a + b) / 2), 0.35, HW - 0.14]);
    box(b - a + 0.06, 0.06, 0.05, black, [X((a + b) / 2), DOOR_TOP, HW - 0.01]);
    [-1, 1].forEach((leaf) => {
      // leaf = +1: ön kanat (+X)
      const pivot = new THREE.Group();
      const cx = X((a + b) / 2);
      const hingeX = cx + leaf * w;
      pivot.position.set(hingeX, 0.36 + h / 2, HW - 0.015);
      group.add(pivot);
      const lx = -leaf * (w / 2);
      const fw = 0.055;
      box(w - 0.01, fw, 0.045, gloss, [lx, h / 2 - fw / 2, 0], pivot);
      box(w - 0.01, 0.14, 0.045, gloss, [lx, -h / 2 + 0.07, 0], pivot);
      box(fw, h, 0.045, gloss, [lx - w / 2 + fw / 2, 0, 0], pivot);
      box(fw, h, 0.045, gloss, [lx + w / 2 - fw / 2, 0, 0], pivot);
      box(0.018, h, 0.05, rubber, [lx - leaf * (w / 2 - 0.004), 0, 0], pivot);
      const gl = mesh(new THREE.PlaneGeometry(w - 0.1, h - 0.18), doorGlass, [lx, 0.04, 0], pivot, false);
      gl.renderOrder = 3;
      tube([[lx + 0.18, -0.35, -0.05], [lx + 0.18, 0.45, -0.07], [lx + 0.18, 0.75, -0.05]], 0.016, yellow, pivot);
      doorUpdaters.push((t) => {
        if (di === 0) {
          pivot.rotation.y = -leaf * t * Math.PI * 0.48;
        } else {
          const out = Math.min(1, t * 3);
          const slide = Math.max(0, (t - 0.25) / 0.75);
          pivot.position.set(hingeX + leaf * slide * w * 0.95, 0.36 + h / 2, HW - 0.015 + out * 0.1);
        }
      });
    });
  });

  /* ------------------------------- Ön ve arka yüz ------------------------------- */
  const R = CORNER - 0.05;
  const inset = (z: number) => {
    const a = Math.min(Math.abs(z), HW);
    const t = Math.max(0, (a - (HW - R)) / R);
    return 0.05 * (a / HW) ** 2 + R * (1 - Math.sqrt(Math.max(0, 1 - t * t)));
  };
  const rake = (z: number, y: number) => Math.max(0, y - 1.3) * 0.055 * (1 - Math.min(1, Math.abs(z) / HW) ** 8);
  const frontX = (z: number, y: number) => NOSE - inset(z) - rake(z, y);
  const rearX = (z: number) => -NOSE + inset(z);

  function faceGeo(dir: 1 | -1, y0: number, y1: number) {
    const nz = 72;
    const ny = 40;
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    for (let j = 0; j <= ny; j++) {
      const y = y0 + ((y1 - y0) * j) / ny;
      for (let i = 0; i <= nz; i++) {
        const z = HW * Math.sin(-Math.PI / 2 + (Math.PI * i) / nz);
        pos.push(dir === 1 ? frontX(z, y) : rearX(z), y, z);
        uv.push(dir === 1 ? (HW - z) / SPEC.width : (z + HW) / SPEC.width, (y - FACE.y0) / (FACE.y1 - FACE.y0));
      }
    }
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nz; i++) {
        const a = j * (nz + 1) + i;
        const b = a + 1;
        const c = a + nz + 1;
        const d = c + 1;
        if (dir === 1) idx.push(a, c, b, b, c, d);
        else idx.push(a, b, c, b, d, c);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  const fTex = frontTexture();
  const rTex = rearTexture();
  for (const [dir, map] of [[1, fTex], [-1, rTex]] as const) {
    const geo = faceGeo(dir, Y.bottom, Y.roof + 0.02);
    mesh(geo, new THREE.MeshPhysicalMaterial({ map, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.04, alphaTest: 0.95, side: THREE.DoubleSide }));
    if (dir === 1)
      mesh(geo, new THREE.MeshPhysicalMaterial({ map, roughness: 0.02, transparent: true, depthWrite: false, envMapIntensity: 2.2 }), [0, 0, 0], group, false).renderOrder = 4;
  }

  // ön yüzeye oturan parça: u = izleyicinin soluna göre (z = -u)
  function frontPatch(u0: number, u1: number, y0: number, y1: number, off: number, mat: THREE.Material) {
    const g = new THREE.PlaneGeometry(u1 - u0, y1 - y0, 40, 6);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) + (u0 + u1) / 2;
      const y = p.getY(i) + (y0 + y1) / 2;
      p.setXYZ(i, frontX(-u, y) + off, y, -u);
    }
    g.computeVertexNormals();
    return mesh(g, mat, [0, 0, 0], group, false);
  }

  function frontShape(pts: [number, number][], off: number, mat: THREE.Material) {
    const shape = new THREE.Shape(pts.map(([u, y]) => new THREE.Vector2(u, y)));
    let g: THREE.BufferGeometry = new THREE.ShapeGeometry(shape).toNonIndexed();
    // köşe eğrisine oturması için üçgenleri böl
    for (let n = 0; n < 3; n++) {
      const p = g.attributes.position;
      const out: number[] = [];
      for (let i = 0; i < p.count; i += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(p, i + k));
        const ab = a.clone().lerp(b, 0.5);
        const bc = b.clone().lerp(c, 0.5);
        const ca = c.clone().lerp(a, 0.5);
        for (const v of [a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca]) out.push(v.x, v.y, v.z);
      }
      g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(out, 3));
    }
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i);
      const y = p.getY(i);
      p.setXYZ(i, frontX(-u, y) + off, y, -u);
    }
    g.computeVertexNormals();
    return mesh(g, mat, [0, 0, 0], group, false);
  }

  // LED tabela
  const led = ledTexture(ledText);
  const ledMat = new THREE.MeshStandardMaterial({ name: "LED · Ön tabela", color: "#10171e", emissiveMap: led, emissive: "#ffffff", emissiveIntensity: 2.25, roughness: 0.39, envMapIntensity: 0.16 });
  frontPatch(-0.836, 0.836, 2.712, 2.926, 0.008, ledMat).name = "LED_Front";

  // plaka
  const plate = plateTexture();
  const plateMat = std("#ffffff", 0.35, 0, { map: plate });
  frontPatch(-0.28, 0.28, 0.4, 0.54, 0.016, plateMat);
  const rp = mesh(new THREE.PlaneGeometry(0.56, 0.14), plateMat, [-NOSE - 0.012, 0.47, 0]);
  rp.rotation.y = -Math.PI / 2;

  // farlar
  const lampBlack = new THREE.MeshPhysicalMaterial({ color: "#16181b", roughness: 0.08, metalness: 0.6, clearcoat: 1, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    const pts: [number, number][] = [[1.23, 1.06], [1.1, 1.05], [0.93, 0.88], [0.66, 0.69], [0.7, 0.64], [1.02, 0.67], [1.17, 0.78], [1.24, 0.92]].map(
      ([u, y]) => [u * s, y],
    );
    if (s === 1) pts.reverse();
    frontShape(pts, 0.012, lampBlack);
    tube([...pts, pts[0]].map(([u, y]) => [frontX(-u, y) + 0.016, y, -u] as V3), 0.008, chrome);
    const lens = (u: number, y: number, r: number, m: THREE.Material) => {
      const x = frontX(-u * s, y) + 0.015;
      const ring = mesh(new THREE.TorusGeometry(r * 1.18, r * 0.22, 8, 24), chrome, [x, y, -u * s]);
      ring.rotation.y = Math.PI / 2;
      const b = mesh(new THREE.SphereGeometry(r, 20, 12), m, [x, y, -u * s]);
      b.scale.x = 0.4;
    };
    lens(1.15, 0.965, 0.042, amber);
    lens(1.04, 0.875, 0.048, headWhite);
    lens(0.9, 0.76, 0.062, headWhite);
    lens(0.86, 0.45, 0.045, headWhite);
    // üst köşe sinyal ve konum lambaları
    rbox(0.04, 0.04, 0.09, 0.015, amber, [frontX(s * 1.0, 3.0) + 0.01, 3.0, s * 1.0]);
    // arka stoplar
    for (const [y, m] of [[1.45, tailRed], [1.25, amber], [1.05, headWhite]] as const) {
      const c = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.04, 24), m === headWhite ? chrome : m, [rearX(s * 1.08) - 0.015, y, s * 1.08]);
      c.rotation.z = Math.PI / 2;
    }
    rbox(0.04, 0.05, 0.3, 0.015, tailRed, [-NOSE - 0.005, 2.93, s * 0.75]);
  }

  // silecekler
  const wipe = (pts: [number, number][], r: number) => tube(pts.map(([u, y]) => [frontX(-u, y) + 0.035, y, -u] as V3), r, black);
  wipe([[-0.55, 1.29], [-0.25, 1.42], [0.12, 1.52]], 0.012);
  wipe([[-0.9, 1.55], [0.2, 1.52]], 0.016);
  wipe([[0.75, 1.27], [0.55, 1.4], [0.3, 1.46]], 0.012);
  wipe([[0.15, 1.44], [1.0, 1.47]], 0.016);
  // cam üstü kamera / sensör yeşil ışıkları
  const green = glow("#30ff70", 1.2, 3);
  for (const u of [-0.6, 0.62]) mesh(new THREE.SphereGeometry(0.018, 10, 8), green, [frontX(-u, 2.48) + 0.02, 2.48, -u]);

  /* -------------------------------- Dikiz aynaları ------------------------------- */
  const warn = std("#ffffff", 0.4, 0, { map: warningTexture(), transparent: true });
  for (const s of [1, -1]) {
    const z = s * 1.43;
    const mx = NOSE + 0.28;
    const ym = s === 1 ? 2.2 : 2.25;
    tube([[NOSE - 0.32, 2.62, s * 1.2], [NOSE + 0.02, 2.72, s * 1.32], [mx, 2.66, z], [mx, ym + 0.2, z]], 0.035, black);
    if (s === 1) {
      rbox(0.16, 0.11, 0.42, 0.05, gloss, [NOSE + 0.06, 2.65, 1.34]);
      rbox(0.14, 0.1, 0.18, 0.045, gloss, [mx, 2.62, 1.55]);
    }
    rbox(0.15, 0.52, 0.24, 0.06, gloss, [mx, ym, z]);
    rbox(0.012, 0.4, 0.18, 0.005, chrome, [mx - 0.079, ym + 0.02, z]);
    rbox(0.13, 0.17, 0.22, 0.05, gloss, [mx - 0.01, ym - 0.36, z]);
    const t = mesh(new THREE.PlaneGeometry(0.13, 0.13), warn, [mx + 0.08, ym - 0.14, z]);
    t.rotation.y = Math.PI / 2;
  }

  /* ------------------------------------ Tavan ----------------------------------- */
  function plan(d0: number, d1: number, halfW: number, r0: number, r1: number) {
    const s = new THREE.Shape();
    const xa = X(d1);
    const xb = X(d0);
    s.moveTo(xa + r1, -halfW);
    s.lineTo(xb - r0, -halfW);
    s.quadraticCurveTo(xb, -halfW, xb, -halfW + r0);
    s.lineTo(xb, halfW - r0);
    s.quadraticCurveTo(xb, halfW, xb - r0, halfW);
    s.lineTo(xa + r1, halfW);
    s.quadraticCurveTo(xa, halfW, xa, halfW - r1);
    s.lineTo(xa, -halfW + r1);
    s.quadraticCurveTo(xa, -halfW, xa + r1, -halfW);
    return s;
  }
  function slab(shape: THREE.Shape, y: number, h: number, mat: THREE.Material, bevel = 0.02) {
    const g = new THREE.ExtrudeGeometry(shape, { depth: h - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 3 });
    g.rotateX(-Math.PI / 2);
    return mesh(g, mat, [0, y + bevel, 0]);
  }
  slab(plan(0.09, 10.75, HW, 0.25, 0.02), Y.roof - 0.02, 0.07, paintWhite);
  slab(plan(12.25, SPEC.length - 0.04, HW, 0.02, 0.25), Y.roof - 0.02, 0.07, paintWhite);

  const [gc, gg] = canvas(512, 256);
  gg.fillStyle = "#d9dbdc";
  gg.fillRect(0, 0, 512, 256);
  gg.fillStyle = "#3a3d41";
  for (const x0 of [60, 290]) {
    gg.fillRect(x0, 45, 162, 166);
    gg.strokeStyle = "#9a9ea3";
    gg.lineWidth = 5;
    for (let x = x0 + 12; x < x0 + 162; x += 14) {
      gg.beginPath();
      gg.moveTo(x, 50);
      gg.lineTo(x, 206);
      gg.stroke();
    }
  }
  const grill = std("#ffffff", 0.55, 0.2, { map: toTex(gc) });
  const ac = (d: number, len: number, wid: number) => {
    rbox(len, 0.2, wid, 0.08, paintWhite, [X(d), 3.145, 0]);
    const top = mesh(new THREE.PlaneGeometry(len * 0.75, wid * 0.8), grill, [X(d), SPEC.height + 0.001, 0]);
    top.rotation.x = -Math.PI / 2;
  };
  ac(3.2, 2.9, 1.75);
  ac(8.3, 2.4, 1.7);
  ac(15.0, 3.1, 1.75);
  rbox(2.2, 0.15, 1.5, 0.06, paintWhite, [X(18.8), 3.12, 0]);
  for (const d of [1.1, 5.8, 13.0, 17.4]) rbox(0.75, 0.05, 0.75, 0.02, plastic, [X(d), 3.07, 0]);
  tube([[X(1.4), 3.05, -0.7], [X(1.5), 3.23, -0.7]], 0.008, black);

  /* ---------------------------------- Alt şasi ---------------------------------- */
  for (const [a, b] of [[0.35, 2.1], [3.3, 8.0], [9.2, 10.75], [12.25, 15.38], [18.2, 20.65]]) {
    box(b - a, 0.1, 2.36, black, [X((a + b) / 2), 0.38, 0]);
    box(b - a - 0.2, 0.18, 1.0, plastic, [X((a + b) / 2), 0.32, 0]);
  }
  const floorMat = std("#4b4d52", 0.75);
  for (const [a, b] of SECTIONS) box(b - a, 0.03, 2.4, floorMat, [X((a + b) / 2), 0.45, 0]);

  /* --------------------------------- Tekerlekler -------------------------------- */
  const tr = SPEC.tyreR;
  const lathe = (pts: [number, number][], mat: THREE.Material) => {
    const g = new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), 56);
    g.rotateX(Math.PI / 2);
    return new THREE.Mesh(g, mat);
  };
  const rimMat = std("#c6cacd", 0.3, 0.92, { side: THREE.DoubleSide });
  const tyreMat = std("#141415", 0.86, 0, { side: THREE.DoubleSide });
  const spinners: THREE.Object3D[] = [];
  const wheel = (front: boolean) => {
    const w = new THREE.Group();
    const add = (m: THREE.Mesh) => {
      m.castShadow = m.receiveShadow = true;
      w.add(m);
      return m;
    };
    add(lathe([[0.29, -0.115], [0.36, -0.138], [0.44, -0.14], [0.468, -0.122], [tr, -0.095], [tr, 0.095], [0.468, 0.122], [0.44, 0.14], [0.36, 0.138], [0.29, 0.115]], tyreMat));
    for (const z of [-0.055, 0, 0.055]) add(new THREE.Mesh(new THREE.TorusGeometry(tr, 0.006, 6, 56), black)).position.z = z;
    for (const r of [0.38, 0.405]) add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.005, 6, 56), rubber)).position.z = 0.14;
    add(
      lathe(
        front
          ? [[0.001, 0.13], [0.07, 0.125], [0.11, 0.09], [0.12, 0.05], [0.2, 0.045], [0.25, 0.08], [0.27, 0.115], [0.3, 0.125], [0.295, 0.1]]
          : [[0.001, 0.07], [0.09, 0.065], [0.1, -0.01], [0.16, -0.015], [0.24, 0.05], [0.27, 0.115], [0.3, 0.125], [0.295, 0.1]],
        rimMat,
      ),
    );
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const hole = add(new THREE.Mesh(new THREE.CircleGeometry(0.036, 20), black));
      hole.position.set(Math.cos(a) * 0.208, Math.sin(a) * 0.208, front ? 0.068 : 0.04);
    }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const nut = add(new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.05, 6), chrome));
      nut.rotation.x = Math.PI / 2;
      nut.position.set(Math.cos(a) * 0.135, Math.sin(a) * 0.135, front ? 0.07 : 0.01);
    }
    return w;
  };

  AXLES.forEach((d, ai) => {
    for (const s of [1, -1]) {
      const holder = new THREE.Group();
      holder.position.set(X(d), tr, s * (HW - 0.18));
      if (s === -1) holder.rotation.y = Math.PI;
      const sp = wheel(ai === 0);
      sp.userData.dir = s;
      holder.add(sp);
      group.add(holder);
      spinners.push(sp);
      if (ai === 2) {
        const inn = wheel(false);
        inn.position.z = -0.31;
        inn.userData.dir = s;
        holder.add(inn);
        spinners.push(inn);
      }
      // davlumbaz
      const a0 = Math.asin((Y.bottom - tr) / AR);
      const liner = mesh(new THREE.CylinderGeometry(AR, AR, 0.62, 32, 1, true, Math.PI / 2, Math.PI), std("#0a0a0b", 0.95, 0, { side: THREE.DoubleSide }), [X(d), tr, s * (HW - 0.32)]);
      liner.rotation.x = Math.PI / 2;
      const trim = mesh(new THREE.TorusGeometry(AR + 0.012, 0.025, 8, 48, Math.PI - 2 * a0), black, [X(d), tr, s * HW]);
      trim.rotation.z = a0;
      // iç mekândaki teker kutusu
      box(1.2, 0.62, 0.52, inner, [X(d), 0.79, s * (HW - 0.65 + 0.04)]).visible = ai !== 0;
    }
    const axle = mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.0, 12), plastic, [X(d), tr, 0]);
    axle.rotation.x = Math.PI / 2;
  });

  /* ------------------------------------ Körük ----------------------------------- */
  const ring = (w: number, y0: number, y1: number, th: number, depth: number, mat: THREE.Material, d: number) => {
    const rr = (p: THREE.Path, hw: number, a: number, b: number, r: number) => {
      p.moveTo(-hw + r, a);
      p.lineTo(hw - r, a);
      p.quadraticCurveTo(hw, a, hw, a + r);
      p.lineTo(hw, b - r);
      p.quadraticCurveTo(hw, b, hw - r, b);
      p.lineTo(-hw + r, b);
      p.quadraticCurveTo(-hw, b, -hw, b - r);
      p.lineTo(-hw, a + r);
      p.quadraticCurveTo(-hw, a, -hw + r, a);
    };
    const s = new THREE.Shape();
    rr(s, w / 2, y0, y1, 0.22);
    const h = new THREE.Path();
    rr(h, w / 2 - th, y0 + th, y1 - th, 0.15);
    s.holes.push(h);
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 });
    g.translate(0, 0, -depth / 2);
    g.rotateY(Math.PI / 2);
    mesh(g, mat, [X(d), 0, 0]);
  };
  const bellow = std("#8f9398", 0.78);
  const bellowD = std("#5d6166", 0.85);
  for (let i = 0; i < 17; i++) {
    const d = 10.8 + i * 0.0875;
    ring(i % 2 ? 2.38 : 2.52, i % 2 ? 0.42 : 0.35, i % 2 ? 3.0 : 3.07, 0.09, 0.052, i % 2 ? bellowD : bellow, d);
  }
  ring(2.56, 0.33, 3.09, 0.14, 0.06, alu, 10.76);
  ring(2.56, 0.33, 3.09, 0.14, 0.06, alu, 12.24);
  mesh(new THREE.CylinderGeometry(1.08, 1.08, 0.04, 48), alu, [X(11.5), 0.47, 0]);

  /* ---------------------------------- İç mekân ---------------------------------- */
  const seat = (d: number, z: number, y: number, back: 1 | -1 = -1) => {
    rbox(0.43, 0.09, 0.43, 0.035, seatMat, [X(d), y, z]);
    rbox(0.09, 0.62, 0.43, 0.04, seatMat, [X(d) + back * 0.22, y + 0.34, z]);
    box(0.05, y - 0.46, 0.05, alu, [X(d), (y + 0.46) / 2, z]);
    tube([[X(d) + back * 0.25, y + 0.66, z - 0.16], [X(d) + back * 0.25, y + 0.74, z], [X(d) + back * 0.25, y + 0.66, z + 0.16]], 0.014, yellow);
  };
  const doorAt = (d: number) => DOORS.some(([a, b]) => d > a - 0.35 && d < b + 0.35);
  for (const d of [2.7, 3.5, 4.3, 5.1, 5.7, 8.3, 9.1, 9.9, 13.1, 13.9, 14.8, 15.7, 16.6, 17.4, 18.2, 19.2, 20.2]) {
    const hi = AXLES.some((a) => Math.abs(a - d) < 0.7) ? 1.2 : 0.9;
    seat(d, -0.98, hi);
    if (!(d > 13 && d < 15)) seat(d, -0.53, hi);
    if (!doorAt(d)) seat(d, 0.98, hi);
  }
  for (const z of [-0.5, 0.5]) {
    for (const [a, b] of SECTIONS) {
      tube([[X(a + 1.2), 2.4, z], [X(b - 0.2), 2.4, z]], 0.018, yellow);
      box(b - a - 1.4, 0.02, 0.12, ceilLight, [X((a + b) / 2 + 0.5), 2.93, z * 1.5]);
    }
  }
  for (const d of [2.15, 4.7, 5.95, 7.8, 9.5, 12.45, 14.3, 16.2, 18.5]) {
    tube([[X(d), 0.47, 0.55], [X(d), 2.98, 0.55]], 0.019, yellow);
    tube([[X(d + 0.4), 0.47, -0.4], [X(d + 0.4), 2.98, -0.4]], 0.019, yellow);
  }
  for (const [a, b] of SECTIONS) slab(plan(a + 0.05, b - 0.05, HW - 0.04, 0.02, 0.02), 2.955, 0.02, inner, 0);

  // şoför kabini
  rbox(0.4, 0.5, 2.3, 0.08, plastic, [NOSE - 0.42, 0.98, 0]);
  rbox(0.5, 0.14, 0.8, 0.05, black, [NOSE - 0.55, 1.28, -0.68]);
  rbox(0.08, 0.16, 0.26, 0.02, glow("#4aa8ff", 0.4, 1.4, "#0a1a2a"), [NOSE - 0.62, 1.4, -0.28]);
  const sw = mesh(new THREE.TorusGeometry(0.22, 0.022, 10, 32), black, [NOSE - 0.82, 1.4, -0.65]);
  sw.rotation.set(0, Math.PI / 2, 0);
  sw.rotateX(-0.9);
  box(0.9, 0.5, 0.06, plastic, [X(1.75), 0.75, -0.2]);
  const shirt = std("#eef1f5", 0.8);
  const skin = std("#b98263", 0.7);
  const hair = std("#231a14", 0.9);
  const person = (d: number, z: number, y: number, driving: boolean) => {
    const cap = (r: number, l: number, m: THREE.Material, p: V3) => mesh(new THREE.CapsuleGeometry(r, l, 6, 14), m, p);
    const x = X(d);
    cap(0.19, 0.34, shirt, [x, y + 0.34, z]).scale.set(0.75, 1, 1.1);
    cap(0.05, 0.07, skin, [x, y + 0.72, z]);
    mesh(new THREE.SphereGeometry(0.125, 24, 18), skin, [x + 0.01, y + 0.86, z]).scale.y = 1.15;
    mesh(new THREE.SphereGeometry(0.132, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.4), hair, [x - 0.005, y + 0.885, z]).scale.y = 1.15;
    for (const s of [-1, 1]) {
      tube([[x, y + 0.55, z + s * 0.21], [x + 0.08, y + 0.24, z + s * 0.28], driving ? [x + 0.38, y + 0.34, z + s * 0.18] : [x + 0.05, y - 0.04, z + s * 0.27]], 0.052, shirt);
      mesh(new THREE.SphereGeometry(0.048, 12, 8), skin, driving ? [x + 0.4, y + 0.34, z + s * 0.17] : [x + 0.05, y - 0.07, z + s * 0.27]);
      if (!driving) cap(0.08, 0.72, black, [x, y - 0.45, z + s * 0.1]);
      else tube([[x, y, z + s * 0.12], [x + 0.4, y + 0.02, z + s * 0.14], [x + 0.46, y - 0.4, z + s * 0.14]], 0.075, black);
    }
    for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.014, 8, 6), hair, [x + 0.128, y + 0.885, z + s * 0.045]);
  };
  seat(1.35, -0.65, 0.88);
  person(1.3, -0.65, 0.94, true);
  person(1.9, 0.5, 1.37, false);

  // gece farları
  const beams: THREE.SpotLight[] = [];
  for (const z of [-0.9, 0.9]) {
    const l = new THREE.SpotLight("#fff0d0", 0, 45, 0.42, 0.7, 1.4);
    l.position.set(NOSE + 0.05, 0.8, z);
    l.target.position.set(NOSE + 14, 0, z);
    group.add(l, l.target);
    beams.push(l);
  }
  const cabin: THREE.PointLight[] = [];
  for (const d of [4.5, 9, 14, 18.5]) {
    const l = new THREE.PointLight("#ffe9c4", 0, 8, 1.2);
    l.position.set(X(d), 2.6, 0);
    group.add(l);
    cabin.push(l);
  }

  return {
    group,
    setDoors: (t) => doorUpdaters.forEach((f) => f(t)),
    spin: (dist) => spinners.forEach((s) => (s.rotation.z -= (dist / tr) * s.userData.dir)),
    setNight: (n) => {
      emissives.forEach((e) => (e.m.emissiveIntensity = THREE.MathUtils.lerp(e.day, e.night, n)));
      ledMat.emissiveIntensity = 2.25 + n * 0.35;
      beams.forEach((l) => (l.intensity = n * 180));
      cabin.forEach((l) => (l.intensity = n * 24));
    },
    setLed: (t) => ledTexture(t, led),
  };
}
