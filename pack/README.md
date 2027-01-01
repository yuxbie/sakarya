# Sakarya / Malzeme atölyesi 03

[Atölyeyi aç](../build/Atolye.html) · [Galeride 33 GLB dosyasını karşılaştır](../build/Galeri.html)

Atölyede 11 model, her model için varsayılan tasarıma ek iki hazır seçenek ve 11–20 ayar var. Hepsi deneme parçalarıdır. Sahada doğrulanmış Adapazarı nesneleri olarak haritaya eklenmez.

## Kullanım

1. Bir model ve istersen bir hazır tasarım seç. Hazır tasarım mevcut değerleri değiştirir. Önce korumak istediğin tasarımı JSON olarak kaydet.
2. Biçim ve ölçüler bölümünde kaydırıcıları veya sayı girişlerini kullan. Uzunluklar metre, açı değerleri derece cinsindendir.
3. Malzeme ve eskime bölümünde doku ölçeğini, normal haritasının etkisini, matlığı, ıslaklığı, eskimeyi ve varyasyon numarasını değiştir. Ana ve ikinci renklerin yanında malzeme türlerine ayrı renk verilebilir. ↺ simgesi malzemenin özgün renklerini geri getirir. Islaklık kaplamanın yansımasını ve rengini değiştirir. Su birikintisi üretmez.
4. Sol tuşla döndür, sağ tuşla taşı, tekerlekle yaklaş. Işık, çevre, stüdyo zemini ve temas gölgesi yalnızca önizlemeye aittir. Model yüzeyindeki gökyüzü kapanımı köşe renklerine işlenir.
5. Model değiştirirken ayarlar oturum içinde korunur. Tarayıcı yenilenmeden önce Tasarım dosyası bölümünden JSON kaydet. GLB indir düğmesi o anda görünen tek detay seviyesini indirir. Üçünü de kişiselleştirmek için aynı tasarımdan Yakın, Orta, Uzak seçerek ayrı ayrı indir. Galeride üç seviyenin varsayılan GLB dosyaları hazırdır.

## Oyun aktarımı

Birim metre, Y yukarı. Aynı modelin dosyaları ortak yerel başlangıç noktasındadır. Varsayılan yakın modelin adı değişmedi. Diğer iki dosyada _LOD1 ve _LOD2 son ekleri var. Atölye otomatik modda nesne merkezi ile kamera arasındaki uzaklık yaklaşık 7 ve 14 nesne yarıçapına geldiğinde seviye değiştirir. Bu geçişi hedef motorda kurmak gerekir. Otomatik mod model değişimlerini arkada önceden yüklemez. Geçişte kısa üretim gecikmesi olabilir.

| Paket | Üçgen toplamı | GLB toplamı |
|---|---:|---:|
| Önceki 11 model | 341.278 | 73,97 MB |
| Yakın • LOD0 | 261.930 | 71,98 MB |
| Orta • LOD1 | 60.102 | 11,81 MB |
| Uzak • LOD2 | 26.518 | 2,51 MB |

Hesap her modelin birer varsayılan kopyasını içerir. [Rapor](../build/test.json) dosya başına üçgen, gömülü doku, hata ve uyarı sayısını verir. Orta ve uzak seviyede bazı düz parçaların geometrisi aynı kalır. Uzak sürümde yalnızca renk haritası kullanılır. Orta sürümde en fazla 512, uzakta 256 piksel. Yakında malzemeye göre 512, 1024 veya 2048 piksel. Bunlar dosya ve geometri ölçümleridir. Sahne FPS testi, çarpışma, ışık haritası için ikinci UV, motor içi instancing ve gerçek koordinat doğrulaması yapılmadı.

## Kaynaklar ve derleme

[Poly Haven CC0](https://polyhaven.com/license) kaynaklı [ahşap](https://polyhaven.com/a/fine_grained_wood), [kaba sıva](https://polyhaven.com/a/rough_plaster_03), [avlu döşemesi](https://polyhaven.com/a/concrete_pavement_02), [beton](https://polyhaven.com/a/brushed_concrete), [asfalt](https://polyhaven.com/a/asphalt_02), [çınar kabuğu](https://polyhaven.com/a/bark_platanus), [beyaz sıva](https://polyhaven.com/a/white_plaster_02), [toprak](https://polyhaven.com/a/farm_soil), [granit](https://polyhaven.com/a/granite_tile) ve [HDR ortam](https://polyhaven.com/a/urban_courtyard_02) kullanılır. Ahşap ve isteğe bağlı kaba sıva 2K, avlu zemini 1K. Metal ve yaprak damarları surfaces.mjs içindeki özgün üreteçten gelir. Renklendirme, kaba sıva veya malzeme tercihi gerçek nesnenin doğrulanmış yüzeyi anlamına gelmez.

Node 24 ile kökte npm run build çalıştır. Yeniden doku üretmek gerekirse Windows PowerShell'de önce ./pack/mips.ps1 çalıştır. Salt görüntüleyici değişiklikleri için node scripts/build.mjs --viewer yeterlidir. Galeri görüntüleri Chrome önizlemeleridir. Test için node scripts/smoke.mjs ile build/test.html oluşturup Chrome konsolunda SMOKE PASS çıktısını kontrol et. Test bir yerel sayfada önayar, tasarım kaydı, model değişimi, JSON yükleme ve GLB çıktısını denetler.

