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

<!-- Sonraki turlar aşağıya eklenir -->
