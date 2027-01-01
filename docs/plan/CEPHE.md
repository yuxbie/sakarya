# Bina, mağaza ve vitrin üretim kılavuzu

[Plan](../PLAN.md) · [Kabul testleri](KONTROL.md)

## 1. Kimlik ve zaman

Bir adres, bir bina, bir işletme ve bir kapı farklı nesnelerdir. Aynı yapıda apartman girişi, iki mağaza ve pasaj kapısı bulunabilir. Bir dükkân iki bina boyunca devam edebilir. Kiracı değiştiğinde bina kimliği korunur.

| Kayıt | Saklanacak bilgi |
|---|---|
| Yapı | Kalıcı kimlik, kaynak çizimleri, köşeler, kotlar, dönem, komşuluk |
| Cephe | Yapı, iki uç nokta, dışa bakan yön, kaplama sınırları ve kat bantları |
| Açıklık | Cephe, yerel yatay mesafe, eşik, genişlik, yükseklik, içeri çekilme |
| Ticari birim | Bağlı açıklıklar, kat, köşe dönüşü, varsa pasaj ilişkisi |
| İşletme | Birim, kanıtlanan faaliyet dönemi, gösterilen ad, kaynak, değişiklik |
| Tabela | İşletme, bağlı cephe, sabitleme konumu, geometri, grafik ve gece durumu |

Kimlik örneği ADP-001-B001-F01 yalnız şemayı gösterir. Bina köşesinden başlayarak cepheye dışarıdan bakarken soldan sağa ölç. Yerel yatay eksen sağa, düşey yukarı, derinlik sokağa doğru pozitif. Köşe değiştiğinde yeni cephe aç. Harita kimliğini kalıcı proje kimliğinin yerine koyma. Yeni kayıt eklenince öncekileri yeniden numaralandırma.

## 2. Referans toplama

1. Haritadaki kayıtları kaynak listesine al. Güncel ve izinli belediye verisi, ölçüm, kendi çekimi ve izinli arşivleri araştır. [Mapillary](https://help.mapillary.com/hc/en-us/articles/115001770409-CC-BY-SA-license-for-open-data) ve [KartaView](https://kartaview.org/terms) için kapsama, tarih, atıf ve kullanım koşullarını kare bazında incele. Kullanım yetkisi belirsiz görüntüyü modele veya doku paketine katma. Eski Street View ekran görüntülerinden ölçü, geometri veya doku çıkarma.
2. Her turda rotanın iki ucunu ve yönünü kaydet. Bir tarafta başlangıçtan sona, karşıda geri dönerek aynı köşeye ulaş. Kapalı, boş veya tabelasız açıklıkları da say. Dükkân önü araçla kapalıysa başka zamanda tekrar çek. Başka şehirdeki aynı markanın vitrini kanıt sayılmaz.
3. Kamuya açık güvenli noktadan, yolu kapatmadan çalış. Çekim için taşıt yoluna, çatıya, raylara veya izin gerektiren alanlara girme. Erişilemeyen çatı için izinli üst görünüş veya çizim iste. Kişileri, özel konut içini ve plakaları kadraj dışında tut. Gerekirse paylaşmadan önce anonimleştir.
4. Mümkünse orijinal çözünürlük, sabit lens ve aynı pozlama grubuyla çek. Tarihi, yönü, kamera ve lens bilgisini koru. Dijital yakınlaştırma, güzelleştirme ve panorama birleşimlerini ölçüm karesi olarak kullanma. Renk için gölgesiz veya yumuşak gün ışığı ve izinli renk referansı tercih et.
5. Fotogrametri denenirse başlangıç hedefi ardışık karelerde yaklaşık %80, sıralar arasında %65 ortak görüş. Hareketli nesne ve cam yansımalarını eşleştirme dışında bırak. Yinelenen pencerelerde tekil köşelerle teyit et. Ölçek bağlanmamış model inceleme katmanında kalır.

### Fotoğraf listesi

| Kod | Çekim | Kontrol |
|---|---|---|
| S01–02 | Sokak iki yönden | İki komşu cephe, yol kotu, dönemeç |
| F01 | Tam karşıdan, tabandan çatıya | Cephe genişliği ve kat hizaları |
| F02–03 | Sağ ve sol çapraz | Çıkma, balkon altı, niş ve komşu birleşimi |
| F04 | Üst kat, saçak, çatı hattı | Malzeme kırıkları, dere ve baca |
| U01 | Vitrin ve iki yan dikme aynı karede | Birim sınırı, kapı, kepenk kutusu |
| U02–03 | İki yan açıdan eşik ve tabela altı | Kasa kalınlığı, tabela derinliği, basamak |
| U04 | Tabela karşıdan, kırpılmamış | Yazım, logo, oran, montaj aralığı |
| M01 | Ölçekli, yansımasız yüzey detayı | Derz, taş, metal ve boya dokusu |
| N01–02 | Aynı konumdan akşam, açık ve koyu poz | Işık kaynağı, renk ve harf sınırı |
| K01–03 | Model hizalamasında kullanılmayan üç açı | Bağımsız kabul testi |

Bu liste başlangıç kapsamıdır. Kör noktalar için ek kare gerekir. Bir fotoğrafın kadrajı bina yüksekliğini tek başına doğrulamaz.

### Referans eksikse gönderilecek istek

**Örnek • Orhan Camii** — [40.779029, 30.400428](https://www.google.com/maps/search/?api=1&query=40.779029,30.400428). İşaret bina için yönlendirmedir. Bankalar Caddesi’nden camiye bakarak giriş cephesini iki köşesiyle birlikte, ardından mümkünse iki çapraz açıdan çek. Saçak ve basamaklar kadrajda olsun. Çekim tarihini ekle. Elindeki görüntünün kullanım kaynağını belirt. Ölçü yoksa boş bırak.

Sonraki isteklerde hedef nesne, Google Maps bağlantısı, koordinat, bakış yönü, engel, eksik kare kodu ve çözeceği soru birlikte verilir. Eldeki yeterli açı tekrar istenmez.

## 3. Ölçü ve cephe çizimi

- İlk iki kontrol noktası arasında yatay ana ölçüyü kur. Bina köşelerinin zemin kotlarını ve kaldırım eğimini ayrı kaydet. Cepheyi tek bir sıfır çizgisine zorlamak özellikle eğimli sokakta yanlış eşik oluşturur.
- Her katta döşeme izi, parapet, alt ve üst pencere kotu, balkon ön ve yan sınırı, saçak altı ve mahya kaydı tut. Kat yüksekliğini kat sayısından türetme. Açıklıklar aynı görünse bile tekrarı doğrula.
- Cephe toplam genişliğini ayrı ölç. Sol pay, dikmeler, açıklıklar, kapılar ve sağ pay toplamını ana ölçüyle karşılaştır. Farkı tüm açıklıklara rastgele yayma. Sapmanın başladığı noktaya dön.
- Cephe düzlemi üzerindeki doğrultma için aynı düzlemde dağılmış en az dört kontrol noktası kullan. Çıkma, tabela önü ve gerideki cam için ayrı düzlem kur. Düzlem dışı mesafeyi tek kareden çıkarmaya çalışma.
- Su inişi, kablo, klima ve boru için çıkış noktası, güzergâh, çap, duvar uzaklığı ve bağlantı ayağı ayrı ölçülür. Görünmeyen güzergâhı başka binadan kopyalama.
- Çatıda biçim, eğim, parapet, kaplama sırası, mahya, baca, anten ve oluklar için üstten ve sokaktan kanıtı eşleştir. Nadir görülen yapıyı yalnız önden güzel görünen bir kabukla kapatma.

## 4. Mağaza başına üretim sırası

| Aşama | Kontrol edilecek ayrıntı | Hata yakalama |
|---|---|---|
| Sınır | Komşu dikme, kolon, kapı numarası ve apartman girişi | Aynı dükkânın iki cephesi tek birime bağlanmış mı? |
| Taban | Eşik, merdiven, rampa, paspas yuvası, kapı altı | Kaldırımdan içeri girerken boşluk veya kesişme var mı? |
| Doğrama | Profil kesiti, fitil, cam bölmeleri, kol, menteşe, açılış yönü | Dikme sayısı ve aralıklar dayanak kareyle aynı mı? |
| Vitrin | Cam önü, yan dönüş, taban, arka pano ve görülen raflar | İki çaprazdan hareket ederken derinlik doğru mu? |
| Tabela | Kutu, harfler, kenarlık, çıkıntı, askı, kablo, yüzey | Harfler cam dikmelerine ve komşu tabelaya doğru hizalanıyor mu? |
| Tente | Bağlantı, kol, kumaş dikişi, eğim, sarkma, açık boy | Açık ve kapalı durumun her biri doğrulandı mı? |
| Kepenk | Kutu, kılavuz, lamel aralığı, alt kilit | Kapalı görüntü yoksa kapalı durum işaretlendi mi? |
| Çevre | Saksı, menü panosu, masa, askı, stant, sensör ve aydınlatma | Sabit ve günlük taşınan nesneler ayrı mı? |

**Tabela tipografisi.** Metni büyük küçük harf, Türkçe karakter, boşluk, satır ve noktalama dahil iki kez karşılaştır. Harflerin taban çizgisini, yüksekliğini, genişliğini ve çiftler arası boşlukları ölç. Yazı karakteri bilinmiyorsa benzer fontu kesin kabul etme. İzinli özgün grafik veya doğrulanmış özel harf çizimi kullan. Kabartma harfte yan yüz, duvara mesafe, bağlantı gölgesi ve arka ışığı ayrı üret. LED’de matris aralığı, renk sırası ve metin durumu ayrı kaydedilir. Marka kullanım izni belirsizse grafik yayıma kapalı kalır.

**Cam ve içerisi.** Cephe fotoğrafındaki araç ve insan yansımalarını cama yapıştırma. Cam, arka yüz, vitrin rafı ve ışık ayrı katmandır. Yalnızca doğrulanan görünür derinliği üret. Bilinmeyen iç mekânı rastgele raflarla doldurma. Aynı vitrini gündüz çapraz, gece karşıdan kontrol et.

**Malzeme.** Kaplama türü ve gerçek tekrar ölçüsü, derz yönü, kenar pahı, boya farkı, tamir ve kir izlerini konuma bağla. Taban renginden doğrudan gölge ve yansımayı ayır. Pürüzlülük, normal, metaliklik ve ışık yayımı ayrı kanallar. Tek fotoğraftan malzeme parametresi kesinmiş gibi kaydetme. Onaylı referanslı değer ile görsel ayarı ayır. Yaşlanma yalnız gözlenen bölgede maskelenir.

## 5. Modüler veya özel üretim

Parça ailesi aynı geometriyi kesit, ölçü, malzeme, bağlantı ve açıklık sayısıyla taşıyabiliyorsa parametreleri kilitle. Sadece bir detay farklıysa o detay için ayrı parça kullan. Kavis, özgün silüet, düzensiz aks veya bezeme modülle tutmuyorsa özel model üret. Her değişimde aynı parçayı kullanan diğer cepheleri yeniden test et. Orhan Camii, şadırvan ve Gar için bağımsız model dosyaları aç.

**Kütüphane sırası** Önce cephe aksı, doğrama, vitrin, tabela, tente, kepenk ve eşik. Ardından balkon, çatı, kiremit, oluk, baca, tesisat ve klima. Sonra taş kaplama, hissedilebilir yüzey, rögar, yağmur kanalı, kent mobilyası, bitki, durak ve ulaşım ekipmanı. Her yeni modül için en az bir doğrulanmış kullanım örneği, ölçü aralığı, malzeme, LOD ve çarpışma testi gerekir. Mevcut 11 model geliştirici örneğidir.
