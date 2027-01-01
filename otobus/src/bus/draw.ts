import * as THREE from "three";

export const FONT = "'Barlow Semi Condensed', 'Arial Narrow', Arial, sans-serif";

export function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.round(w);
  c.height = Math.round(h);
  return [c, c.getContext("2d")!] as const;
}

export function toTex(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  return t;
}

/** Metre koordinatlı çizim yüzeyi. u: soldan metre, y: yerden metre. */
export class Sheet {
  c: HTMLCanvasElement;
  g: CanvasRenderingContext2D;
  ppm: number;
  constructor(
    public width: number,
    public y0: number,
    public y1: number,
    ppm: number,
  ) {
    this.ppm = ppm;
    [this.c, this.g] = canvas(width * ppm, (y1 - y0) * ppm);
  }
  X = (u: number) => u * this.ppm;
  Y = (y: number) => (this.y1 - y) * this.ppm;

  rect(u0: number, u1: number, y0: number, y1: number, fill: string | CanvasGradient) {
    this.g.fillStyle = fill;
    this.g.fillRect(this.X(Math.min(u0, u1)), this.Y(y1), Math.abs(u1 - u0) * this.ppm, (y1 - y0) * this.ppm);
  }
  poly(pts: [number, number][], fill?: string | CanvasGradient, stroke?: string, lw = 0.012) {
    const g = this.g;
    g.beginPath();
    pts.forEach(([u, y], i) => (i ? g.lineTo(this.X(u), this.Y(y)) : g.moveTo(this.X(u), this.Y(y))));
    g.closePath();
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = lw * this.ppm;
      g.stroke();
    }
  }
  round(u0: number, u1: number, y0: number, y1: number, r: number, fill?: string, stroke?: string, lw = 0.012) {
    const g = this.g;
    g.beginPath();
    g.roundRect(this.X(u0), this.Y(y1), (u1 - u0) * this.ppm, (y1 - y0) * this.ppm, r * this.ppm);
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = lw * this.ppm;
      g.stroke();
    }
  }
  line(pts: [number, number][], color: string, lw = 0.01) {
    const g = this.g;
    g.beginPath();
    pts.forEach(([u, y], i) => (i ? g.lineTo(this.X(u), this.Y(y)) : g.moveTo(this.X(u), this.Y(y))));
    g.strokeStyle = color;
    g.lineWidth = lw * this.ppm;
    g.lineCap = "round";
    g.stroke();
  }
  circle(u: number, y: number, r: number, fill?: string, stroke?: string, lw = 0.012) {
    const g = this.g;
    g.beginPath();
    g.arc(this.X(u), this.Y(y), r * this.ppm, 0, Math.PI * 2);
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = lw * this.ppm;
      g.stroke();
    }
  }
  /** Metni merkezi (u,y) olacak, h büyük harf yüksekliğinde, en fazla w genişliğinde yazar */
  text(s: string, u: number, y: number, h: number, w: number, color: string, weight = 700, outline?: string, italic = false) {
    const g = this.g;
    g.save();
    g.font = `${italic ? "italic " : ""}${weight} 100px ${FONT}`;
    const m = g.measureText(s);
    const cap = g.measureText("H").actualBoundingBoxAscent || 70;
    const sy = (h * this.ppm) / cap;
    const sx = Math.min(sy * 1.15, (w * this.ppm) / m.width);
    g.translate(this.X(u), this.Y(y));
    g.scale(sx, sy);
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    if (outline) {
      g.strokeStyle = outline;
      g.lineWidth = 14;
      g.lineJoin = "round";
      g.strokeText(s, 0, cap / 2);
    }
    g.fillStyle = color;
    g.fillText(s, 0, cap / 2);
    g.restore();
  }
  /** Saydam cam: önce boya silinir */
  glass(pts: [number, number][], alpha = 0.72) {
    const g = this.g;
    g.save();
    this.poly(pts);
    g.clip();
    g.clearRect(0, 0, this.c.width, this.c.height);
    const ys = pts.map((p) => p[1]);
    const grad = g.createLinearGradient(0, this.Y(Math.max(...ys)), 0, this.Y(Math.min(...ys)));
    grad.addColorStop(0, `rgba(8,14,20,${Math.min(0.92, alpha + 0.12)})`);
    grad.addColorStop(0.45, `rgba(38,56,66,${alpha - 0.14})`);
    grad.addColorStop(1, `rgba(10,16,22,${alpha})`);
    g.fillStyle = grad;
    g.fillRect(0, 0, this.c.width, this.c.height);
    g.restore();
  }
  pane(u0: number, u1: number, y0: number, y1: number, alpha?: number) {
    const a = Math.min(u0, u1);
    const b = Math.max(u0, u1);
    this.glass([[a, y0], [b, y0], [b, y1], [a, y1]], alpha);
  }
  /** Sakarya Büyükşehir amblemi (stilize) */
  emblem(u: number, y: number, r: number) {
    const g = this.g;
    g.save();
    g.translate(this.X(u), this.Y(y));
    g.scale((r * this.ppm) / 100, (r * this.ppm) / 100);
    g.beginPath();
    g.arc(0, 0, 100, 0, Math.PI * 2);
    g.fillStyle = "#f6f8f5";
    g.fill();
    g.clip();
    g.fillStyle = "#1d8a45";
    g.beginPath();
    g.arc(0, 8, 32, Math.PI, 0);
    g.fill();
    g.fillRect(-44, 8, 88, 18);
    for (const x of [-56, 56]) {
      g.fillRect(x - 4, -42, 8, 70);
      g.beginPath();
      g.moveTo(x - 7, -42);
      g.lineTo(x, -66);
      g.lineTo(x + 7, -42);
      g.fill();
    }
    g.lineWidth = 11;
    ["#1565b0", "#1d8a45", "#1565b0"].forEach((col, i) => {
      g.strokeStyle = col;
      g.beginPath();
      g.moveTo(-100, 45 + i * 18);
      g.bezierCurveTo(-40, 22 + i * 18, 30, 68 + i * 18, 100, 36 + i * 18);
      g.stroke();
    });
    g.restore();
    this.circle(u, y, r * 0.98, undefined, "#1565b0", r * 0.07);
  }
  /** Mavi yuvarlak erişim piktogramı */
  pictogram(u: number, y: number, r: number, kind: "person" | "wheelchair" | "stroller") {
    this.circle(u, y, r, "#1570c8", "#ffffff", r * 0.12);
    const s = r / 10;
    const P = (x: number, yy: number): [number, number] => [u + x * s, y + yy * s];
    const L = (pts: [number, number][]) => this.line(pts.map(([a, b]) => P(a, b)), "#fff", 1.5 * s);
    if (kind === "person") {
      this.circle(...P(0, 5), 1.6 * s, "#fff");
      L([[0, 2.5], [0, -1.5], [-2, -7]]);
      L([[0, -1.5], [2, -7]]);
      L([[-3, -1], [0, 2.3], [3, -1]]);
    } else if (kind === "wheelchair") {
      this.circle(...P(-0.5, 5.4), 1.4 * s, "#fff");
      L([[-0.8, 3.2], [-0.4, -1], [3, -1.2], [4.4, -5]]);
      L([[-0.6, 1], [2.4, 1]]);
      this.circle(...P(-1, -2.8), 3.9 * s, undefined, "#fff", 1.2 * s);
    } else {
      L([[-5, 1], [3, 1], [2, -3], [-3, -3], [-5, 1]]);
      L([[3, 1], [6, 5]]);
      this.circle(...P(-2.5, -5.4), 1.3 * s, "#fff");
      this.circle(...P(1.8, -5.4), 1.3 * s, "#fff");
    }
  }
}

export function plateTexture(text: string) {
  const s = new Sheet(0.52, 0, 0.12, 1000);
  s.round(0, 0.52, 0, 0.12, 0.012, "#fbfbf8", "#15161a", 0.008);
  s.rect(0.006, 0.058, 0.006, 0.114, "#15489c");
  s.circle(0.032, 0.083, 0.016, "#d3202a", "#fff", 0.003);
  s.text("TR", 0.032, 0.03, 0.028, 0.04, "#fff");
  s.text(text, 0.29, 0.06, 0.074, 0.43, "#0d0e10", 700);
  return toTex(s.c);
}

/** Nokta matris güzergâh tabelası */
export function ledTexture(text: string, prev?: THREE.CanvasTexture) {
  const cols = 190;
  const rows = 26;
  const [, mg] = canvas(cols, rows);
  mg.font = `700 24px ${FONT}`;
  mg.textAlign = "center";
  mg.textBaseline = "middle";
  mg.fillStyle = "#fff";
  mg.fillText(text, cols / 2, rows / 2 + 1, cols - 6);
  const px = mg.getImageData(0, 0, cols, rows).data;
  const cell = 7;
  const c = (prev?.image as HTMLCanvasElement) ?? canvas(cols * cell, rows * cell)[0];
  const g = c.getContext("2d")!;
  g.fillStyle = "#0a0c0e";
  g.fillRect(0, 0, c.width, c.height);
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      g.fillStyle = px[(y * cols + x) * 4 + 3] > 110 ? "#ffa51e" : "#1d1a16";
      g.beginPath();
      g.arc(x * cell + cell / 2, y * cell + cell / 2, cell * 0.4, 0, Math.PI * 2);
      g.fill();
    }
  if (prev) {
    prev.needsUpdate = true;
    return prev;
  }
  return toTex(c);
}
