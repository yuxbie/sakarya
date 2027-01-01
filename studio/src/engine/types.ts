import type { Builder } from './builder'

export type Param =
  | { k: string; label: string; type: 'range'; def: number; min: number; max: number; step: number }
  | { k: string; label: string; type: 'color'; def: string }
  | { k: string; label: string; type: 'bool'; def: boolean }
  | { k: string; label: string; type: 'text'; def: string }

export const R = (k: string, label: string, def: number, min: number, max: number, step = 0.01): Param => ({ k, label, type: 'range', def, min, max, step })
export const C = (k: string, label: string, def: string): Param => ({ k, label, type: 'color', def })
export const Bo = (k: string, label: string, def = true): Param => ({ k, label, type: 'bool', def })
export const Tx = (k: string, label: string, def: string): Param => ({ k, label, type: 'text', def })

export type Values = Record<string, number | string | boolean>
// parametre okuyucu: sayılar, renkler ve anahtarlar ad ile alınır
export type P = { n: (k: string) => number; c: (k: string) => string; b: (k: string) => boolean; s: (k: string) => string }

export type AssetDef = {
  id: string // assetler.csv kimliği
  title: string
  pack: string
  note?: string
} & ({ kind: 'glb'; url: string } | { kind: 'proc'; params: Param[]; build: (b: Builder, p: P) => void } | { kind: 'scan'; scan: string; variants?: boolean; fit?: number })

export const proc = (id: string, pack: string, title: string, params: Param[], build: (b: Builder, p: P) => void, note?: string): AssetDef => ({ kind: 'proc', id, pack, title, params, build, note })

export const GLOBAL: Param[] = [
  R('wear', 'Eskime / boya kopması', 0.3, 0, 1),
  R('dirt', 'Kirlenme', 0.35, 0, 1),
  R('wet', 'Islaklık', 0, 0, 1),
  R('gloss', 'Matlık', 1, 0.3, 1.4),
  R('texScale', 'Doku ölçeği', 1, 0.4, 2.5),
  R('seed', 'Varyasyon', 1, 1, 99, 1),
]

export const PRESETS: [string, Values][] = [
  ['Varsayılan', {}],
  ['Yeni montaj', { wear: 0, dirt: 0.06 }],
  ['Yıllanmış', { wear: 0.85, dirt: 0.75 }],
  ['Yağmur sonrası', { wet: 0.85, dirt: 0.4 }],
]
