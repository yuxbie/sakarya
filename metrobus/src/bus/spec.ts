// Otokar KENT XL (KS90TA-21) — resmi broşür ölçüleri (metre)
export const SPEC = {
  length: 20.995,
  width: 2.54,
  height: 3.245,
  frontOverhang: 2.7,
  wb1: 5.9,
  wb2: 7.385,
  wb3: 1.6,
  rearOverhang: 3.41,
  tyreR: (22.5 * 0.0254) / 2 + 0.275 * 0.7, // 275/70 R22.5
};

export const HW = SPEC.width / 2;
export const NOSE = SPEC.length / 2; // x = NOSE - d  (d: önden mesafe)
export const X = (d: number) => NOSE - d;

export const AXLES = [
  SPEC.frontOverhang,
  SPEC.frontOverhang + SPEC.wb1,
  SPEC.frontOverhang + SPEC.wb1 + SPEC.wb2,
  SPEC.frontOverhang + SPEC.wb1 + SPEC.wb2 + SPEC.wb3,
];

export const Y = { bottom: 0.32, glass: 1.38, glassTop: 2.92, roof: 3.04 };
export const CORNER = 0.26;
export const SECTIONS: [number, number][] = [
  [CORNER, 10.75],
  [12.25, SPEC.length - CORNER],
];
export const DOORS: [number, number][] = [
  [0.46, 1.86],
  [6.2, 7.55],
  [12.65, 14.0],
  [18.75, 20.1],
];
export const DOOR_TOP = 2.74;
