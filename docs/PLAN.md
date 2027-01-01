# Sakarya 3D • Adapazarı üretim planı

[22 paketlik asset kataloğu](plan/ASSETLER.md) · [Üretim takibi](plan/assetler.csv) · [Ana üretim promptu](plan/PROMPT.md)

**İlk oynanabilir rota** Orhan Camii çevresinden Bankalar Caddesi boyunca Uzun Çarşı girişine uzanır. İlk kabul birimi tek bir kesintisiz sokak kesitidir. Oyuncu iki yönde yürürken aynı kapıları, tabelaları, basamakları, yan sokakları ve silüeti doğru sırayla görmelidir. Güzergâhın karşı kaldırımından bakınca da girişler ve katlar hizalanmalıdır.

[Merkez sayımı](plan/ENVANTER.md) · [557 kaynak kaydı ve konum bağlantıları](plan/adaylar.csv) · [Bina ve mağaza kılavuzu](plan/CEPHE.md) · [Kontrol ve kayıt şablonları](plan/KONTROL.md) · [İş listesi](plan/isler.csv)

## 1. Doğruluk sözleşmesi

- Bir oyun birimi bir metredir. 1:1 ölçek, coğrafi konum ve görsel benzerlik üç ayrı testtir. Her doğruluk iddiası tarih, kapsam ve ölçülmüş hata ile birlikte verilir.
- Hedef dönem ilk güncel ve tutarlı saha turunun tarihidir. Henüz seçilmedi. Başka bir tarihteki görüntü ancak ilgili öğenin değişmediği doğrulanırsa kullanılır. Mağaza devri, yenilenen tabela, ağaç kesimi veya restorasyon ayrı sürüm açar.
- İlk teslim dış mekânı, kamudan görülebilen çatıları, giriş eşiklerini ve görülebilen vitrin derinliğini kapsar. Tam iç mekân, erişimi doğrulanmış pasaj içleri ve değişen mevsim durumları ayrı iş kalemidir. Görülemeyen arka cephe kapsam dışı diye sessizce kapatılmaz. Kayıtta eksik kalır.
- Yükseklik, kat adedi, kapı, çatı eğimi, yol genişliği, tabela yazısı, ağaç türü ve konumu tahmin edilmez. Çözülemeyen öğe geliştirme görünümünde işaretlenir. Doğrulanmış katmana eklenmez. Atölyenin örnek ölçüleri ve rastgele varyasyonları gerçek sahneye aktarılmaz.
- Hedef platform ve oyun motoru açık karar. Kaynak teslim metre cinsinden GLB ve eşlik eden kayıt dosyalarıdır. Performans bütçesi gerçek cihaz ölçümünden sonra sabitlenecek.

## 2. Nereden başlıyoruz?

[Merkez OSM kesiti](../data/merkez.osm) 40.774–40.780 kuzey ve 30.395–30.403 doğu aralığında sorgulandı. Bazı yollar kesitin dışında devam ediyor. 335 bina çiziminden 17’sinde kat etiketi var, hiçbirinde yükseklik etiketi yok. 199 shop, seçilmiş dört kategoride 27 yeme içme ve 3 giriş etiketi bulunuyor. Bunlar güncel işletme sayısı değildir. 95 ağaç noktası, 137 yol çizgisi ve 34 yol alanı yalnız başlangıç verisidir.

**Başlıca açık** B1 ve B2 hücrelerinde toplam 107 shop etiketi ve 47 bina kaydı var. A3 ve A4’te 233 bina kaydına karşılık 37 shop etiketi var. Bir binada birçok mağaza bulunabilir. Her cepheyi yürüyerek saymadan bu farklardan doluluk oranı çıkarılamaz. C2 ve D2 gibi seyrek alanlar ayrıca taranır.

[Orhan Camii](../data/orhan.json) için 2018 ekran görüntüleri tarihsel gözlem kaydıdır. [2021 dış görünüm](https://commons.wikimedia.org/wiki/File:TR_Sakarya_asv2021-10_img14_Orhan_Mosque.jpg) ve [MEB kaydı](https://okuldisiogrenme.eba.gov.tr/mekan-detay/orhan-camii-2180) ayrı kaynaklar. Minare kotu, çatı kesiti ve güncel şadırvan ölçüsü açık. [Meydan düzenlemesi](https://sakarya.bel.tr/a/Haber/orhan-cami-meydanina-yeni-duzenleme/15923) tek başına güncel mobilya yerleşimini kanıtlamaz.

## 3. Kesin çalışma sırası

Aşağıdaki sıra proje kararıdır. Hücreler sayım içindir. Üretim sınırları kavşak, bina köşesi ve görüş hattıyla belirlenir. Bağlantılar mevcut OSM çizimine götürür. Her çizimin kesit içindeki kısmı ele alınır. Bir adımda referans beklenirse sıradaki alanın keşfi sürer, eksik alan tamamlanmış sayılmaz.

| Sıra | Alan ve başlangıç kaydı | Önce yapılacak iş | Alanı kapatma testi |
|---|---|---|---|
| 00 | [Orhan çevresi](https://www.google.com/maps/search/?api=1&query=40.779029,30.400428) | Güncel tarih, çekim izinleri, koordinat dönüşümü, bağımsız kontrol noktaları | Ölçü ağı ve karşılaştırma fotoğrafları hazır |
| 01 | [Orhan Camii](https://www.openstreetmap.org/way/155248585) ve şadırvan | Zemin, eşikler, dört cephe, çatı, minare ve şadırvanı ayrı özel modeller olarak işle | Dört yönden silüet, giriş ve saçak kontrolü |
| 02 | [Bankalar Caddesi](https://www.openstreetmap.org/way/140833995), camiye bakan ilk kesintisiz dükkân dizisi | İlk iki doğrulanmış köşe arasında her iki tarafı say. Önce tek bina ve bitişik komşularını bitir | Karşıdan ve çaprazdan cephe kapanışı, eksiksiz kapı sırası |
| 03 | Aynı Bankalar parçası, [Uzun Çarşı başlangıcı](https://www.openstreetmap.org/way/140833987) | İki yanda kesintisiz vitrin, zemin, ağaç, halka bank, drenaj ve aydınlatma | İlk oynanabilir yürüyüş, iki yönde gündüz ve akşam |
| 04 | Uzun Çarşı güneyden kuzeye, [1. Geçit](https://www.openstreetmap.org/way/140833958) | Dükkân modülleri, çatı örtüleri, ara geçişler, köşe dönüşleri | Geçitlerin giriş ve çıkışları aynı koordinat sisteminde birleşir |
| 05 | [2. Geçit](https://www.openstreetmap.org/way/140833968), [3. Geçit](https://www.openstreetmap.org/way/140833982), Bakırcılar ve Arabacılar | Önce enine bağlantılar, sonra her geçitte iki cephe | Paralel sokaktan yanlış görünen arka duvar kalmaz |
| 06 | Tenekeciler, Kasaplar, Sebzeciler, Ayakkabıcılar ve [Kapalı Çarşı Ticaret Sarayı](https://www.openstreetmap.org/way/1056412520) | Dar sokak kesitleri, gölgelikler, pasaj eşikleri ve özel cepheler | Dar geçişlerde kamera ve çarpışma kontrolü |
| 07 | Aynalıkavak, Pirinç Pazarı, Ağacami, Soğan Pazarı ve Ankara Caddesi bağlantısı | Kesit sınırını geçen yerlerde komşu veriyi al. Kuzey ve doğu kenarını kapat | Dışarı taşan kayıtların devamı doğrulanır veya açık sınır olarak çizilir |
| 08 | [Dr. Nuri Bayar](https://www.openstreetmap.org/way/138215435) ve [Çark Caddesi](https://www.openstreetmap.org/way/138222576) doğu ucu | Bağlantı meydanı ve iki karşı köşeden batıya ilerle | İlk kavşakta iki yönlü görüş testi |
| 09 | Çark Caddesi batı yönü, [Şal Sokak](https://www.openstreetmap.org/way/551823484) ve aradaki bağlantılar | B3, B2 ve B1 sırasıyla birer ada. Her adayı paralel arka sokaktan kapat | 107 B1/B2 kaydının her biri için eşleşme, değişiklik veya açık araştırma kaydı |
| 10 | [Atatürk Bulvarı](https://www.openstreetmap.org/way/139962355), [AKM](https://www.openstreetmap.org/way/238055419), Demokrasi Meydanı çevresi | Meydan sınırını güncel altlıkla belirle. AKM, merdivenler ve açık alan kotlarını işle | Uzun görüşlerde silüet, yaya geçişi ve meydan eğimleri |
| 11 | [Katlı Pazar Yeri](https://www.openstreetmap.org/way/824631027) kayıt alanı ve ticaret adaları | Yapının bugün varlığını ve işlevini önce doğrula. Servis girişleri ile sokak bağlantılarını tamamla | Güncel durumla eski kayıt çelişkileri çözülür |
| 12 | [Adapazarı Garı](https://www.openstreetmap.org/way/263953907), Gar Meydanı ve aktarma alanı | Gar cephesi, durak, peron sınırı, bağlantı yolları ve doğrulanmış yaya rotası | Metrobüsün gerçek ölçekte duruşu, görüş ve dönüş kontrolü |
| 13 | Merkezin kalan hücreleri | A1–A4, B1–B4, C1–C4, D1–D4 sırasıyla boşluk taraması. EXT kayıtlarını komşu veriye bağla | Tüm adaylar ve sahada bulunan ek nesneler hesaba katılır |
| 14 | Adapazarı genişlemesi | Önce merkezle bitişik Çark devamı, ardından Gar’dan doğrulanmış M1 güzergâhı boyunca durak durak Korucuk yönü. Daha sonra kalan mahalleler | Yeni kesit ve güncel hat verisi olmadan durak sırası sabitlenmez |
| 15 | Sakarya geneli | Önerilen sonraki pilotlar Serdivan, Erenler ve Arifiye. Ardından kalan ilçeleri bağlantı ve veri hazır oluşuna göre sırala | Her ilçe için ayrı veri bütçesi ve pilot kabulü |

## 4. İlk teslimin iş programı

1. **Masa başı keşif.** A3, A4 ve B4 sınırında Orhan ve Bankalar için kaynak kimliklerini, tarihleri ve eksik cepheleri çıkar. Güncel ortofoto, çıplak zemin noktaları, kaldırım kırık hatları ve hâlihazır harita için belediye CBS kaynaklarını araştır. Vakıflar ve belediye arşivlerinden izinli rölöve ve kesit ara. Bunlar henüz temin edilmedi.
2. **Kontrol ağı.** Kaynağın yatay ve düşey datumunu, birimini ve tarihini kaydet. Mevcut yerel başlangıç 40.777, 30.399. X doğu, Z güney, Y yukarı. Haritadaki sıfır kot çizim düzlemidir. Ölçülmüş zemin gelmeden araziyi düz varsayma. Büyük alanı yerel hücrelerde sakla, ortak köşe noktalarını aynı kaynaktan üret.
3. **Saha turu.** Önce bağlantıların ve iki sokak yüzünün genel görüntüsü, sonra kapı sayımı ve ölçüm, ardından çapraz çekimler. Ayrı turda kontrol kareleri, akşam ve kapalı kepenk durumu. Dosyaları [cephe kılavuzuna](plan/CEPHE.md) göre işle.
4. **İlk küçük deneme.** Bir köşe yapısı, komşu yapı, aralarındaki birleşim ve karşı kaldırımda doğrulanmış tek bir kamera seç. Kaba kütleyle önce perspektifi kontrol et. Hatalı konum veya lensi doku ile gizleme. Bir vitrin ve kat üstü detayları bitirmeden onlarca yapıya çoğaltma.
5. **Özel mimari.** Orhan için rölöveden duvar, açıklık ve saçak kesitleri çıkar. Minare tabanı, gövde, şerefe, korkuluk, külah ve alem ayrı kontrol edilir. Şadırvanın ayak izi, örtüsü, muslukları ve oturakları ayrı kayda girer. Görünmeyen tarafı simetri yoluyla tamamlama.
6. **Sokak birleştirme.** Önce bina tabanı ve kaldırım, sonra rampa, bordür, basamak, kaplama şeritleri, ızgara, rögar ve yol. Direk, bank, pano, bisiklet parkı ve ağaç yuvalarını kontrol noktalarına bağla. Her ağaç için gövde ekseni, çap ölçüm yüksekliği, taç sınırı ve mevsim kaydı aç.
7. **Kabul.** Aynı kameralarla gündüz, akşam, yaya ve araç görüşlerini karşılaştır. Her hataya kaynak kimliği ve yeniden test karesi bağla. [Kontrol tablosu](plan/KONTROL.md) geçmeden sonraki adayı doğrulanmış ilan etme.

## 5. Üretim yönetimi

- Her iş için tek sorumlu, kaynak bağlantısı, bağımlılık, kabul testi ve kalan engel kaydı tutulur. İlk görevler [CSV](plan/isler.csv) içinde. Günlük ilerleme modellerin sayısıyla birlikte doğrulanmış cephe metresi, kontrol edilmiş giriş ve eksik görüntü sayısıyla raporlanır.
- Her hafta önce bekleyen kaynaklar ve tarih çelişkileri, sonra birleştirilmiş sokak yürüyüşü incelenir. Her adanın sonunda ölçüm raporu, karşılaştırma kareleri ve performans kaydı arşivlenir.
- İlk pilotta saha, modelleme, doku, düzeltme ve test süreleri ayrı ölçülür. En az üç farklı örnekten sonra standart cephe metresi, mağaza ve özel yapı için ayrı iş yükü aralığı çıkarılır. İzin bekleme süresi ayrıca raporlanır. Bu nedenle bugün için kesin bitiş tarihi yoktur.
- Git dalları alan ve iş kimliğiyle açılır. Birleştirmede önceki ve yeni açı, kaynak, değişen ölçü ve test sonucu yer alır. Kaynak fotoğraflar ile izin belgeleri herkese açık depoya otomatik eklenmez.

## 6. Yeniden üretim

Kökte Node 24 ile `npm ci --ignore-scripts`, ardından `npm run build` ve `node scripts/planning.mjs` çalıştır. Son komut yalnızca ENVANTER.md ve adaylar.csv dosyalarını yeniler. Saha kararları üretilecek dosyalardan ayrı tutulur. [OSM sorgusu](https://api.openstreetmap.org/api/0.6/map?bbox=30.395,40.774,30.403,40.780) zamanla değişir. Her yeni kesiti farklı sürümde sakla. [© OpenStreetMap katkıcıları, ODbL](https://www.openstreetmap.org/copyright). [Atölye ve malzeme kaynakları](../pack/README.md).

## 7. Asset üretim programı

[343 iş kalemi](plan/ASSETLER.md) ve [durum tablosu](plan/assetler.csv) birlikte yürütülür. Aşağıdaki sıra kütüphane içindir. Bölüm 3 şehirdeki yerleştirme sırasını belirler. Bir oyun parkının hazır olması Orhan çevresinde park bulunduğu anlamına gelmez.

| Parti | Paketler | Birlikte kontrol edilecek sahne |
|---|---|---|
| 0 | P01, P08-01 | Mevcut 11 model ve metrobüsün yeniden üretimi. Eski ve yeni sürümleri aynı kameradan karşılaştır |
| 1 | P10, P12, P11 | Çocuk oyun alanı, mesire ve spor. Ekipmanlar ayrı dosya, birleşik park yalnız tanıtım örneği |
| 2 | P02, P03, P09, P16 | Cephe, bina detayları, malzeme, pazar, manav ve kafe. İlk sokak kesitinde vitrin ve kaldırım birleşimi |
| 3 | P04, P05, P06, P22 | Yol, kent mobilyası, bitki ve küçük çevre ayrıntıları. Yaya ve araç görüşünde tekrar kontrolü |
| 4 | P07, P21, P08 kalanları | Özel yapılar, cami çevresi ve ulaşım. Rölöve ve izin araştırması parti 0 ile başlar |
| 5 | P13, P14, P15 | Okul, hastane, kamu ve araç hizmetleri. Girişler, yönlendirme ve araç dönüşleri |
| 6 | P17, P18 | Şantiye, sanayi ve konut çevresi. Ortak duvar, çit ve güvenlik kulübesi kitleri |
| 7 | P19, P20 | Kırsal alan ve su kıyısı. Tekrarlanan bitki, kıyı eğimi ve uzak görüş testi |

### İlk yeni paket • Çocuk parkı

1. P10-15–17 ile zemin, çit ve pano. Köşe, bitiş, karo, eğim ve giriş modüllerini ortak ölçü sistemine bağla.
2. P10-01–03 ve 08–10 ile hareketli oyuncaklar. Askı bağlantılarını, zincirleri, oturakları, mafsalları ve yayları kontrol et. Hareket uçlarında geometrilerin iç içe geçmesini test et.
3. P10-04–07 ve 11–14 ile kuleli grup, kaydıraklar, tırmanma, ahşap parkur ve kum havuzu. Merdiven ve platform bağlantılarının farklı ayarlarda uyumunu dene.
4. Ayrı örnekler oluştur. Küçük mahalle parkında kompakt yerleşim, geniş parkta çok kuleli grup, mesire alanında kamelya ve spor donatıları denensin. Bunlar oyun görselleştirmesidir. Gerçek sahaya aktarım yalnız güncel ve ölçülü kayıtla açılır.

### Teslim koşulları

Her satır için kaynak, çıktı ve kontrol alanlarını doldur. Aynı parçayı paylaşan kayıtları ana kimliğe bağla. Ağaçlarda genç, yetişkin ve yaşlı formlar ayrı varyanttır. Mekanizma, malzeme ve boyut değişimlerinin diğer parçaları bozmadığını kontrol et. Her partide önce tek örnek, ardından aile, sonra birleşik sahne kabulü yap. Kütüphane kabulü ile coğrafi doğrulama ayrı durumlar olarak izlenir.
