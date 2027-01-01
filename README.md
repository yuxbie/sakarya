# Sakarya 3D

[Üretim planı](docs/PLAN.md) · [Asset kataloğu](docs/plan/ASSETLER.md) · [Üretim promptu](docs/plan/PROMPT.md)

Adapazarı merkezinden başlayarak Sakarya’yı oyunlarda kullanılabilecek gerçek ölçekli bir 3B ortama dönüştürme projesi. Kent verileri ve deneme modelleri ayrı tutulur. Doğrulanamayan ölçüler boş bırakılır.

![Sakarya metrobüsü](metrobus/on.png)

## Yeni 3D atölye (studio)

77 asset: yeniden üretilen P01 ve metrobüs, çocuk parkı, mesire, açık hava sporu, ağaçlar ve CC0 taranmış modeller. Ayrıntılar: [studio/README.md](studio/README.md).

```sh
cd studio && npm ci && npm run build
```

![Metrobüs yeniden üretimi](studio/qa/P08-01.jpg)

## Yerel kurulum (önceki sürüm)

Node.js 24 ve npm ile depo kökünde çalıştırın.

```sh
npm ci --ignore-scripts
npm run build
```

Tarayıcıda `build/Sakarya.html` dosyasını açın. Galeri için `build/Galeri.html`, 11 modelin üç ayrıntı seviyesindeki GLB çıktıları için `build/models/` klasörünü kullanın.

## Metrobüs

[Otokar Kent XL modeli](metrobus/Sakarya-Metrobus-LED.glb) ve [LED dokusu](metrobus/Tabela-Emissive.png) hazırdır. Etkileşimli görüntüleyiciyi ayrı derleyin.

```sh
cd metrobus
npm ci --ignore-scripts
npm run build
```

`metrobus/dist/index.html` dosyasını açın. Geliştirme sunucusu için aynı klasörde `npm run dev` çalıştırın.

## Proje düzeni

| Konum | İçerik |
|---|---|
| [docs/PLAN.md](docs/PLAN.md) | Veri doğrulama, Orhan Camii ve pilot alan planı |
| [data](data/) | OSM kesiti ve yapı kaynak kayıtları |
| [pack](pack/README.md) | Parametrik modeller, dokular ve hazır tasarımlar |
| [scripts](scripts/) | Derleme, galeri, çizim ve tarayıcı testleri |
| [metrobus/src](metrobus/src/) | React ve Three.js araç görüntüleyicisi |
| viewer.js ve viewer.html | Harita ve model atölyesi |

## Veri ve kullanım hakları

[© OpenStreetMap katkıcıları](https://www.openstreetmap.org/copyright) tarafından sağlanan harita verisi ODbL 1.0 kapsamındadır. Kesitten düzenleyici bilgileri çıkarılmıştır. [Malzeme kaynakları](pack/README.md) Poly Haven CC0 dokularını içerir. Araç üzerindeki logo ve markaların hakları sahiplerine aittir. Proje için ayrıca bir kod lisansı seçilmemiştir.
