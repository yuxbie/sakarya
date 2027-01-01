import type { AssetDef } from '../engine/types'
import type { SceneItem } from '../engine/viewer'
import { P01 } from './p01'
import { P10 } from './p10'
import { P11 } from './p11'
import { P12 } from './p12'
import { SCANS } from './scans'
import { TREES } from './trees'

const METROBUS: AssetDef = {
  id: 'P08-01', pack: 'P08 Ulaşım', title: 'Otokar KENT XL metrobüs',
  kind: 'glb', url: location.protocol === 'file:'
    ? 'https://raw.githubusercontent.com/yuxbie/sakarya/main/metrobus/Sakarya-Metrobus-LED.glb'
    : './assets/Sakarya-Metrobus-LED.glb',
}

export const ASSETS: AssetDef[] = [...P01, ...P10, ...P11, ...P12, ...SCANS, ...TREES, METROBUS].sort((a, b) => a.id.localeCompare(b.id))
export const byId = (id: string) => ASSETS.find((a) => a.id === id)!

const item = (id: string, x: number, z: number, rot = 0, values?: SceneItem['values']): SceneItem => ({ def: byId(id), at: [x, 0, z], rot, values })

export const SCENES: { id: string; title: string; items: () => SceneItem[] }[] = [
  {
    id: 'oyun', title: 'Örnek oyun parkı', items: () => [
      item('P10-15', 0, 0, 0, { cols: 20, rows: 18, tile: 0.8 }), item('P10-07', -2.4, -2.4), item('P10-02', 3.8, -3.2),
      item('P10-08', 4, 1.2, 0.3), item('P10-10', -4.6, 3.2), item('P10-09', 0.6, 3.4, -0.4), item('P10-09', 2.1, 3.8, 0.5, { body: '#2f8f4e', seed: 5 }),
      item('P10-16', 0, 7.4, 0, { panels: 7 }), item('P10-17', 6.4, 6.6, -0.5),
    ],
  },
  {
    id: 'mesire', title: 'Örnek mesire alanı', items: () => [
      item('P12-01', -4.5, -3), item('P12-07', 3.5, -2.5), item('P12-04', 3.5, -2.5, Math.PI / 2, { length: 4.2 }),
      item('P12-03', -1.5, 2.5, 0.4), item('P12-03', 1.6, 3.6, -0.3), item('P12-17', -5, 2.4), item('P12-09', 0, 6, 0, { panels: 8, style: 0 }),
      item('P12-08', 7, -0.5, 1), item('P12-18', -3.6, 4.4),
    ],
  },
  {
    id: 'spor', title: 'Örnek spor alanı', items: () => [
      item('P11-01', -4, 0, 0, { kind: 0 }), item('P11-01', -2.2, 0, 0, { kind: 1 }), item('P11-01', -0.4, 0, 0, { kind: 2 }),
      item('P11-01', 1.4, 0, 0, { kind: 3 }), item('P11-01', 3.2, 0, 0, { kind: 4 }), item('P11-02', -2, -3), item('P11-03', 2.5, -3), item('P11-13', 0, 3),
    ],
  },
]
