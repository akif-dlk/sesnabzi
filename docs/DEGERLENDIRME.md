# Değerlendirme Raporu: "Eleştirmen Hoca" İnceleme Turları

Bu belge, projenin bağımsız bir yapay zeka ajanı tarafından turlar hâlinde incelenmesini kaydeder. Ajana bir üniversite öğretim üyesi rolü verilmiştir.

- Ajan, geliştirme konuşmasını görmeden yalnızca depodaki dosyaları okur.
- Her tur için şunlar kaydedilir:
  1. Hocanın bulguları
  2. Yapılan düzeltmeler
  3. Düzeltmeyi içeren commit
- Hocanın kullandığı ölçüt, proje yönergesindeki adımlar ve 9 "Proje Çıktısı"dır. Ek ölçütler kod kalitesi, erişilebilirlik ve bilimsel dürüstlüktür.

**Ajana verilen rol (özet):**

> "Bir üniversitede Web Geliştirme ve Yapay Zeka dersini veren, titiz ve deneyimli bir öğretim üyesisin. Öğrencinin teslim ettiği projeyi yönergeye göre incele. Kodu gerçekten oku, iddiaları kontrol et, eksikleri sert ama yapıcı biçimde yaz ve 100 üzerinden not ver."

---

## Tur 1: Not 61 / 100

**Hocanın genel izlenimi (özet):** Teknik düzey dersin üstünde; lint, build ve verify temiz. Ancak teslim şartları (public depo, canlı link) karşılanmamışken belgeler karşılanmış gibi yazıyor. Daha ağır sorun bilimsel: risk skoru mikrofon kazancına modelden daha çok bağlı, eğitim verisinden uzak girdide model sabit ~%88 döndürüyor ve aynı kişinin kayıtları hem eğitimde hem testte bulunduğu için metrikler iyimser.

Hoca, kazanç bağımlılığını kendisi denemiş: aynı sağlıklı ses yalnızca kısılarak verildiğinde skor %23 → %34 → %73 → %95'e çıkıyordu.

### Bulgular ve yapılanlar

| # | Önem | Bulgu | Yapılan | Commit |
| --- | --- | --- | --- | --- |
| 1 | Kritik | Public depo ve canlı link yok; belgeler "yayında" diyor | "Yayında" ifadeleri kaldırıldı, yer tutucular açıkça işaretlendi. Depo ve Vercel yüklemesi öğrenci tarafından yapılacak | belgeler |
| 2 | Kritik | Risk skoru mikrofon kazancının fonksiyonu | Kazanca bağlı `meanIntensity` ve `MFCC_0` modelden çıkarıldı, model 17 özellikle yeniden eğitildi. `verify` artık −12 dB'de skorun değişmediğini test ediyor | `86061b6` |
| 3 | Kritik | Eğitim verisi dışındaki girdide sabit ~%88 | Eğitim aralığı kontrolü: aralık dışı ölçüm "güvenilir değil" olarak işaretleniyor, birleşik skora katılmıyor, sonuç sayfasında uyarı çıkıyor | `86061b6`, `4357ea3` |
| 4 | Kritik | Tarayıcı ölçümleri veri setiyle aynı ölçüde değil; `verify` yalnızca iç tutarlılığı kanıtlıyor; HNR 23 dB'de kesiliyor | HNR tavanı 33 dB'ye çıkarıldı. README'de `verify`'ın neyi kanıtlayıp neyi kanıtlamadığı (Praat ile eşdeğerlik değil) açıkça yazıldı. "Birebir aynı" iddiaları kaldırıldı | `b9e5e40`, belgeler |
| 5 | Önemli | Kişi sızıntısı: aynı kişinin kayıtları eğitim ve testte | 252 kişilik gruplar çıkarıldı; StratifiedGroupKFold, iç içe CV, GridSearchCV. Doğruluk %87 → dürüst **%70,5** | `86061b6` |
| 6 | Önemli | Birleşik skor yanlış güven veriyor | Model ve sezgisel skorlar ayrı rozetlerle gösteriliyor; ağırlık ve eşiklerin tasarım kararı olduğu yazıldı; "sağlıklı aralıkla uyumlu" cümlesi kaldırıldı | `4357ea3` |
| 7 | Önemli | Cinsiyet karıştırıcısı; toplanan cinsiyet kullanılmıyor | Cinsiyet alanı kaldırıldı (veri minimizasyonu); Fo "cinsiyete bağlı, yorumlanmaz" olarak gösteriliyor | `4357ea3` |
| 8 | Önemli | Bozuk LocalStorage beyaz ekrana düşürüyor | Tüm okumalarda şema doğrulama, ErrorBoundary, yazma hatası bildirimi, yedekte geçersiz kayıtları atlama. Tarayıcıda bozuk veriyle elle denendi | `559b246` |
| 9 | Önemli | Belgelerde doğrulanamayan iddialar | Bu belge dolduruldu; Node sürümü, hareket azaltma ve doğrulama iddiaları kanıtla eşleştirildi | belgeler |
| 10 | Önemli | Git pratiği zayıf (3 büyük commit) | Bu turdan itibaren her bulgu grubu ayrı commit. Geçmiş geriye dönük yeniden yazılmadı | tümü |
| 11 | Önemli | Öğrencinin katkısı kanıtlanmamış | Yapay zekayla düzeltilemez: öğrencinin `features.js` ve `model.js` için sözlü savunmaya hazırlanması gerekiyor | — |
| 12 | Önemli | Spiral titremesi nokta sayısına bağlı; girdi türü kaydedilmiyor; kaynak yok | ±60 ms zaman penceresi (60 Hz ↔ 240 Hz farkı < %15, birim testi var); girdi türü kaydediliyor; README'ye kaynaklar eklendi; "ideal spiral" ifadesi düzeltildi | `4a8299b` |
| 13 | Önemli | Hareket azaltma fiilen yok | `MotionConfig` sistem ayarına ve uygulama ayarına bağlandı | `559b246` |
| 14 | Önemli | Modal odak tuzağı yok, ARIA yanlış, kontrast düşük, başlık sabit | Odak tuzağı ve geri verme; `radiogroup` + ok tuşları; 25 yerde kontrast düzeltmesi; rota başına `document.title` | `559b246`, `c7404e4` |
| 15 | Önemli | Birim testi yok, lint göstermelik | Vitest ile 41 test; oxlint'te correctness/suspicious kategorileri ve hooks kuralları açıldı, bulunan uyarılar düzeltildi | `4c12d8f` |
| 16 | Küçük | Mikrofon ve rAF sızıntıları | `try/catch` ile akış kapatılıyor; unmount bayrağı | `c7404e4` |
| 17 | Küçük | Sahte analiz ilerlemesi | Adımlar worker'ın gerçek aşama mesajlarına bağlandı, yapay bekleme kaldırıldı | `c7404e4` |
| 18 | Küçük | Farklı türde oturumlar karşılaştırılıyor | Karşılaştırma ve trend aynı oturum türüyle sınırlandı | `4357ea3` |
| 19 | Küçük | Google Fonts gizlilik iddiasıyla çelişiyor | Yazı tipleri `@fontsource` ile pakete gömüldü; tarayıcıda üçüncü taraf isteği olmadığı doğrulandı | `c7404e4` |
| 20 | Küçük | Ölü kod, büyük bileşenler | `showTips`, onboarding anahtarı ve yanıltıcı yorum kaldırıldı. Büyük bileşenlerin bölünmesi sonraki tura bırakıldı | `559b246` |
| 21 | Küçük | CSV formül enjeksiyonu | RFC 4180 tırnaklama ve `= + - @` önlemi, birim testli | `c7404e4` |
| 22 | Küçük | 18 MB PNG; veri kaynağı eksik | WebP ile 2,6 MB; README'de 754 sütundan 19'unun alındığı yazıldı | `0cf4aa9`, belgeler |

### Bu turda öğrenilenler

- **En büyük ders bulgu 5'ti.** Model ilk sürümde %87 doğruluk gösteriyordu ve kimse sorgulamamıştı. Veri setindeki satırların üçerli gruplar hâlinde aynı kişiye ait olduğu fark edilince, kişi bazlı doğrulamayla gerçek başarının ~%70 olduğu ortaya çıktı. Yüksek bir sayı, doğru bir sayı değildir.
- **Bulgu 2'yi otomatik test yakalayamazdı.** `verify` JS ile Python'un aynı olduğunu kanıtlıyordu, ama ikisi de aynı yanlışı yapıyordu. Hoca soruyu farklı sordu: "Ses kısılınca ne olur?" Bu soru artık `verify`'ın bir parçası.
- Yapay zekanın yazdığı doğrulama araçları, yapay zekanın yazdığı kodun **bilimsel** hatalarını yakalamadı. Alan bilgisi gerektiren sorular insan (ya da farklı rol verilmiş bir ajan) tarafından sorulmalı.

---

## Tur 2: Not 68 / 100 (+7)

**Hocanın genel izlenimi (özet):** Bilimsel düzeltmeler gerçek: hoca eğitim betiğini kendisi çalıştırmış ve depodaki JSON dosyalarını **bayt bayt aynı** üretmiş. Ama tur 1'in son commit'i (`8c0cb0b`) **derlenmiyordu**: belgeleri düzeltirken tek tırnaklı bir dizeye kaçışsız kesme işareti girmiş ve `npm run check` çalıştırılmadan commit atılmış. Ayrıca manşetteki %70,5 doğruluk, herkese "Parkinson" diyen bir modelin alacağı %74,6'nın **altındaydı** ve bu hiçbir yerde söylenmiyordu. Hocanın özeti: "Bilim çok ilerlemiş, mühendislik disiplini geri gitmiş."

### Tur 1 düzeltmelerinin doğrulanması

Hoca 22 maddenin 13'ünü tam, 7'sini kısmi doğruladı, 1'ini doğrulamadı (belgelerdeki bayat sayılar). 1 madde açık kaldı (sözlü savunma). Kısmi kalanlar aşağıdaki yeni bulgularla birlikte ele alındı.

### Yeni bulgular ve yapılanlar

| # | Önem | Bulgu | Yapılan | Commit |
| --- | --- | --- | --- | --- |
| 1 | Kritik | HEAD derlenmiyor (lint ve build kırık) | Dizeler düzeltildi. **Pre-commit kancası** (`.githooks/pre-commit`, her commit'ten önce `npm run check`) ve **GitHub Actions CI** eklendi. Bu turdaki bütün commit'ler kancadan geçerek atıldı | `a0ce856` |
| 2 | Önemli | Doğruluk, çoğunluk taban çizgisinin (%74,6) altında; söylenmiyor | Manşet metrik dengeli doğruluk (%68,1) ve AUC (0,77). Taban çizgisi ve %36 kaçırma oranı README, ana sayfa, Model sayfası ve SSS'de yazılı | `4388f8f`, `5ae6cd5` |
| 3 | Önemli | Düşük/Orta/Yüksek bantları değerlendirilmemiş; gerçek nüfustaki anlamı yok | Bant başına test dağılımı ve %1/%5/%20 yaygınlıkta hasta olma olasılığı tablosu (Model sayfası ve README). Yaygınlık %1 iken "Yüksek" alan 100 kişiden ~5'i hasta | `4388f8f`, `5ae6cd5` |
| 4 | Önemli | Arayüzde eski modele ait metinler ("ses şiddeti en önemli", "HNR ≤ 23 dB", %87'ye göre ayarlı eksen, gürültü düzeyinde önem) | Metinler düzeltildi; CV grafiği dengeli doğruluk ve %50 çizgisiyle; önem AUC tabanlı, belirsiz olanlar gri | `5ae6cd5` |
| 5 | Önemli | YZ belgesinde bayat sayılar + "her sayı karşılaştırıldı" iddiası | Sayılar güncellendi. **`scripts/check-docs.mjs`**: README ve YZ belgesindeki 17 model sayısını `model.json` ile karşılaştırıyor; `npm run check`'in parçası. İlk çalıştırmada README'ye elle yazdığım bant tablosunda 3 yanlış sayı yakaladı | bu commit |
| 6 | Önemli | Fo modelde; cinsiyet karıştırıcısı duruyor | Fo'lu ve Fo'suz model karşılaştırıldı: başarı aynı (%68,6 / %68,7). Fo modelden çıkarıldı; artık perde değişince skor değişmiyor (birim testi var) | `4388f8f` |
| 7 | Önemli | Git: aynı saniyede commit'ler, alakasız değişiklikler, ara commit'lerde kırık durum | Bkz. aşağıdaki not | — |
| 8 | Küçük | Şema doğrulaması aralık ve tür kontrol etmiyor | Aralık, tür ve tür-içerik tutarlılığı kontrolleri; 4 yeni birim testi | `51d54e3` |
| 9 | Küçük | 10 radiogroup'un erişilebilir adı yok | Hepsine `label`; etiket kuralı yeniden açıldı | `b3ceecd` |
| 10 | Küçük | Oturumda model sürümü yok | `model.json`'a sürüm özeti; her ses ölçümüne yazılıyor; eski sürüm skorları trendde ayrılıyor | `4388f8f`, `5ae6cd5` |
| 11 | Küçük | CSP yok, yönerge 6. adımı README'de eksik, "755 kayıtla eğitildi", not taslağı sıfırlanmıyor, öneri metni | Sıkı CSP (yerelde aynı başlıklarla denendi), 6. adım eklendi, diğerleri düzeltildi | `2c85004`, `5ae6cd5` |
| Tablo #15 | — | Model testindeki kazanç testi totolojik | Gerçek bir sentetik sesle 12 dB testi yazıldı. **Test başarısız oldu**: MFCC'lerde sabit log tabanı yüzünden küçük bir kazanç bağımlılığı vardı. Taban göreli yapıldı (JS ve Python) | `4388f8f` |

### Git geçmişi hakkında dürüst not (bulgu 7)

Hoca haklı. Tur 1 düzeltmeleri, iş bittikten sonra birkaç saniye içinde 7 commit'e bölünerek atıldı. `4a8299b` motor testleriyle ilgili olduğu hâlde PNG'leri sildi, bu yüzden üç ara commit'te README kırık görsellere işaret ediyor. Geçmiş yeniden yazılmadı: yeniden yazmak, gerçekte ne olduğunu gizlemek olurdu. Eski PNG'ler bu yüzden geçmişte duruyor (`.git` ~37 MB). Bu turdan itibaren:

- Her commit pre-commit kancasından geçiyor. Bir sınırlama var: kanca çalışma ağacının tamamını denetler, yalnızca o commit'e eklenenleri değil. Ara commit'lerin tek başına derlendiği bu yüzden garanti değildir; CI her push'ta son durumu denetler.
- Konuyla ilgisiz dosyalar ayrı commit'e alınıyor.

### Bu turda öğrenilenler

- **"Düzelttim" demek, düzeltmek değildir.** Tur 1'in son commit'i belgeleri dürüstleştirirken projeyi kırdı. Çözüm iradeye değil otomasyona bırakıldı: kanca ve CI.
- **Yüksek doğruluk sayısı bağlamsız anlamsızdır.** %70 kulağa makul geliyordu; taban çizgisi %74,6'ydı. Dengesiz veride manşet metrik dengeli doğruluk ve AUC olmalı.
- **Bir ölçüt iyileşince başka yer bozulabilir.** Totolojik testi gerçek testle değiştirmek, tur 1'de "düzeltildi" denen kazanç bağımsızlığında kalan küçük bir açığı ortaya çıkardı.
- **Fo'yu çıkarmak bedava çıktı.** Karıştırıcı bir değişkeni modelden çıkarmanın başarıyı düşüreceği varsayılmıştı; ölçünce düşürmediği görüldü. Varsayım yerine ölçüm.

<!-- Sonraki turlar aşağıya eklenir -->
