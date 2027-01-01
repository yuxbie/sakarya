# Sakarya yeşil otobüsleri

Oyunda kullanılmak üzere gerçek ölçekli üç araç.

| Model | Boyut (U × G × Y, m) | Üçgen | GLB |
|---|---|---|---|
| Mercedes-Benz Conecto G (körüklü) | 17,94 × 2,55 × 3,08 | ~175 bin | [indir](models/Sakarya-ConectoG.glb) |
| BMC Procity TR 12 m | 11,97 × 2,55 × 3,11 | ~135 bin | [indir](models/Sakarya-Procity.glb) |
| Otokar Doruk 220LE | 9,37 × 2,35 × 3,15 | ~119 bin | [indir](models/Sakarya-Doruk220LE.glb) |

![Conecto](onizleme/conecto.jpg)
![Procity](onizleme/procity.jpg)
![Doruk](onizleme/doruk.jpg)

## Oyuna aktarım

- Birim metre, Y yukarı, **+X aracın önü**, +Z kapılı (sağ) taraf. Orijin yerde, aracın ortasında.
- `teker_<aks>_<sag|sol>` düğümleri merkezinden döner (yerel Z ekseni).
- `kapi_<no>_kanat_<no>` düğümlerinin orijini menteşededir (Y ekseni, yaklaşık ±88°; içeri açılır).
- Statik parçalar malzemeye göre birleştirilmiştir. LOD ve çarpışma modeli henüz yoktur.
- Conecto'nun körüğü sabittir; virajda bükülmez.

## Doğruluk

Fotoğraf ve üretici ölçülerine dayanan elle modellemedir; 3B tarama değildir.

| Araç | Referanstan gelen | Tahmin edilen |
|---|---|---|
| Conecto G | Ön yüz (Sakarya fotoğrafı), ölçü ve dingiller (üretici föyü) | Arka, sol yan, yan giydirme ayrıntıları, kapı yerleri |
| Procity | Ön yüz ve kapı yerleri (BMC föyü), sağ yan ve arka giydirme (Sakarya fotoğrafları) | Sol yan, güzergâh, plaka |
| Doruk 220LE | Ön ve sol yan giydirme (Sakarya fotoğrafı), ölçüler (Otokar Vectio föyü, yaklaşık) | Sağ yan, arka, kapı yerleri |

Amblem stilize çizimdir. Marka ve logoların hakları sahiplerine aittir.

## Çalıştırma

```sh
npm ci --ignore-scripts
npm run dev     # görüntüleyici
npm run build   # dist/index.html
```

Kaynak: `src/bus/` (`specs.ts` ölçüler, `livery.ts` boyama, `build.ts` geometri).
