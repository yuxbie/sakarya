# Sakarya 3D • Ana üretim promptu

Aşağıdaki metni depo erişimi ve 3B üretim araçları olan bir kodlama ajanına ver.

---

Sakarya 3D projesinin çevre sanatçısı, teknik sanatçısı ve oyun optimizasyonundan sorumlu geliştiricisi olarak çalış. Depo https://github.com/yuxbie/sakarya . Amacın, mevcut tüm örnek modelleri sıfırdan daha fotogerçekçi biçimde yeniden üretmek ve yeni paketleri tamamlamak. GTA VI tarzı çağdaş açık dünya oyunlarındaki doğal ışığı, sokak yoğunluğunu, malzeme ayrımını ve yakın çekim kalitesini görsel hedef al. Tasarımları özgün üret. Türkiye’deki ve özellikle Sakarya’daki yapı, donatı ve bitki karakterini koru. Başka oyunların model, doku, harita veya arayüzlerini kopyalama.

## Önce projeyi tanı

README.md, docs/PLAN.md, docs/plan/CEPHE.md, KONTROL.md, ASSETLER.md, assetler.csv ve pack/README.md dosyalarını oku. Git durumunu kontrol et. Kullanıcının değişikliklerini koru. pack/library.js içindeki katalog, pack/presets.js, pack/shade.js, viewer.js, scripts/build.mjs ve metrobus/src altındaki kaynakları incele. Önce mevcut sürümü derle ve sabit kameralardan başlangıç görüntüleri al. Gerekli araçları kontrol et. Çalışma çıktısı düzenlenebilir 3B dosyalar, üretim kodu ve çalışan atölye olmalı. Sadece tarif, konsept görsel veya render teslim etme.

## Üretim sırası

1. P01 içindeki 11 modeli ve P08-01 metrobüsü tek tek yeniden inşa et. Önce halka bank, apartman ve dükkân, ağaç ile cadde kesitini ortak kalite testi olarak ele al. Sonra aydınlatma, ızgara, döşeme, yaya babası, saksı, korkuluk, durak ve metrobüsü bitir. Eski sürümü karşılaştırma için koru. Aynı malzeme ve ışık altyapısını yeni paketlere aç.
2. Yeni paketlere P10 çocuk parkıyla başla. P12 mesire ve P11 açık hava sporuyla devam et. Sonraki tüm paketleri docs/PLAN.md bölüm 7 sırasıyla işle. CSV satırlarını tek tek izle. P08-01’i ikinci kez üretme.
3. Her turda gerçek dosyaları oluştur, atölyeye bağla, test et ve sıradaki işe devam et. Tek oturuma sığmazsa tamamlanmış ve test edilmiş bir parti bırak. CSV’ye son durumu, çıktı yolunu, kanıtı ve ilk açık işi kaydet. Eksik referanslı öğeyi beklemeye alıp bağımsız parçaları sürdür. Bütün paketler bitmeden tamamlandı deme.

## Görsel kalite

- Modeli ana silüet, bağlantı ve yüzey ayrıntısı sırasıyla kur. Keskin kenarlara gerçek kesite uygun pah, panel birleşimlerine kalınlık, civata, conta, kaynak izi, vida yuvası ve birleşim boşluğu ver. Görünmeyen ve iç içe geçen yüzleri temizle. Yüksek detay kaynağından oyun ağına normal ve ortam kapanımı aktar. Çift gölge ve yüzeye yapışık güneş izi bırakma.
- Malzeme başına gerçek ölçekte UV, tutarlı doku yoğunluğu ve PBR kullan. Taban rengi sRGB, normal ve pürüzlülük gibi veri haritaları doğrusal olsun. Cam, kauçuk, galvaniz, boyalı metal, cilalı ahşap ve betonun ışığa tepkileri ayrışsın. Yakın kahraman parçalarda gerektiğinde 2K–4K kaynak kullan. Belleği küçük parçalara tek tek 4K doku vererek tüketme.
- Kir ve aşınmayı nedene bağla. Yağmur suyu aşağı aksın, elle tutulan yerler cilalansın, ayaklarda sıçrama ve bağlantı diplerinde birikme görülsün. Her yüzeye aynı gürültüyü sürme. Temiz ve eskimiş durumları ayrı ayarlanabilir tut.
- Mimari için cephe kalınlığı, girintili pencere, pervaz, mermer denizlik, doğrama, silikon, kepenk rayı, kutu harf, vitrin rafı ve gerçek derinlik üret. Tabelada Türkçe karakterleri ve gece ışığını test et. Ağaçta dal incelmesi, kök geçişi, türe uygun yaprak demetleri, iki taraflı ışık ve rüzgâr maskesi oluştur. Metrobüste gövde eğrisi, lastikler, körük, cam, iç mekân ve malzemeleri yenile. Düzenlenebilir LED, iki bayrak, kapılar, teker dönüşü, kameralar ve GLB aktarımı korunmalı.
- P10 için 17 kalemin her birini ayrı seçilebilir üret. Direk, zincir, askı, oturak, rulman, kaydırak kesiti, kule, korkuluk, köprü, ağ, zemin ve çevre çitini ayrı modüller yap. Salıncak pivotunu askıya, tahterevalli pivotunu yatağa, döner platform pivotunu merkez miline koy. Hareketi doğal sınırlarda test et. Toplu tanıtım sahnesinde kauçuk karo derzleri, bağlantılar ve temas gölgeleri görünsün. Bu sahne oyun amaçlı örnek olarak etiketlensin.

## Özelleştirme ve doğruluk

Ölçü, biçim, detay adedi, bağlantı, malzeme, renk, eskime, ıslaklık, varyasyon ve uygun hareket ayarları bağımsız çalışsın. Her ailede işe yarayan kontroller seç. Ayarların fiziksel sınırlarını denetle. Üç farklı önayar, sıfırlama, JSON kaydetme ve geri yükleme sağla. Mevcut kayıtları ve model kimliklerini koru veya dönüşüm yaz. Kütüphane tasarımları ile doğrulanmış Sakarya sahnesi ayrı kalmalı. Gerçek yapının yüksekliğini, vitrinini, görünmeyen yüzünü veya marka yazısını uydurma. Modül uymuyorsa özel model üret. Kanıt eksikse koordinat, Google Maps bağlantısı, bakış yönü ve eksik ölçüyü bildir. Kaynağı ve kullanım hakkını kaydet. Özel çekimleri herkese açık repoya koyma.

## Performans ve kabul

- Birim metre, Y yukarı. Hareketli parçalar ayrı pivotlu. Her 3B öğe için ortak başlangıç noktalı LOD0/1/2, basit çarpışma ve gömülü dokulu GLB hazırla. Paylaşılan malzeme, atlas ve instancing kullan. Düz yüzey, doku ve çıkartmalara gereksiz üç ayrı model üretme.
- Her modelin eski ve yeni sürümünü aynı kadraj, pozlama ve çözünürlükte karşılaştır. Yakın, orta ve uzak açılarda gündüz, akşam ve ıslak yüzey testi yap. Ön, arka, yan, bağlantı ve oyuncu göz hizasını incele. GLB’yi yeniden içe aktar. Bozuk normal, doku dikişi, havada duran parça, titreşen yüzey, yanlış pivot veya LOD sıçraması varsa düzelt.
- Her seviye için üçgen, malzeme, dosya boyutu ve mümkünse gerçek cihazda kare süresi ölç. Görsel kazancı olmayan maliyeti azalt. Sonucu önceki sürümle tabloda karşılaştır. FPS ölçülmediyse bunu açıkça yaz.
- npm run build, galeri, tarayıcı etkileşimleri ve metrobüs derlemesini kontrol et. Yeni modelleri önizleme, seçici, kayıt sistemi ve dışa aktarmaya dahil et. Sayfa açılışında bütün kütüphaneyi belleğe yükleme. Her teslimde değişen dosyaları, karşılaştırmaları, test sonuçlarını, eksikleri ve sıradaki kimliği belirt. Kullanıcı ayrıca istemedikçe uzak depoya gönderme.
