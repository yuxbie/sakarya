/** Tüm ölçüler metre. d = aracın önünden geriye mesafe, y = yerden yükseklik.
 *  +x ön, +z sağ (kapılı) taraf. */
export type BusId = "conecto" | "procity" | "doruk";

export interface Spec {
  id: BusId;
  name: string;
  nodeName: string;
  plate: string;
  route: string;
  L: number;
  W: number;
  /** gövde kabuğunun tavanı */
  H: number;
  /** tavan donanımı dahil */
  height: number;
  yBot: number;
  axles: number[];
  tyreR: number;
  tyreW: number;
  rimR: number;
  archR: number;
  /** [d0, d1, kanat sayısı] */
  doors: [number, number, 1 | 2][];
  doorTop: number;
  /** pencere alt / üst */
  glass: [number, number];
  bellows?: [number, number];
  corner: number;
  roofR: number;
  /** ön cam eğimi: rakeFrom üstünde m/m */
  rake: number;
  rakeFrom: number;
  roofColor: string;
  capColor: string;
  sources: string;
}

export const SPECS: Record<BusId, Spec> = {
  conecto: {
    id: "conecto",
    name: "Mercedes-Benz Conecto G (körüklü)",
    nodeName: "Sakarya_ConectoG_54D0173",
    plate: "54 D 0173",
    route: "ADAPAZARI - SERDİVAN",
    L: 17.94, W: 2.55, H: 2.96, height: 3.076, yBot: 0.3,
    axles: [2.705, 8.55, 14.54],
    tyreR: 0.478, tyreW: 0.275, rimR: 0.292, archR: 0.575,
    doors: [[0.38, 1.68, 2], [4.75, 6.1, 2], [11.75, 13.1, 2], [15.6, 16.95, 2]],
    doorTop: 2.52,
    glass: [1.2, 2.66],
    bellows: [9.85, 11.25],
    corner: 0.26, roofR: 0.16, rake: 0.075, rakeFrom: 1.15,
    roofColor: "#55dc12", capColor: "#c7cbce",
    sources: "Ön yüz: Sakarya fotoğrafı · Ölçü: Mercedes-Benz teknik föyü",
  },
  procity: {
    id: "procity",
    name: "BMC Procity TR 12 m",
    nodeName: "Sakarya_BMC_Procity12",
    plate: "54 B 0014",
    route: "14  KAMPÜS - ÇARŞI",
    L: 11.97, W: 2.55, H: 2.95, height: 3.11, yBot: 0.31,
    axles: [2.84, 8.69],
    tyreR: 0.478, tyreW: 0.275, rimR: 0.292, archR: 0.575,
    doors: [[0.5, 1.89, 2], [4.98, 6.38, 2], [9.71, 11.07, 2]],
    doorTop: 2.46,
    glass: [1.36, 2.46],
    corner: 0.22, roofR: 0.15, rake: 0.11, rakeFrom: 1.35,
    roofColor: "#eef0ee", capColor: "#eef0ee",
    sources: "Ön yüz ve kapı yerleri: BMC 12 m föyü · Giydirme: Sakarya fotoğrafları",
  },
  doruk: {
    id: "doruk",
    name: "Otokar Doruk 220LE",
    nodeName: "Sakarya_Otokar_Doruk220LE",
    plate: "54 B 0038",
    route: "38  ÇARŞI - ERENLER",
    L: 9.365, W: 2.35, H: 3.0, height: 3.146, yBot: 0.32,
    axles: [2.116, 6.387],
    tyreR: 0.433, tyreW: 0.265, rimR: 0.255, archR: 0.53,
    doors: [[0.28, 1.3, 1], [3.75, 5.05, 2]],
    doorTop: 2.55,
    glass: [1.52, 2.68],
    corner: 0.24, roofR: 0.18, rake: 0.09, rakeFrom: 1.4,
    roofColor: "#55c22e", capColor: "#e4e7e4",
    sources: "Ön/sol yüz: Sakarya fotoğrafı · Ölçü: Otokar Vectio LE föyü",
  },
};
