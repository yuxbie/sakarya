import { Sheet } from "./draw";
import type { Spec } from "./specs";

const BLACK = "#08090b";
const PPM_MAX = 4096;

/* ============================== YAN YÜZLER ============================== */
/** side = +1 sağ (kapılı), -1 sol. Dışarıdan bakıldığı gibi çizilir. */
export function sideSheet(sp: Spec, side: 1 | -1) {
  const L = sp.L;
  const top = sp.H;
  const s = new Sheet(L, sp.yBot, top, Math.min(320, PPM_MAX / L));
  const U = (d: number) => (side === 1 ? L - d : d);
  const R = (d0: number, d1: number, y0: number, y1: number, c: string) => s.rect(U(d0), U(d1), y0, y1, c);
  const P = (pts: [number, number][], c: string) => s.poly(pts.map(([d, y]) => [U(d), y]), c);
  const Pane = (d0: number, d1: number, y0: number, y1: number) => s.pane(U(d0), U(d1), y0, y1);
  const T = (t: string, d: number, y: number, h: number, w: number, c: string, wt = 700, outline?: string) =>
    s.text(t, U(d), y, h, w, c, wt, outline);

  const windows = (posts: number[], y0: number, y1: number, transom: number) => {
    for (let i = 0; i < posts.length - 1; i++) {
      const a = posts[i] + 0.035;
      const b = posts[i + 1] - 0.035;
      if (b - a < 0.15) continue;
      Pane(a, b, y0, y1);
      R(a, b, transom - 0.012, transom + 0.012, "#30353a");
      if (b - a > 0.8) {
        const m = (a + b) / 2;
        R(m - 0.01, m + 0.01, transom, y1, "#30353a");
        for (const k of [-1, 1]) R(m + k * 0.05, m + k * 0.14, transom - 0.055, transom - 0.035, "#8d949a");
      }
      s.round(Math.min(U(a), U(b)), Math.max(U(a), U(b)), y0, y1, 0.04, undefined, "#1c2024", 0.018);
    }
  };
  const checker = (d0: number, d1: number, y: number, sz: number, c1: string, c2: string) => {
    for (let i = 0; d0 + i * sz < d1; i++)
      for (let j = 0; j < 2; j++) R(d0 + i * sz, Math.min(d1, d0 + (i + 1) * sz), y + j * sz, y + (j + 1) * sz, (i + j) % 2 ? c1 : c2);
  };
  /* bakım kapakları */
  const hatch = (d0: number, d1: number, y0: number, y1: number) => {
    s.round(Math.min(U(d0), U(d1)), Math.max(U(d0), U(d1)), y0, y1, 0.02, undefined, "rgba(0,0,0,0.35)", 0.007);
    s.circle(U(d0 + 0.07), y1 - 0.06, 0.014, "#3c4043");
  };

  if (sp.id === "conecto") {
    const GREEN = "#57e012";
    R(0, L, sp.yBot, 1.2, "#dfe3e5");
    R(0, L, sp.yBot, 0.52, "#b9bec2");
    // yeşil ön ve arka maske
    P([[0, sp.yBot], [1.9, sp.yBot], [2.25, 1.2], [1.95, top], [0, top]], GREEN);
    P([[L, sp.yBot], [L - 0.55, sp.yBot], [L - 0.95, top], [L, top]], GREEN);
    R(0, L, sp.yBot, 0.4, "#55595d");
    // siyah cam bandı
    R(0.3, L - 0.65, 1.2, 2.72, BLACK);
    R(0, L, 2.72, top, GREEN);
    R(1.9, L - 0.9, 2.72, 2.755, "#c9ced1");
    windows([0.3, 1.75, 3.25, 4.7, 6.15, 7.5, 8.75, 9.85], 1.3, 2.62, 2.3);
    windows([11.25, 11.72, 13.15, 14.35, 15.55, 17.0, 17.4], 1.3, 2.62, 2.3);
    // alt gövde yazıları
    for (const [d, w] of side === 1 ? [[7.15, 1.5]] : [[7.15, 1.5], [12.6, 1.5]]) {
      T("SAKARYA BÜYÜKŞEHİR", d, 1.06, 0.105, w, "#15171a", 800);
      T("BELEDİYESİ", d, 0.92, 0.09, w, "#15171a", 700);
    }
    s.emblem(U(3.9), 0.88, 0.2);
    s.emblem(U(11.5), 0.88, 0.16);
    P([[8.4, 0.52], [9.85, 0.52], [9.85, 0.8], [9.2, 0.7]], "#57e012");
    P([[11.25, 0.52], [14.0, 0.52], [12.2, 0.68], [11.25, 0.8]], "#57e012");
    T("www.sakarya.bel.tr", 10.55 + 2.9, 0.62, 0.065, 0.9, "#15489c");
    for (const [a, b] of [[3.4, 4.55], [6.25, 7.7], [13.2, 13.85], [17.05, 17.4]] as const) hatch(a, b, 0.43, 0.85);
    for (const d of [4.68, 11.65, 15.52]) R(d - 0.006, d + 0.006, 0.4, 1.2, "#8f969b");
  } else if (sp.id === "procity") {
    const GREEN = "#55bd2c";
    R(0, L, sp.yBot, 1.36, GREEN);
    R(0, L, sp.yBot, 0.56, "#9ea4a8");
    R(0, L, 0.56, 0.585, "#2a2d2f");
    R(0, L, 1.36, 2.84, BLACK);
    R(0, L, 2.84, top, "#eef0ee");
    windows([0.34, 1.95, 3.35, 4.92, 6.44, 7.9, 9.65, 11.13], sp.glass[0] + 0.07, sp.glass[1], 2.12);
    checker(0, L, 1.16, 0.085, "#0d0f10", GREEN);
    // arka köşedeki yeşil kama
    P([[L, 1.3], [11.1, 1.3], [11.62, 2.84], [L, 2.84]], GREEN);
    P([[11.2, 1.3], [11.34, 1.3], [11.86, 2.84], [11.72, 2.84]], "#a4e63a");
    P([[0, 1.3], [0.46, 1.3], [0.22, 2.5], [0, 2.7]], GREEN);
    // slogan (yolcu kapısı ile arka kapı arasında)
    const dc = 7.75;
    T("hizmetinizdeyiz...", dc, 2.69, 0.15, 2.0, "#ffffff", 800);
    R(dc - 0.95, dc + 0.95, 2.565, 2.59, "#e1251b");
    T("Ulaşım Dersimiz Büyükşehir...", dc + (side === 1 ? 0.12 : -0.12), 2.515, 0.058, 1.4, "#ffffff", 600);
    s.emblem(U(4.35), 0.86, 0.2);
    s.emblem(U(7.45), 0.86, 0.2);
    T("www.sakarya.bel.tr", 7.4, 0.62, 0.05, 0.8, "#0d2a10");
    s.circle(U(11.55), 1.02, 0.17, "#f4f5f4", BLACK, 0.045);
    T("14", 11.55, 1.02, 0.14, 0.22, BLACK, 800);
    for (const [a, b] of [[3.5, 4.1], [6.5, 7.0], [9.35, 9.68], [11.15, 11.85]] as const) hatch(a, b, 0.62, a > 11 ? 0.84 : 1.08);
  } else {
    const GREEN = "#55c22e";
    R(0, L, sp.yBot, 1.5, GREEN);
    R(0, L, sp.yBot, 0.66, "#b4b9bd");
    R(0, L, 0.66, 0.71, "#222528");
    R(0, L, 1.5, 2.76, BLACK);
    R(0, L, 2.76, top, GREEN);
    windows([0.3, 1.5, 2.6, 3.7, 5.1, 6.35, 7.6, 8.85], sp.glass[0] + 0.05, sp.glass[1], 2.34);
    checker(1.5, L, 1.38, 0.082, "#0c0e0f", GREEN);
    // sürücü camı altı: model adı paneli
    R(0.25, 1.5, 1.34, 1.56, BLACK);
    T("DORUK 220LE", 0.9, 1.45, 0.095, 1.0, "#f3f4f4", 800);
    if (side === -1) {
      s.circle(U(0.36), 1.1, 0.15, "#f4f5f4", BLACK, 0.035);
      T("38", 0.36, 1.1, 0.13, 0.2, BLACK, 800);
      s.pictogram(U(0.86), 1.21, 0.055, "person");
      s.pictogram(U(1.01), 1.21, 0.055, "wheelchair");
      s.pictogram(U(1.16), 1.21, 0.055, "stroller");
      T("www.sakarya.bel.tr", 1.05, 1.04, 0.075, 0.9, "#0d120d", 800);
    }
    const dc = side === 1 ? 5.95 : 4.25;
    T("BÜYÜKŞEHİR", dc, 1.08, 0.25, side === 1 ? 1.5 : 2.0, "#101214", 800, "#ffffff");
    s.emblem(U(side === 1 ? 7.15 : 5.6), 1.08, 0.2);
    for (const [a, b] of [[2.75, 3.6], [7.1, 8.0], [8.3, 9.0]] as const) hatch(a, b, 0.4, 0.64);
  }

  // teker boşluğu çevresi
  for (const a of sp.axles) {
    s.circle(U(a), sp.tyreR, sp.archR + 0.035, undefined, "#141618", 0.075);
  }
  // yan reflektörler
  for (let d = 0.2; d < L; d += 2.3) R(d, d + 0.11, 0.5, 0.545, "#ff9d12");
  return s;
}

/* =============================== ÖN YÜZ ================================ */
/** u = 0 → sağ (kapı) tarafı köşesi, u = W → sürücü tarafı */
export function frontSheet(sp: Spec) {
  const W = sp.W;
  const s = new Sheet(W, sp.yBot, sp.H, 620);

  if (sp.id === "conecto") {
    // Koordinatlar doğrudan Sakarya fotoğrafındaki piksellerdir
    const u = (px: number) => ((px - 735) / 693) * W;
    const y = (py: number) => 0.3 + ((1118 - py) / 704) * 2.66;
    const P = (pts: [number, number][]): [number, number][] => pts.map(([a, b]) => [u(a), y(b)]);
    const GREEN = "#57e012";
    s.rect(0, W, sp.yBot, sp.H, GREEN);
    // tabela paneli
    s.poly(P([[782, 443], [1388, 443], [1390, 545], [780, 545]]), BLACK);
    s.round(u(806), u(1364), y(539), y(452), 0.02, "#15191d", "#3a4046", 0.012);
    // ön cam ve alt siyah çerçeve
    s.poly(P([[780, 549], [1390, 549], [1396, 862], [1394, 888], [1362, 935], [808, 935], [786, 892], [781, 862]]), BLACK);
    s.glass(P([[793, 562], [1384, 562], [1390, 884], [1150, 896], [1010, 896], [790, 884]]), 0.34);
    s.line(P([[781, 556], [1390, 556]]), "#000", 0.02);
    // Mercedes küçük amblem yuvası
    s.circle(u(1091), y(918), 0.04, "#c9ced3");
    // yeşil burun kıvrımları
    s.line(P([[752, 450], [748, 880], [757, 995]]), "rgba(0,60,0,0.25)", 0.012);
    s.line(P([[1412, 450], [1414, 880], [1404, 995]]), "rgba(0,60,0,0.25)", 0.012);
    // servis kapağı ve kapı numarası
    s.round(u(750), u(811), y(978), y(938), 0.015, undefined, "rgba(0,60,0,0.6)", 0.008);
    s.circle(u(744), y(990), 0.08, "#15181a");
    s.text("1", u(747), y(990), 0.085, 0.07, "#fff");
    s.pictogram(u(881), y(962), 0.064, "person");
    s.pictogram(u(922), y(962), 0.064, "wheelchair");
    s.text("SAKARYA BÜYÜKŞEHİR", u(1090), y(954), 0.072, u(1232) - u(949), "#101214", 800);
    s.text("BELEDİYESİ", u(1090), y(979), 0.07, u(1161) - u(1019), "#101214", 800);
    s.text("CONECTO", u(1235), y(1016), 0.035, u(1285) - u(1186), "#d9dee2", 800, "#23272b", true);
    // far yuvaları
    for (const m of [false, true]) {
      const X = (px: number) => (m ? 2182 - px : px);
      const q = P([[X(757), 1003], [X(775), 996], [X(862), 996], [X(892), 1045], [X(766), 1044]]);
      s.poly(q, "#c6cbd0", "#545b60", 0.012);
      s.poly(P([[X(764), 1009], [X(856), 1004], [X(874), 1037], [X(772), 1038]]), "#4d545a");
    }
    // gümüş tampon
    s.poly(P([[735, 1038], [886, 1042], [895, 1048], [1286, 1048], [1296, 1042], [1428, 1036], [1428, 1118], [735, 1118]]), "#bfc4c9");
    s.line(P([[736, 1040], [890, 1048], [1292, 1048], [1428, 1038]]), "#6d7479", 0.01);
    s.poly(P([[1000, 1112], [1016, 1066], [1166, 1066], [1182, 1112]]), "#d9dde0", "#70767b");
    for (const px of [828, 1353]) s.circle(u(px), y(1078), 0.062, "#8d949a", "#e8ebed", 0.012);
    s.rect(0, W, sp.yBot, y(1106), "#33373a");
  } else if (sp.id === "procity") {
    const C = W / 2;
    const GREEN = "#55bd2c";
    const sym = (pts: [number, number][]): [number, number][] => pts.map(([z, y]) => [C + z, y]);
    const mir = (pts: [number, number][], fill: string, stroke?: string) => {
      for (const k of [-1, 1]) s.poly(pts.map(([z, y]) => [C + k * z, y]), fill, stroke);
    };
    s.rect(0, W, sp.yBot, sp.H, GREEN);
    // üst siyah maske + tabela
    s.poly(sym([[-1.2, 2.93], [1.2, 2.93], [1.23, 1.38], [-1.23, 1.38]]), BLACK);
    s.round(C - 0.93, C + 0.93, 2.47, 2.82, 0.03, "#14171a", "#33383d");
    s.glass(sym([[-1.17, 2.39], [1.17, 2.39], [1.18, 1.47], [0.55, 1.41], [-0.55, 1.41], [-1.18, 1.47]]), 0.34);
    // V formlu siyah alt maske
    s.poly(sym([[-1.23, 1.4], [1.23, 1.4], [0.95, 1.2], [-0.95, 1.2]]), BLACK);
    // gümüş BMC şeridi
    s.poly(sym([[-1.05, 1.24], [1.05, 1.24], [0.83, 0.99], [-0.83, 0.99]]), "#aeb4b9", "#5f666b");
    s.text("BMC", C, 1.105, 0.095, 0.4, "#f8fafb", 800, "#4b5257");
    // petek ızgara
    const grille: [number, number][] = [[-0.86, 0.98], [0.86, 0.98], [0.72, 0.62], [-0.72, 0.62]];
    s.poly(sym(grille), "#0b0d0f", "#000");
    for (let r = 0; r < 7; r++)
      for (let i = -11; i <= 11; i++) {
        const z = i * 0.062 + (r % 2) * 0.031;
        if (Math.abs(z) < 0.7) s.circle(C + z, 0.66 + r * 0.044, 0.016, undefined, "#33393f", 0.007);
      }
    // köşe far kümeleri (C formu)
    mir([[1.27, 1.22], [1.01, 1.19], [0.85, 0.99], [0.94, 0.9], [0.84, 0.79], [0.96, 0.58], [1.27, 0.54]], BLACK);
    for (const k of [-1, 1]) for (let j = 0; j < 5; j++) s.circle(C + k * 0.94, 0.72 + j * 0.055, 0.016, "#dfe9f2");
    // alt tampon
    mir([[0.74, 0.6], [0.93, 0.52], [1.27, 0.5], [1.27, 0.31], [0.62, 0.31]], "#4aa826");
    s.rect(C - 0.72, C + 0.72, sp.yBot, 0.4, "#15181a");
    s.pictogram(C + 0.42, 1.31, 0.065, "stroller");
    s.pictogram(C + 0.58, 1.31, 0.065, "person");
    s.pictogram(C + 0.74, 1.31, 0.065, "wheelchair");
    s.text("PROCITY", C - 0.55, 1.31, 0.05, 0.4, "#c9ced2", 700, undefined, true);
  } else {
    const C = W / 2;
    const sym = (pts: [number, number][]): [number, number][] => pts.map(([z, y]) => [C + z, y]);
    s.rect(0, W, sp.yBot, sp.H, "#55c22e");
    s.poly(sym([[-1.1, 2.94], [1.1, 2.94], [1.13, 0.99], [-1.13, 0.99]]), BLACK);
    s.round(C - 0.75, C + 0.75, 2.62, 2.89, 0.02, "#15181b", "#343a3f");
    s.glass(sym([[-1.08, 2.54], [1.08, 2.54], [1.1, 1.42], [-1.1, 1.42]]), 0.34);
    s.text("OTOKAR", C, 1.31, 0.075, 0.5, "#dfe3e6", 800);
    s.text("BÜYÜKŞEHİR", C, 1.13, 0.17, 1.25, "#15171a", 800, "#ffffff");
    // yeşil kuşak
    s.poly(sym([[-1.18, 1.0], [1.18, 1.0], [1.18, 0.68], [-1.18, 0.68]]), "#5fd032");
    s.round(C - 0.33, C + 0.33, 0.76, 0.9, 0.02, "#f4f6f4");
    s.text("www.sakarya.bel.tr", C, 0.83, 0.065, 0.6, "#10140f", 800);
    // gümüş tampon
    s.rect(0, W, sp.yBot, 0.68, "#bcc1c5");
    s.line([[0, 0.68], [W, 0.68]], "#51575c", 0.012);
    for (const k of [-1, 1]) {
      s.poly([[C + k * 1.12, 0.65], [C + k * 0.6, 0.63], [C + k * 0.66, 0.46], [C + k * 1.08, 0.47]], "#5b6268", "#31363a");
    }
    s.rect(C - 0.5, C + 0.5, sp.yBot, 0.38, "#25292c");
  }
  return s;
}

/* ============================== ARKA YÜZ =============================== */
/** u = 0 → sol (sürücü) tarafı, u = W → sağ taraf */
export function rearSheet(sp: Spec) {
  const W = sp.W;
  const C = W / 2;
  const s = new Sheet(W, sp.yBot, sp.H, 520);
  const green = sp.id === "conecto" ? "#57e012" : sp.id === "procity" ? "#55bd2c" : "#55c22e";
  s.rect(0, W, sp.yBot, sp.H, green);

  if (sp.id === "procity") {
    s.rect(0, W, 2.84, sp.H, "#eef0ee");
    s.poly([[0.2, 2.84], [W - 0.2, 2.84], [W - 0.26, 1.42], [0.26, 1.42]], BLACK);
    s.pane(1.12, W - 0.32, 1.72, 2.64, 0.86);
    s.text("BMC", 0.62, 1.57, 0.08, 0.3, "#d8dde0", 800);
    s.text("hizmetinizdeyiz...", C, 1.13, 0.14, 1.65, "#fff", 800);
    s.rect(C - 0.8, C + 0.8, 0.995, 1.022, "#e1251b");
    s.text("Ulaşım Dersimiz Büyükşehir...", C + 0.18, 0.94, 0.052, 1.1, "#fff", 600);
    s.text("www.sakarya.bel.tr", C, 0.72, 0.06, 0.9, "#0f2a10");
    for (const u of [0.06, W - 0.28]) for (let i = 0; i < 16; i++) s.rect(u + (i % 4) * 0.055, u + (i % 4) * 0.055 + 0.055, 1.18 + Math.floor(i / 4) * 0.05 - (i % 2) * 0, 1.23 + Math.floor(i / 4) * 0.05, (i + Math.floor(i / 4)) % 2 ? "#0d0f10" : green);
  } else {
    s.round(0.17, W - 0.17, 1.62, 2.72, 0.09, BLACK);
    s.pane(0.28, W - 0.28, 1.72, 2.62, 0.84);
    s.emblem(C - (sp.id === "conecto" ? 0.74 : 0.7), 1.26, 0.18);
    s.text("SAKARYA BÜYÜKŞEHİR", C + 0.22, 1.33, 0.095, 1.35, "#101214", 800);
    s.text("BELEDİYESİ", C + 0.22, 1.17, 0.085, 0.8, "#101214", 800);
  }
  // motor kapağı ve tampon
  s.round(0.3, W - 0.3, 0.62, 0.9 + (sp.id === "procity" ? -0.05 : 0.14), 0.04, undefined, "rgba(0,0,0,0.4)", 0.01);
  s.rect(0, W, sp.yBot, 0.57, sp.id === "doruk" ? "#b4b9bd" : "#9ea4a8");
  s.line([[0, 0.57], [W, 0.57]], "#454b50", 0.012);
  s.rect(C - 0.42, C + 0.42, 0.37, 0.52, "#6f767b");
  return s;
}
