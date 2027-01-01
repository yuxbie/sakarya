# Kabul, sürümleme ve performans

[Üretim planı](../PLAN.md) · [Saha kılavuzu](CEPHE.md)

## Kanıt zinciri

Her özellik için ayrı kayıt aç. Aynı fotoğraf birçok özelliğe kaynak olabilir. Tek bir doğrulanmış ölçü bütün binayı doğrulamaz. OSM kayıtları başlangıç adayıdır. Sayımda olmayan gerçek bir kapıya proje kimliği verilir.

| Durum | Geçiş şartı |
|---|---|
| Aday | Kaynak kimliği veya saha krokisi var |
| Belgeli | Kaynak, tarih, görünür alan ve kullanım durumu kayıtlı |
| Ölçülü | Birim, yöntem, belirsizlik ve bağımsız kontrol var |
| Modellendi | Kaynak sürümü, GLB ve yeniden üretim ayarları bağlı |
| Kontrolde | Ayrı açılar, test sonuçları ve açık hatalar kayıtlı |
| Onaylı | Zorunlu testler geçti, geçerli tarih ve kapsam açık |
| Bekliyor | Eksik veya çelişkili kanıt ve sonraki işlem belli |
| Yeniden incele | Yeni görüntü, tadilat veya ortak parça güncellemesi var |

[Ölçüm defteri](olcum.csv) ve [kontrol defteri](test.csv) henüz boştur. Bilinmeyen sayısal değerler boş kalır. Her kontrol satırı ölçüm defterinden farklı bir kontrol kaynağına bağlanır. Kaynak yenilenince eski kayıt silinmez, yerini aldığı kayıt kimliği yazılır.

## Pilot doğruluk hedefleri

Bunlar proje için önerilen ilk kabul sınırlarıdır. Ölçülmüş saha sonucu veya resmî standart değildir. Kaynak belirsizliği sınırdan büyükse daha iyi ölçüm beklenir. Bir ölçü için mutlak fark ile belgelenmiş belirsizliğin toplamını sınırla karşılaştır. Belirsizlik bilinmiyorsa sonuç doğrulanmamış kalır.

| Test | Yöntem | İlk kabul hedefi |
|---|---|---|
| Ölçek | Bilinen 10 m kontrol çubuğunu motor içinde ölç | 10 m, aktarım sapması en fazla 1 mm |
| Yatay konum | Hizalamada kullanılmayan, alanı çevreleyen en az üç köşeyi kontrol et | Her noktada en fazla 10 cm |
| Düşey konum | Bağımsız kotlarla eşik ve köşe karşılaştır | En fazla 5 cm |
| Yapı zarfı | Cephe uçları, saçak ve mahya | Ayrı ayrı en fazla 10 cm |
| Açıklıklar | Kapı, pencere, tabela kenarı ölçüsü ve yerel konum | En fazla 3 cm |
| Yaya yüzeyi | Basamak, eşik, bordür yüksekliği | En fazla 1 cm |
| Kimlik | Mağaza sırası, metin, kat ve açıklık sayısı | Tam eşleşme, bilinmeyen öğe onay alamaz |
| Görüntü | 1920 piksel genişliğe normalize edilmiş üç bağımsız açı, her birinde en az 10 sabit nokta | Her karede medyan en fazla 4 px, en büyük hata 12 px |
| Renk | Aynı ışık altında kalibre referans ve nötr yüzey | Kalibrasyon yoksa yalnız görsel inceleme |
| Hücre birleşimi | Ortak köşeler ve yol yüzeyinin iki yönde geçişi | Görünür açıklık, çift yüzey veya çarpışma basamağı yok |

**Kamera eşleme.** Lens bozulmasını düzelt, görüş açısını ve kamera konumunu sabitle. Ölçek ve konum çözümünde kullanılan kareleri kabul testinden ayır. Aynı çözünürlükte referans, model ve yarı saydam bindirme oluştur. Hareketli araç, insan, yaprak ve yansımayı karşılaştırma maskesine alma. Köşe, saçak, doğrama, eşik ve tabela noktalarında piksel uzaklığını kaydet. Bütün noktalar aynı yönde kayıyorsa kamera ve koordinatları, tek kat kayıyorsa yerel geometriyi, yalnız bir açıda kayan detay varsa derinliği kontrol et. Yeni düzeltmeden sonra üç açıyı da tekrar çalıştır.

**Cephe kapanışı.** Modelde toplam açıklık ve pay genişliklerinin bağımsız cephe genişliğinden farkını kaydet. Birbirini götüren hataları yakalamak için her dikmenin başlangıca göre koordinatını da kontrol et. Ölçek testini geçip görüntü testinden kalan yapı beklemeye döner.

## Oyun motorunda deneme

1. Yakın, orta ve uzak sürümlerde aynı başlangıç noktası ve silüet. Yakında gerçek kesit, ortada küçük bağlantıları dokuya aktar, uzakta ana silüet ile tabela kontrastını koru. Geçişi modelin ekrandaki boyutuna göre test et. Atölyenin mesafe ayarını şehir için doğrudan kopyalama.
2. Her yapının tek sahibi olan hücre olsun. Komşu hücreden görünür yapıyı referansla çağır. Ortak kaldırım noktaları ve UV yönü aynı kalır. Tekrarlanan doğrulanmış parçalar için ortak malzeme ve instancing kullan. Özel tabelalar için ayrı atlas alanları ayır.
3. Kaldırım, rampa, duvar, kapı boşluğu ve bariyer çarpışmalarını sade geometrilerle kur. Cam yansıması, gölge, yanıp sönen yüzey, ışık sızıntısı, aniden beliren nesne ve zemin altına düşme hatalarını ayrı kaydet.
4. Sabit üç rota kullan. Orhan çevresinde yavaş yaya dönüşü, Bankalar boyunca vitrinlere yakın yürüyüş ve Gar çevresinde onaylı taşıt yolunda sürüş. Yaya yolunda metrobüs denemesi yapılmaz. Her rotayı gündüz ve akşam aynı başlangıç ve bitişle üç kez kaydet.
5. Donanım, motor sürümü, çözünürlük, grafik ayarı, GPU/CPU kare süresi, %1 düşük FPS, bellek tepe değeri, yükleme takılması, çizim çağrısı ve görünür üçgen sayısını raporla. 60 FPS seçilirse kare bütçesi yaklaşık 16,67 ms, 30 FPS için 33,33 ms. Hedef henüz seçilmedi. Dosya doğrulaması tek başına oyun performansı kanıtı değildir.

## Alan teslimi

- Kaynak listesi, ölçüm defteri, kapı sırası krokisi, eksik yüzler ve kullanım izinleri tam olmalı.
- Model, LOD, çarpışma, doku, kamera ve hata dosyaları aynı sürümü göstermeli. Kimlik, konum, geçiş ve kullanım izni hataları teslimi durdurur.
- Doğrulanmış cephe uzunluğunu toplam taranmış uzunluğa, kontrol edilen kapıları sahada sayılan kapılara böl. Payda belirsizken yüzde verme. Kapsam dışı sokak ve iç mekânları raporda açıkça listele.
- Statik bina sürümü, işletme sürümü ve mevsim katmanı ayrı tutulur. Yeni işletme geldiğinde önce yalnız vitrin, tabela ve dış donatı güncellenir. Yeni fotoğrafta duvar veya eşik değiştiyse geometri testleri de açılır.
- Ana dalda yalnız paylaşılabilir veriler bulunur. Ham saha arşivi özel tutulur. İzinli türevlerin kaynak ve lisans kaydı teslimle birlikte saklanır.
