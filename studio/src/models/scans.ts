// Hazır CC0 taranmış modeller (Poly Haven). Kimlikler assetler.csv kalemleriyle eşleşir.
import type { AssetDef } from '../engine/types'

const s = (id: string, pack: string, title: string, scan: string): AssetDef => ({ kind: 'scan', id, pack, title, scan })

export const SCANS: AssetDef[] = [
  s('P03-01', 'P03 Bina ayrıntıları', 'klima dış ünitesi', 'exterior_aircon_unit'),
  s('P03-08', 'P03 Bina ayrıntıları', 'saha dağıtım kutusu', 'utility_box_01'),
  s('P03-15', 'P03 Bina ayrıntıları', 'güvenlik kamerası', 'security_camera_01'),
  s('P04-09', 'P04 Yol ve trafik', 'beton bariyer', 'concrete_road_barrier'),
  s('P04-15', 'P04 Yol ve trafik', 'rögar kapağı', 'water_manhole_cover'),
  s('P05-01', 'P05 Kent mobilyaları', 'çöp kutusu', 'metal_trash_can'),
  s('P06-12', 'P06 Bitki örtüsü', 'mevsimlik çiçek', 'flower_gazania'),
  s('P06-15', 'P06 Bitki örtüsü', 'çim kümesi', 'grass_medium_01'),
  s('P16-11', 'P16 Pazar ve ticaret', 'kafe masası ve sandalyeleri', 'outdoor_table_chair_set_01'),
  s('P16-12', 'P16 Pazar ve ticaret', 'plastik sandalye', 'plastic_monobloc_chair_01'),
]
