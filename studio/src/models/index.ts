import type { AssetDef } from '../engine/types'
import type { SceneItem } from '../engine/viewer'
import { P10 } from './p10'

export const ASSETS: AssetDef[] = [...P10]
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
]
