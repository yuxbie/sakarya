import { drawDisplay } from "./led";
import * as THREE from "three";
import { SPEC, Y, AXLES, DOORS } from "./spec";

export const RED = "#d3121a";
const HEAD = "'Oswald', 'Barlow Semi Condensed', Impact, sans-serif";
const SANS = "'Barlow Semi Condensed', 'Arial Narrow', Arial, sans-serif";
const SCRIPT = "'Kaushan Script', cursive";

let maxTex = 8192;
export const setMaxTexture = (n: number) => (maxTex = Math.min(n, 8192));

export function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.round(w);
  c.height = Math.round(h);
  return [c, c.getContext("2d")!] as const;
}

export function toTex(c: HTMLCanvasElement, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  return t;
}

function fitText(g: CanvasRenderingContext2D, text: string, x: number, y: number, w: number, h: number, font: string, weight = 700) {
  g.save();
  g.font = `${weight} 200px ${font}`;
  const m = g.measureText(text);
  const asc = m.actualBoundingBoxAscent || 150;
  const desc = m.actualBoundingBoxDescent || 0;
  g.translate(x, y);
  g.scale(w / m.width, h / (asc + desc));
  g.textAlign = "left";
  g.textBaseline = "alphabetic";
  g.fillText(text, 0, asc);
  g.restore();
}

/** Beyaz dairesel Sakarya amblemi: cami, köprü ve nehir silüeti */
function drawEmblem(g: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  g.save();
  g.translate(cx, cy);
  g.scale(r / 100, r / 100);
  g.fillStyle = "#f4f4f2";
  g.beginPath();
  g.arc(0, 0, 100, 0, Math.PI * 2);
  g.fill();
  g.clip();
  g.fillStyle = RED;
  g.strokeStyle = RED;
  // kubbe
  g.beginPath();
  g.arc(0, 18, 34, Math.PI, 0);
  g.fill();
  g.fillRect(-46, 18, 92, 18);
  g.fillRect(-2, -30, 4, 18);
  // minareler
  for (const mx of [-58, -44, 44, 58]) {
    const top = Math.abs(mx) > 50 ? -30 : -46;
    g.fillRect(mx - 3, top, 6, 36 - top);
    g.beginPath();
    g.moveTo(mx - 5, top);
    g.lineTo(mx, top - 22);
    g.lineTo(mx + 5, top);
    g.fill();
    g.fillRect(mx - 6, top + 20, 12, 4);
  }
  // köprü kemerleri
  g.fillRect(-100, 40, 200, 8);
  g.lineWidth = 6;
  for (let i = -2; i <= 2; i++) {
    g.beginPath();
    g.arc(i * 40, 68, 17, Math.PI, 0);
    g.stroke();
  }
  // nehir
  g.lineWidth = 7;
  for (const yy of [74, 90]) {
    g.beginPath();
    g.moveTo(-100, yy);
    g.bezierCurveTo(-50, yy - 18, 10, yy + 20, 100, yy - 8);
    g.stroke();
  }
  g.restore();
}

function drawScript(g: CanvasRenderingContext2D, x: number, y: number, w: number, s: number) {
  g.save();
  g.fillStyle = "#fff";
  g.translate(x + w / 2, y);
  g.rotate(-0.07);
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = `400 ${s}px ${SCRIPT}`;
  g.fillText("Sakarya", -w * 0.1, -s * 0.48, w);
  g.font = `400 ${s * 1.15}px ${SCRIPT}`;
  g.fillText("yollarda", w * 0.08, s * 0.5, w);
  g.strokeStyle = "#fff";
  g.lineWidth = s * 0.07;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(-w * 0.35, s * 1.2);
  g.quadraticCurveTo(0, s * 0.95, w * 0.45, s * 1.05);
  g.stroke();
  g.restore();
}

/** Yan giydirme. side: 1 = sağ (kapılı), -1 = sol */
export function sideTexture(side: 1 | -1) {
  const L = SPEC.length;
  const ppm = Math.min(390, maxTex / L);
  const y0 = 0.3;
  const y1 = 3.07;
  const [c, g] = canvas(L * ppm, (y1 - y0) * ppm);
  const py = (y: number) => (y1 - y) * ppm;
  // d (önden mesafe) aralığını tuvalde sol kenara çevir
  const px = (dA: number, dB = dA) => (side === 1 ? L - Math.max(dA, dB) : Math.min(dA, dB)) * ppm;
  const rect = (dA: number, dB: number, ya: number, yb: number, color: string) => {
    g.fillStyle = color;
    g.fillRect(px(dA, dB), py(yb), Math.abs(dB - dA) * ppm, (yb - ya) * ppm);
  };

  // kırmızı gövde
  const grad = g.createLinearGradient(0, py(Y.glass), 0, py(y0));
  grad.addColorStop(0, "#dc151d");
  grad.addColorStop(1, "#b80d14");
  g.fillStyle = grad;
  g.fillRect(0, py(Y.glass), c.width, (Y.glass - y0) * ppm);

  // damalı şerit
  const s = 0.065;
  for (let i = 0; i * s < L; i++)
    for (let j = 0; j < 2; j++) {
      g.fillStyle = (i + j) % 2 ? RED : "#f2f2f0";
      g.fillRect(i * s * ppm, py(1.35 - j * s), s * ppm + 1, s * ppm + 1);
    }
  rect(0, L, 1.355, 1.385, "#0b0c0e");
  // alt etek
  rect(0, L, y0, 0.44, "#17181a");

  // cam bandı (yarı saydam)
  g.clearRect(0, py(Y.glassTop), c.width, (Y.glassTop - Y.glass) * ppm);
  const gg = g.createLinearGradient(0, py(Y.glassTop), 0, py(Y.glass));
  gg.addColorStop(0, "rgba(5,8,12,0.92)");
  gg.addColorStop(0.5, "rgba(14,22,30,0.80)");
  gg.addColorStop(1, "rgba(4,6,9,0.90)");
  g.fillStyle = gg;
  g.fillRect(0, py(Y.glassTop), c.width, (Y.glassTop - Y.glass) * ppm);

  // cam çerçeveleri ve sürgülü üst camlar
  const pillars = [0.27, 1.88, 3.3, 4.75, 6.18, 7.57, 9.1, 10.73, 12.27, 14.02, 15.4, 16.85, 18.73, 20.12, 20.73];
  for (const d of pillars) rect(d - 0.035, d + 0.035, Y.glass, Y.glassTop, "#050607");
  rect(0, L, Y.glassTop - 0.07, Y.glassTop, "#050607");
  rect(0, L, Y.glass, Y.glass + 0.05, "#050607");
  g.strokeStyle = "rgba(150,160,170,0.55)";
  g.lineWidth = 0.014 * ppm;
  for (const d of [3.4, 7.7, 9.2, 14.15, 15.5, 17.0]) {
    const w = 1.2;
    g.strokeRect(px(d, d + w), py(2.82), w * ppm, 0.36 * ppm);
    g.beginPath();
    g.moveTo(px(d, d + w) + (w / 2) * ppm, py(2.82));
    g.lineTo(px(d, d + w) + (w / 2) * ppm, py(2.46));
    g.stroke();
  }

  // üst beyaz tavan kenarı
  rect(0, L, Y.glassTop, y1, "#eeefee");
  rect(0, L, Y.glassTop, Y.glassTop + 0.012, "#8a8d90");

  // --- yazılar ---
  const big = (dA: number, dB: number) => {
    g.fillStyle = "#fbfbfb";
    fitText(g, "BÜYÜKŞEHİR", px(dA, dB), py(2.38), (dB - dA) * ppm, 0.66 * ppm, HEAD, 700);
  };
  const kentxl = (d: number) => {
    g.fillStyle = "#fff";
    fitText(g, "KENT XL", px(d, d + 0.55), py(1.6), 0.55 * ppm, 0.095 * ppm, SANS, 800);
  };
  const sticker = (d: number) => {
    const w = 0.62;
    g.strokeStyle = "#fff";
    g.lineWidth = 0.015 * ppm;
    g.strokeRect(px(d, d + w), py(2.18), w * ppm, 0.46 * ppm);
    g.fillStyle = "#fff";
    fitText(g, "ULAŞIMDA", px(d, d + w) + 0.06 * ppm, py(2.12), 0.5 * ppm, 0.11 * ppm, HEAD, 500);
    fitText(g, "SAKARYA", px(d, d + w) + 0.06 * ppm, py(1.96), 0.5 * ppm, 0.17 * ppm, HEAD, 700);
  };
  const script = (d: number) => drawScript(g, px(d, d + 1.15), py(0.9), 1.15 * ppm, 0.25 * ppm);
  const emblem = (d: number) => drawEmblem(g, px(d), py(0.83), 0.47 * ppm);

  if (side === 1) {
    big(2.45, 5.85);
    kentxl(2.3);
    sticker(8.6);
    emblem(4.15);
    script(4.75);
    big(15.1, 18.35);
    sticker(14.35);
    script(14.15);
    emblem(9.75);
  } else {
    big(3.3, 6.9);
    kentxl(2.3);
    sticker(8.8);
    emblem(4.3);
    script(5.1);
    big(14.5, 18.2);
    sticker(12.6);
    emblem(12.95);
    script(13.9);
  }

  // servis kapakları, panel çizgileri, reflektörler
  g.strokeStyle = "rgba(0,0,0,0.35)";
  g.lineWidth = 0.007 * ppm;
  for (const d of [2.0, 3.45, 6.05, 7.75, 9.4, 10.7, 12.3, 15.3, 18.6, 20.2]) {
    const inDoor = side === 1 && DOORS.some(([a, b]) => d > a && d < b);
    if (inDoor || AXLES.some((a) => Math.abs(d - a) < 0.62)) continue;
    g.beginPath();
    g.moveTo(px(d), py(1.2));
    g.lineTo(px(d), py(0.44));
    g.stroke();
  }
  for (const d of [0.4, 3.6, 7.9, 10.4, 12.45, 15.05, 18.5, 20.6]) rect(d - 0.06, d + 0.06, 0.52, 0.57, "#ffb21a");
  g.fillStyle = "#fff";
  fitText(g, "54 B 1070", px(9.9, 10.45), py(1.16), 0.55 * ppm, 0.09 * ppm, SANS, 800);
  fitText(g, "www.sakarya.bel.tr", px(16.2, 17.4), py(1.17), 1.2 * ppm, 0.1 * ppm, SANS, 700);

  return toTex(c);
}

const FW = SPEC.width;
const fy0 = 0.3;
const fy1 = 3.07;
export const FACE = { y0: fy0, y1: fy1 };

function faceCanvas() {
  const ppm = 820;
  const [c, g] = canvas(FW * ppm, (fy1 - fy0) * ppm);
  // u: izleyicinin solundan sağına (metre, merkez = 0)
  const px = (u: number) => (u + FW / 2) * ppm;
  const py = (y: number) => (fy1 - y) * ppm;
  return { c, g, ppm, px, py };
}

export function frontTexture() {
  const { c, g, ppm, px, py } = faceCanvas();
  // siyah üst gövde
  g.fillStyle = "#07080a";
  g.fillRect(0, py(fy1), c.width, c.height);
  // ön cam (yarı saydam)
  const glass = () => {
    g.beginPath();
    g.moveTo(px(-1.17), py(2.6));
    g.quadraticCurveTo(px(0), py(2.66), px(1.17), py(2.6));
    g.lineTo(px(1.19), py(1.37));
    g.quadraticCurveTo(px(0), py(1.25), px(-1.19), py(1.37));
    g.closePath();
  };
  glass();
  g.save();
  g.clip();
  g.clearRect(0, 0, c.width, c.height);
  const gg = g.createLinearGradient(0, py(2.65), 0, py(1.25));
  gg.addColorStop(0, "rgba(10,18,26,0.55)");
  gg.addColorStop(0.25, "rgba(70,100,125,0.20)");
  gg.addColorStop(1, "rgba(20,30,40,0.30)");
  g.fillStyle = gg;
  g.fillRect(0, 0, c.width, c.height);
  g.restore();
  glass();
  g.strokeStyle = "#2a2d31";
  g.lineWidth = 0.02 * ppm;
  g.stroke();

  // erişilebilirlik çıkartmaları (yaya, tekerlekli sandalye, bebek arabası)
  [-1.08, -0.92, -0.76].forEach((u, i) => {
    g.fillStyle = "#1583d6";
    g.beginPath();
    g.arc(px(u), py(1.44), 0.072 * ppm, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = g.fillStyle = "#fff";
    g.lineWidth = 0.014 * ppm;
    g.save();
    g.translate(px(u), py(1.44));
    const m = ppm / 1000;
    g.beginPath();
    if (i === 0) {
      g.arc(0, -40 * m, 9 * m, 0, 7);
      g.fill();
      g.beginPath();
      g.moveTo(0, -27 * m);
      g.lineTo(0, 10 * m);
      g.moveTo(-18 * m, 45 * m);
      g.lineTo(0, 10 * m);
      g.lineTo(18 * m, 45 * m);
      g.moveTo(-18 * m, -5 * m);
      g.lineTo(0, -22 * m);
      g.lineTo(18 * m, -5 * m);
    } else if (i === 1) {
      g.arc(-6 * m, -40 * m, 9 * m, 0, 7);
      g.fill();
      g.beginPath();
      g.moveTo(-6 * m, -27 * m);
      g.lineTo(-4 * m, 8 * m);
      g.lineTo(22 * m, 8 * m);
      g.lineTo(34 * m, 38 * m);
      g.moveTo(16 * m, 16 * m);
      g.arc(-6 * m, 18 * m, 25 * m, 0, Math.PI * 1.65);
    } else {
      g.arc(-2 * m, -8 * m, 30 * m, Math.PI, Math.PI * 1.5);
      g.lineTo(-2 * m, -8 * m);
      g.closePath();
      g.fill();
      g.fillRect(-32 * m, -6 * m, 60 * m, 20 * m);
      g.moveTo(28 * m, -6 * m);
      g.lineTo(44 * m, -36 * m);
      g.stroke();
      g.beginPath();
      g.arc(-20 * m, 32 * m, 8 * m, 0, 7);
      g.moveTo(26 * m, 32 * m);
      g.arc(18 * m, 32 * m, 8 * m, 0, 7);
    }
    g.stroke();
    g.restore();
  });

  // kırmızı ön panel
  const red = g.createLinearGradient(0, py(1.2), 0, py(0.35));
  red.addColorStop(0, "#e0161e");
  red.addColorStop(1, "#bd0e15");
  g.fillStyle = red;
  g.beginPath();
  g.moveTo(px(-FW / 2), py(1.33));
  g.lineTo(px(-0.88), py(1.07));
  g.quadraticCurveTo(px(0), py(1.13), px(0.88), py(1.07));
  g.lineTo(px(FW / 2), py(1.33));
  g.lineTo(px(FW / 2), py(fy0));
  g.lineTo(px(-FW / 2), py(fy0));
  g.closePath();
  g.fill();
  // tampon çizgisi
  g.strokeStyle = "rgba(0,0,0,0.4)";
  g.lineWidth = 0.008 * ppm;
  g.beginPath();
  g.moveTo(px(-1.27), py(0.6));
  g.lineTo(px(-0.8), py(0.57));
  g.lineTo(px(0.8), py(0.57));
  g.lineTo(px(1.27), py(0.6));
  g.stroke();
  g.fillStyle = "#101113";
  g.fillRect(0, py(0.39), c.width, 0.1 * ppm);

  g.fillStyle = "#fff";
  fitText(g, "BÜYÜKŞEHİR", px(-0.64), py(1.005), 1.28 * ppm, 0.235 * ppm, HEAD, 700);
  fitText(g, "www.sakarya.bel.tr", px(-0.44), py(0.665), 0.88 * ppm, 0.09 * ppm, SANS, 800);

  // OTOKAR logosu (krom)
  const ch = g.createLinearGradient(0, py(1.22), 0, py(1.13));
  ch.addColorStop(0, "#ffffff");
  ch.addColorStop(0.55, "#aeb4bb");
  ch.addColorStop(1, "#eef1f4");
  g.fillStyle = ch;
  g.save();
  g.translate(px(-0.26), py(1.215));
  g.transform(1, 0, -0.16, 1, 0.012 * ppm, 0);
  fitText(g, "OTOKAR", 0, 0, 0.52 * ppm, 0.085 * ppm, SANS, 800);
  g.restore();

  return toTex(c);
}

export function rearTexture() {
  const { c, g, ppm, px, py } = faceCanvas();
  g.fillStyle = "#eeefee";
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#08090b";
  g.beginPath();
  g.roundRect(px(-1.18), py(2.88), 2.36 * ppm, 1.2 * ppm, 0.12 * ppm);
  g.fill();
  g.fillStyle = "#ff9d14";
  fitText(g, "M1", px(-0.17), py(2.75), 0.34 * ppm, 0.2 * ppm, SANS, 800);
  g.fillStyle = RED;
  g.fillRect(0, py(1.68), c.width, (1.68 - fy0) * ppm);
  for (let i = 0; i < 40; i++)
    for (let j = 0; j < 2; j++) {
      g.fillStyle = (i + j) % 2 ? RED : "#f2f2f0";
      g.fillRect(i * 0.065 * ppm, py(1.68 - j * 0.065), 0.065 * ppm + 1, 0.065 * ppm + 1);
    }
  g.fillStyle = "#fff";
  fitText(g, "BÜYÜKŞEHİR", px(-0.65), py(1.45), 1.3 * ppm, 0.22 * ppm, HEAD, 700);
  fitText(g, "www.sakarya.bel.tr", px(-0.4), py(1.14), 0.8 * ppm, 0.08 * ppm, SANS, 800);
  // motor kapağı ızgarası
  g.fillStyle = "#15161a";
  g.beginPath();
  g.roundRect(px(-0.75), py(0.95), 1.5 * ppm, 0.4 * ppm, 0.05 * ppm);
  g.fill();
  g.strokeStyle = "#3a3d42";
  g.lineWidth = 0.012 * ppm;
  for (let y = 0.59; y < 0.94; y += 0.045) {
    g.beginPath();
    g.moveTo(px(-0.72), py(y));
    g.lineTo(px(0.72), py(y));
    g.stroke();
  }
  return toTex(c);
}

export function plateTexture() {
  const [c, g] = canvas(1040, 260);
  g.fillStyle = "#0b0b0c";
  g.fillRect(0, 0, 1040, 260);
  g.strokeStyle = "#e8e8e8";
  g.lineWidth = 8;
  g.strokeRect(10, 10, 1020, 240);
  g.fillStyle = "#fff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = `700 150px ${SANS}`;
  g.fillText("54  B  1070", 520, 105);
  g.font = `700 46px ${SANS}`;
  g.fillText("SAKARYA BÜYÜKŞEHİR BELEDİYESİ", 520, 212, 940);
  return toTex(c);
}

/** Editable emissive panel shared by the viewer and GLB exporter. */
export function ledTexture(text: string, existing?: THREE.CanvasTexture) {
  const panel = existing?.image as HTMLCanvasElement | undefined;
  const surface = panel ?? document.createElement("canvas");
  drawDisplay(surface, text);
  const texture = existing ?? toTex(surface);
  texture.name = "Sakarya_LED";
  texture.needsUpdate = true;
  return texture;
}

export function noiseTexture(size: number, base: number, spread: number, repeatX: number, repeatY: number, srgb = true) {
  const [c, g] = canvas(size, size);
  const img = g.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = base + (Math.random() - 0.5) * spread + (Math.random() < 0.02 ? 30 : 0);
    img.data[i] = img.data[i + 1] = v;
    img.data[i + 2] = v + 3;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = toTex(c, srgb);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  return t;
}

export function signTexture(text: string, bg: string, fg: string, w = 512, h = 128) {
  const [c, g] = canvas(w, h);
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.fillStyle = fg;
  fitText(g, text, w * 0.08, h * 0.2, w * 0.84, h * 0.6, HEAD, 700);
  return toTex(c);
}

export function warningTexture() {
  const [c, g] = canvas(128, 128);
  g.fillStyle = "#ffc400";
  g.strokeStyle = "#111";
  g.lineWidth = 8;
  g.lineJoin = "round";
  g.beginPath();
  g.moveTo(64, 10);
  g.lineTo(122, 112);
  g.lineTo(6, 112);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = "#111";
  g.fillRect(58, 45, 12, 38);
  g.fillRect(58, 91, 12, 12);
  return toTex(c);
}
