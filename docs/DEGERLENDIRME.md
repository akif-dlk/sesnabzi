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
| 6 | Önemli | Fo modelde; cinsiyet karıştırıcısı duruyor | Fo'lu ve Fo'suz model karşılaştırıldı: başarı aynı (%68,6 / %68,7). Fo modelden çıkarıldı; artık perde değişince skor değişmiyor (birim testi var). **Tur 3 düzeltmesi:** bu iddia yanlıştı, test totolojikti (bkz. tur 3, bulgu 2) | `4388f8f` |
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

---

## Tur 3: Not 71 / 100 (+3)

**Hocanın genel izlenimi (özet):** Mühendislik disiplini bu kez gerçekten düzelmiş: hoca tur 2'nin 7 commit'ini tek tek çıkarıp denemiş, hepsi `npm run check`'ten geçiyor. Eğitim betiğini deponun bir kopyasında yeniden çalıştırmış, beş JSON dosyası bayt bayt aynı. Notu tutan üç şey: (1) uzak depo ve canlı adres yok, bu ikisi olmadan not 75'i geçemez; (2) ses sonucundaki bir rozet kullanıcıya doğrudan yanlış bilgi veriyor; (3) tur 2 iddialarından ikisi abartılı ("perde değişince skor değişmiyor", "belgelerdeki her sayı karşılaştırıldı"). Hocanın özeti: kalan sorunlar artık "neyi ölçtüğünü bilmek" düzeyinde.

### Tur 2 düzeltmelerinin doğrulanması

12 iddianın 6'sı tam, 6'sı kısmi doğrulandı. Kısmi kalanlar (bant tablosunun dayanağı, bayat sayılar, Fo iddiası, git zamanlaması, iç içe şema alanları, model sürümü ayrımının yarım kalması) aşağıdaki yeni bulgularla ele alındı.

### Yeni bulgular ve yapılanlar

| # | Önem | Bulgu | Yapılan | Commit |
| --- | --- | --- | --- | --- |
| 1 | Kritik | Rozet her grubun kendi std'sine bölüyor; uygulamanın kendi "Temiz ses" örneği Jitter'da "Parkinson ortalamasına daha yakın" çıkıyor | Kural saf fonksiyona taşındı ve yalnızca sıralamaya bakıyor (sağlıklı tarafında / arada / Parkinson düzeyinde). Sorunu yakalayan değerle birim testi | `90332a5` |
| 2 | Önemli | "Perde değişince skor değişmiyor" yanlış: sesin perdesi düşünce skor 7,9'dan 27,6'ya çıkıyor; test totolojik | İddia geri çekildi, README'de ölçülen etki yazılı. Totolojik test kaldırıldı; `verify` perde duyarlılık tablosu basıyor. Projedeki CSV'de cinsiyet sütunu olmadığı için cinsiyete göre başarı **raporlanamadı**; bu bir sonraki adım olarak yazıldı | `cf8ddd8`, bu commit |
| 3 | Önemli | Bant tablosu tek şanslı test katından (13 sağlıklı kişi) | Bantlar iç içe CV'nin kat dışı tahminlerinden (755 kayıt, 64 sağlıklı kişi), kişi düzeyinde bootstrap ile %95 güven aralığı. "Yüksek" bandın olabilirlik oranı 5,6'dan **2,46 (1,76–3,94)**'e düştü: yaygınlık %1 iken "Yüksek" alan 100 kişiden ~2'si hasta (önce ~5 deniyordu) | `cf8ddd8` |
| 4 | Önemli | Tekrar ölçüm gürültüsü değişim oklarından büyük | Kat dışı skorlarla ölçüldü: kişi içi SD **10,9 puan**, MDC95 **30 puan** (hocanın tek test katındaki tahmini 21'di; tüm veriyle daha büyük çıktı). Bu eşiğin altındaki farklar gri "ölçüm gürültüsü içinde" | `cf8ddd8`, `121e758` |
| 5 | Önemli | Model sürümü ayrımı yalnızca ses serisinde | Birleşik skor, sonuç sayfasındaki fark ve geçmiş KPI'ı da sürüm uyumlu; birim testi | `121e758` |
| 6 | Önemli | Bayat sayılar (41 test, 0,003 farkı, docstring) ve "her sayı karşılaştırıldı" | Otomatik denetlenmeyen sayılar belgelerden çıkarıldı, genel iddia "model metrikleri otomatik denetlenir" diye daraltıldı. `check-docs` bant tablosu ve tekrar ölçüm sayılarını da denetliyor; README'ye elle yazdığım tabloda iki yuvarlama farkını yakaladı | bu commit |
| 7 | Önemli | Ortam gürültüsü skoru yükseltiyor, sonuç "güvenilir" sayılıyor | Geri sayım sırasındaki sessizlikten SNR ölçülüyor: 25 dB altında uyarı, 20 dB altında ses ölçümü skora katılmıyor. Eşikler `verify`'daki gürültü tablosuna dayanıyor | `3bf221e` |
| 8 | Küçük | Kazanç testinin sinyali eğitim aralığı dışında | Test uygulamanın iki örnek sesiyle, `reliable === true` koşuluyla | `cf8ddd8` |
| 9 | Küçük | İç içe alanlar doğrulanmıyor, sonuç sayfası çöküyor | MFCC uzunluğu, outOfRange ve contour öğeleri denetleniyor; birim testleri | `50b99fc` |
| 10 | Küçük | "Ne olur?" laboratuvarı Fo ve ses şiddetini arka kapıdan kullanıyor; kaydın kendisi komşu oluyor | Komşuluk yalnızca görünen özelliklerle, kaydın kendisi hariç; "eğitim verisinden" rozeti | `046cbfc` |
| 11 | Küçük | "Titrek ses" demosu her zaman "güvenilir değil" | Yeniden sentezlendi (`scripts/make-sample.mjs`): aralık içinde, skor 79. `verify` iki örneğin de aralıkta olmasını şart koşuyor | `cf8ddd8` |
| 12 | Küçük | `verify`'da "PY" sütunu aslında JS; tarayıcı çözme yolu kapsam dışı | Etiket düzeltildi; kapsam dışı olduğu betikte ve README'de yazılı | `cf8ddd8` |
| 13 | Küçük | "Genel yetişkin nüfusta %1" kaba | Yaşa göre değerler ve kaynak (Pringsheim ve ark., 2014) | `cf8ddd8` |
| 14 | Küçük | Trend ipucu skoru "olasılık" diye anlatıyor | "Ses skoru (0–100), hastalık olasılığı değildir" | `121e758` |
| 15 | Küçük | CSP'de gereksiz `script-src blob:` | Worklet ayrı dosyada; `blob:` kaldırıldı ve tarayıcıda Blob betiğinin engellendiği doğrulandı | `3bf221e` |

**Açık kalan:** Teslimin iki çıktısı (public GitHub deposu ve Vercel canlı adresi) öğrencinin yapacağı adımlardır; bu belge onları yapılmış gibi göstermez. Cinsiyete göre başarı analizi için orijinal UCI dosyası gerekiyor.

### Bu turda öğrenilenler

- **Bir testin değeri, onu başarısız kılabilecek bir girdiye bağlıdır.** Fo testi modelin okumadığı bir alanı değiştiriyordu; her koşulda geçerdi. Gerçek sinyalle yapılan deney perde etkisinin sürdüğünü gösterdi.
- **Tek kat yetmez.** Bant tablosu ve "kişi düzeyinde AUC" gibi sayılar tek bir şanslı katta iyimser çıkmıştı. Kat dışı tahminlerle tüm veri kullanılınca hem bantların ayırt ediciliği düştü hem de tekrar ölçüm gürültüsü büyüdü. Eleştirmenin tahmini bile (MDC 21) tüm veriyle bakınca iyimser kaldı (30).
- **Kullanıcıya dönük her yorum test edilmeli.** En kritik hata modelde değil, bir rozetin 6 satırlık hesabındaydı ve hiçbir test onu görmüyordu.
- **Belgedeki sayı ya otomatik denetlenmeli ya da hiç yazılmamalı.** Elle güncellenen sayılar iki turdur bayatlıyor.

<!-- Sonraki turlar aşağıya eklenir -->
