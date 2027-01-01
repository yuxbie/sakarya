# Sakarya 3D Atölye (studio)

Eski atölye (`viewer.js`, `pack/`) ve `metrobus/` karşılaştırma için olduğu gibi durur. Yeni üretim bu klasördedir.

```sh
cd studio
npm ci
npm run build      # dist/index.html (tek dosya) + dist/assets
npm run dev        # geliştirme sunucusu
```

`dist/index.html` yanındaki `assets/` klasörünü bulamazsa doku ve modelleri bu deponun `main` dalından yükler.

## İçerik

| Paket | Kalem | Kaynak |
|---|---|---|
| P01 yenileme | 11 / 11 | parametrik (`src/models/p01.ts`, ağaç `trees.ts`) |
| P08-01 metrobüs | 1 | `../metrobus/Sakarya-Metrobus-LED.glb` (orijinal, tek LOD) |
| P10 çocuk parkı | 17 / 17 | `p10.ts` |
| P11 açık hava sporu | 13 / 13 | `p11.ts` |
| P12 mesire | 18 / 18 | `p12.ts` (P12-03 ve P12-08 CC0 tarama) |
| P06 ağaçlar | 7 tür + 2 tarama | `trees.ts`, `scans.ts` |
| Diğer | 8 CC0 tarama (P03, P04, P05, P16) | `scans.ts` |

## Atölye

- Paket filtresi ve arama, her modele ayrı ölçü / renk / parça ayarı, ortak eskime, kirlenme, ıslaklık, matlık, doku ölçeği ve varyasyon.
- Hazır durumlar, sıfırlama, JSON kaydet / yükle (tarayıcıda da saklanır).
- Gündüz, akşam, yağmur, stüdyo; GTAO; LOD0/1/2 ve otomatik; tel kafes, çarpışma ve 1,75 m insan ölçeği.
- GLB: seçili LOD ya da LOD0+1+2 ve `UCX_` adlı çarpışma kutuları tek dosyada.
- Toplu sahneler oyun amaçlı örnektir, gerçek bir parkın ölçümü değildir.

## Teknik

- Birim metre, Y yukarı. Metrobüste +X ön, +Z kapılı taraf.
- Pivotlar: salıncak askıda, tahterevalli yatakta, döner platform milde, tekerler aksta, kapılar menteşede.
- Malzemeler: metre ölçekli UV; Poly Haven fotoğraf dokuları ile prosedürel boya, galvaniz, plastik, kauçuk, halat haritaları (renk, normal, AO/pürüzlülük/metalik).
- Köşe rengine pişirilen ortam kapanımı ve nedene bağlı kir (zemin sıçraması, yatay toz, alt yüz isi).
- Civata, zincir baklası ve yaprak demetleri instancing kullanır (`EXT_mesh_gpu_instancing`). Yapraklarda `_WIND` maskesi vardır; motor tarafında rüzgâr gölgelendiricisi ayrıca kurulmalıdır.

## Araçlar (`tools/`)

- `fetch-assets.mjs` CC0 doku, HDRI ve modelleri indirip meshopt sıkıştırmalı LOD0/1/2 GLB üretir.
- `qa.mjs` + `sheet.mjs` sabit kamera görüntüleri, `compare.sh` eski / yeni karşılaştırması.
- `metrics.mjs` üçgen, çizim, süre; GLB doğrulama ve yeniden içe aktarma. Sonuç: `qa/olcum.csv`.

## Ölçüm (`qa/olcum.csv`)

P08-01 geri yüklenmeden önceki ölçümler aşağıdadır.

77 assetin varsayılan halleri toplamı: LOD0 3,82 milyon, LOD1 1,05 milyon, LOD2 0,32 milyon üçgen. En ağır model apartman (LOD0 426.602). GLB aktarımı 9 örnek modelde denendi (P01-01, 02, 03, 04, 11, P03-01, P08-01, P10-07, P12-01): glTF doğrulayıcıda hata yok, yeniden içe aktarma başarılı. Kalan modellerin GLB'si ayrıca doğrulanmadı. Örnek LOD0+1+2 dosyaları 2–34 MB.

Karşılaştırma görselleri `qa/` altındadır. Bazı paket görselleri sonraki küçük düzeltmelerden (ahşap tonu, file kalınlığı) önce çekildi.

## Açık işler ve sınırlar

- Apartman, metrobüs ve çok kuleli oyun grubu LOD0'da 300–430 bin üçgen ve çok sayıda çizim çağrısı üretir; oyun motoru için ayrıca sadeleştirme ve birleştirme gerekir.
- Ağaç yaprak demetleri uzaktan dolgun, çok yakından kart yapısı belli olur.

- Gerçek cihazda FPS ölçülmedi. Ölçümler ve görüntüler yazılım tabanlı (SwiftShader) başsız Chromium'dandır.
- Hiçbir oyun motorunda (Unreal, Unity) içe aktarma testi yapılmadı.
- Yüksek poligondan normal pişirme, ortak doku atlası ve ışık haritası için ikinci UV yok. Malzemeler paylaşılır, atlas yapılmadı.
- Ölçüler tipik oyun ölçüleridir; güvenlik standardı uygunluğu iddia edilmez. Sahada doğrulanmış Sakarya nesnesi yoktur.
- CC0 taramalar yerel tip değildir (ör. rögar kapağında İngilizce yazı, saha kutusunda yabancı uyarı etiketi).
- Görsel kalite hedefi (AAA) parça parça değişir: taramalar en yakındır; yapı, araç ve donatılar prosedüreldir ve çok yakın çekimde taramadan geridedir.
- Henüz üretilmeyen paketler: P02, P07, P09, P13–P15, P17–P22 ile P03, P04, P05, P06, P08, P16 paketlerinin kalanı. Durum: `docs/plan/assetler.csv`.

## Kaynak ve lisans

Doku, HDRI ve taranmış modeller: [Poly Haven](https://polyhaven.com/license), CC0. Kimlik ve kaynak bağlantısı her model için `public/assets/scan/<ad>.json` içindedir. Marka ve logoların hakları sahiplerine aittir.
