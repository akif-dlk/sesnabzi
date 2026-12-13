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

## Tur 4: Not 73 / 100 (+2)

**Hocanın genel izlenimi (özet):** Tur 3 düzeltmelerinin çoğu doğru ve kanıtlanabilir; eğitim betiği yine beş JSON'u bayt bayt aynı üretiyor. Notu tutan üç şey: (1) uzak depo ve canlı adres hâlâ yok (tavan 75); (2) pre-commit kancası commit'in içeriğini değil çalışma ağacını denetliyormuş: tur 3'ün 7 commit'inin **6'sı tek başına `npm run check`'ten geçmiyor**; (3) tarayıcıdaki Jitter ölçümü bilinen jitter'lı sentetik seslerde gerçek değerin çok altında kalıyor, tek ölçümün bandının kararsız olduğu da kullanıcıya söylenmiyor.

### Tur 3 düzeltmelerinin doğrulanması

15 iddianın 11'i tam, 4'ü kısmi doğrulandı; yanlış çıkan yok. Kısmi kalanlar: MDC'nin gerekçesiz biçimde birleşik skora uygulanması, "her commit'te otomatik denetlenir" cümlesi, SNR kapısının geri sayımı analize sokması ve "Ne olur?" laboratuvarında aynı kişinin diğer kayıtlarının komşu kalması. Hepsi aşağıda ele alındı.

**Tur 3 tablosuna düzeltme notu:** Satır 7'deki SNR eşikleri (25/20 dB) bu turda 30/25 dB'e çekildi; satır 11'deki "Titrek ses" skoru (79) yeni ölçüm yöntemiyle 90'dır. Nedenleri aşağıda (bulgu 2 ve 5).

### Yeni bulgular ve yapılanlar

| # | Önem | Bulgu | Yapılan | Commit |
| --- | --- | --- | --- | --- |
| 1 | Yüksek | Kanca çalışma ağacını denetliyor; tur 3'ün 6/7 commit'i tek başına kırık | `scripts/check-staged.mjs`: index `git checkout-index` ile geçici klasöre çıkarılıyor, kontroller orada çalışıyor. Bozuk bir dosya yalnızca index'e konarak kancanın commit'i reddettiği denendi; bu turda kanca bir commit'i gerçekten durdurdu (bir JSX dizesindeki kesme işareti). CI push'taki her commit'i ayrı ayrı deniyor. Belgelerdeki güvence cümleleri düzeltildi | `d583d21` |
| 2 | Yüksek | Jitter bilinen jitter'ın ~%32–57'sini ölçüyor | Jitter ve Shimmer artık **döngü döngü** ölçülüyor: her sesli bölümde tepe işaretlenip bir sonraki döngü dalga biçimi eşleştirmesiyle bulunuyor, sonra tepeye kilitleniyor (Praat "local" tanımı). JS ve Python birebir aynı. `tests/cycles.test.js`: kapanma anları bilinen jitter/shimmer ile dizilmiş sentetik seslerde ölçüm gerçeğin ±%20'si içinde. Eski yöntem aynı seslerde Jitter'ın ~%35–65'ini, **Shimmer'ın ~%20'sini** buluyordu (hoca Shimmer'ı doğrulamamıştı) | `0cf9806` |
| 3 | Yüksek | Tek ölçümün bandı kararsız, sonuç sayfası söylemiyor; kişi düzeyi AUC raporlanmamış | Sonuç sayfasında "Tek ölçüm kararlı değildir" notu (78/252 kişi, %31) ve tekrar önerisi. Kişi düzeyi AUC (0,76; tek kayıt 0,75) README ve Model sayfasında; `check-docs` denetliyor. "Orta" bandın bilgi taşımadığı yazılı | `8465626` |
| 4 | Orta | Sesin 30 puanlık eşiği gerekçesiz biçimde birleşik skora uygulanıyor | Birleşik skor değişimi artık renklendirilmiyor ("tekrar ölçüm gürültüsü bilinmiyor"); bantların anlamının yalnızca ses skoru için sınandığı yazılı. Ağırlıkların duyarlılık analizi yapılmadı (açık) | `8465626` |
| 5 | Orta | Geri sayım analize giriyor; sesli/sessiz kapısı yok | Analiz geri sayımdan sonra başlıyor, geri sayım yalnızca SNR için. Otokorelasyonu 0,45'in altındaki çerçeveler perde/HNR'ye girmiyor (JS ve Python). Yeni ölçüm gürültüye daha duyarlı olduğu için eşikler 30/25 dB; `verify`'da "uygulama yolu" satırları (geri sayım öneki + gürültü) | `0cf9806` |
| 6 | Orta | Giriş sayfası grafik kütüphanesini (151 kB gzip) indiriyor | React, recharts'ın parçasına düşüyormuş. `advancedChunks` ile ayrıldı; ilk yükleme ~304 → ~158 kB gzip. `scripts/check-bundle.mjs` bunu her check'te denetliyor | `17e2fa6` |
| 7 | Orta | Gerçek mikrofon yolu (iOS dahil) hiç denenmemiş; AudioContext kullanıcı hareketinin dışında | AudioContext artık tıklamayla aynı eş zamanlı adımda oluşturuluyor. **Gerçek cihaz denemesi yapılmadı** (açık; aşağıya bakın) | `2d5cca5` |
| 8 | Düşük–Orta | "Ne olur?"da aynı kişinin diğer kayıtları komşu (755 kaydın 120'si) | `dataset-rows.json`'a kişi kimliği; tamamlayıcı kişinin bütün kayıtlarını atlıyor. Test 755 kaydın hepsini deniyor | `4ebef96` |
| 9 | Düşük–Orta | Parmak vurma puanı giriş yöntemini yok sayıyor | Klavyede vuruş sayısı skora girmiyor; karşılaştırma yalnızca aynı yöntem ve elle. Eşiklerin veriye dayanmadığı kodda yazılı | `3904d63` |
| 10 | Düşük | `check-docs` tek yönlü; bayat yorumlar (`~7,5 puan`, docstring) | Bayat ifade listesi README ve `src` (yorumlar dahil) içinde taranıyor; `change.js` yorumu ve `make-sample.mjs` docstring'i düzeltildi | `8465626`, `0cf9806` |
| 11 | Düşük | Totolojik/abartılı testler (`MDC > sd`, "mikrofondan uzaklaşma") | Totolojik test kaldırıldı; kazanç testinin adı "dijital ölçekleme" oldu; kısık ses + sabit oda gürültüsü testi eklendi | `8465626`, `76ca975` |
| 12 | Düşük | "30 puana kadar farklı çıkabilir" yanlış (MDC üst sınır değil) | "Farkların %95'i 30 puanın altındadır; daha büyük farklar da görülür" (en büyük fark 86) | `8465626` |
| 13 | Düşük | KVKK aydınlatma metni yok | Ayarlar sayfasında: hangi veri, nerede (şifresiz LocalStorage), ne kadar süre, ortak cihaz riski, nasıl silinir | `76ca975` |

**Hocanın deneyi üzerine bir not (bulgu 2):** Hocanın sentetik sesinde her darbe kendi periyoduyla birlikte uzuyordu ve "gerçek jitter" darbe başlangıçlarından hesaplanıyordu. Gerçek seste ve her jitter ölçerde işaretlenen an glottal kapanmadır; o sinyalde kapanma aralıkları iki komşu periyodun karışımıdır, bu yüzden *doğru* çalışan bir ölçer bile ~%50 bulur. Kalibrasyon testi bu yüzden kapanma anları bağımsız olarak dizilen bir sinyal kullanıyor. Bulgunun özü yine doğruydu: eski yöntem bu doğru kurulmuş sinyalde de Jitter'ı ~%35–65, Shimmer'ı ~%20 ölçüyordu.

**Yan bulgu:** Test ve `verify`'daki sözde rastgele üreteç (LCG), JavaScript'te `seed * 1103515245` 2⁵³'ü aştığı için hassasiyet kaybediyor ve ~10 bin örnekte tekrarlıyordu; "beyaz gürültü" aslında periyodikti. mulberry32 ile değiştirildi; titrek ses demosu yeni üreteçle yeniden sentezlendi (`0cf9806`).

**Bu turun commit'leri** (`d583d21` … bu belge) yeni kancayla, her biri kendi içeriği üzerinde `npm run check`'ten geçerek atıldı. Ayrıca hepsi `git archive` ile tek tek çıkarılıp yeniden denendi:

| Commit | `npm run check` (tek başına) | Test |
| --- | --- | --- |
| `d583d21` kanca | geçti | 57 |
| `17e2fa6` paket bölme | geçti | 57 |
| `0cf9806` döngü bazlı ölçüm | geçti | 65 |
| `2d5cca5` AudioContext | geçti | 65 |
| `8465626` sonuç dürüstlüğü | geçti | 66 |
| `4ebef96` "Ne olur?" kişi sızıntısı | geçti | 68 |
| `3904d63` parmak vurma | geçti | 70 |
| `76ca975` KVKK, testler | geçti | 71 |

Bu belgeyi içeren son commit yalnızca kancayla denetlendi. Commit'lerin çoğu ilgili düzeltme bittiğinde atıldı (20:27–20:42). Son üçü (`4ebef96`, `3904d63`, `76ca975`) model yeniden eğitilirken paralel yürütüldüğü için 21 saniye içinde arka arkaya atıldı; her biri yine kendi içeriği üzerinde denetlendi.

**Açık kalan:**
- Public GitHub deposu ve Vercel canlı adresi (öğrencinin adımları; tavan 75).
- Gerçek cihaz (Android Chrome ve iOS Safari) ile sessiz ve gürültülü ortamda ölçüm tablosu. Bu bir yapay zeka ajanının yapamayacağı, öğrencinin kendi telefonuyla yapması gereken bir adım.
- Döngü bazlı ölçüm yalnızca sentetik seslerle kalibre edildi; gerçek kayıtlarda Praat'a karşı karşılaştırma yapılmadı.
- Birleşik skor ağırlıkları için duyarlılık analizi; cinsiyete göre başarı analizi (orijinal UCI dosyası gerekiyor).

### Bu turda öğrenilenler

- **Kanca neyi denetliyorsa güvence odur.** Çalışma ağacını denetleyen kanca, bölünmüş commit'lerin her birinin sağlam olduğunu göstermiyordu. Şimdi denetlenen şey tam olarak commit'in içeriği.
- **Bir ölçüm aracını bilinen girdiyle sınamadan ona güvenme.** JS ile Python'un birebir aynı sonucu vermesi, ölçümün *doğru* olduğunu değil, iki kopyanın aynı olduğunu gösteriyordu. Doğruluk ancak gerçek değeri bilinen bir sinyalle ölçülebildi; aynı deney Shimmer'daki daha büyük hatayı da ortaya çıkardı.
- **Kalibrasyon sinyalinin kendisi de sınanmalı.** Hocanın sentetik sesindeki "gerçek değer" tanımı ölçülen büyüklükle aynı değildi; düzeltilmeden kurulan bir kalibrasyon yanlış bir düzeltmeye götürürdü.
- **Test aracının rastgeleliği bile yanıltabilir.** JavaScript'te büyük tamsayı çarpımı sessizce hassasiyet kaybediyor.

## Tur 5: Not 75 / 100 (+2, tavan)

**Hocanın genel izlenimi (özet):** "Dört turun en sağlam turu." Not, teslim şartları yüzünden tavanda: uzak depo yok, README'de `CANLI_ADRES` ve `KULLANICI_ADI` yer tutucuları duruyor. İçerik tek başına ~78 değerinde. Kancanın gerçekten index'i denetlediğini hoca iki deneyle kendisi doğruladı (bozuk içerik yalnızca index'te → EXIT 1). İki yüksek önemli bulgu: kırpılmış ses "güvenilir" sayılıyor, ve tur 4'teki ölçüm yöntemi değişikliğinden önceki kayıtlar yenileriyle aynı geçmişte karışıyor.

### Tur 4 iddialarının doğrulanması

13 iddianın 11'i tam, 1'i kısmi (AudioContext: kod doğru, gerçek iOS cihazında denenmedi) doğrulandı; yanlış çıkan yok. Döngü bazlı ölçümün uygulaması tam doğrulandı, ama "±%20" iddiası yalnızca test sinyaline özgü çıktı (bulgu 3). Hoca, tur 4'teki kalibrasyon sinyali itirazının doğru olduğunu yazdı.

**Tur 4 metnine düzeltme notu:** Tur 4 tablosundaki "sentetik seslerde ±%20" yalnızca geniş formantlı sinyal için geçerli; gerçekçi formantlarda ×0,9–1,4 (aşağıda bulgu 3).

### Yeni bulgular ve yapılanlar

| # | Önem | Bulgu | Yapılan | Commit |
| --- | --- | --- | --- | --- |
| 1 | Yüksek | Kırpılmış seste Shimmer 0 ölçülüyor, sonuç yine "güvenilir"; 0,3 sn'lik kayıt da skor alıyor | `voiceReliability`: SNR < 25 dB, kırpık örnek > %0,5 ya da < 100 ses döngüsü → skora katılmaz, sonuç sayfası nedeni yazar. Test: kırpılmış sentetik seste Shimmer'ın çöktüğü ve kapının reddettiği; 0,4 sn'lik ses. **Yapılmadı:** kırpılmış döngüleri genlik dizisinden çıkarmak, tepeden tepeye Shimmer | `221ee9b` |
| 2 | Yüksek | Eski yöntemle alınmış kayıtlar trendde ve karşılaştırmada yenileriyle karışıyor (aynı ses 75 → 90) | `FEATURE_VERSION` kayda yazılıyor (şema doğrulamalı); karşılaştırma, trend (Fo/Jitter/HNR dahil) ve geçmiş ortalaması model + yöntem sürümü aynı olanlarla sınırlı; eski kayıtta not. Test: farklı yöntem sürümünde `comparablePair` ses alanını `null` döndürür | `221ee9b`, `e94c633` |
| 3 | Orta | "±%20" yalnızca geniş formantlı test sinyaline özgü | Gerçekçi bant genişlikli (F1 80 Hz) üç formantla 100–250 Hz taraması: Jitter ve Shimmer ×0,9–1,4, en kötüsü ~160 Hz. README, `docs/MODEL.md` ve Model sayfası bunu yazıyor; test belgelenen aralığı izliyor. **Yapılmadı:** Praat (parselmouth) karşılaştırması | `0b360cc` |
| 4 | Orta | Radarın Fo ekseni cinsiyete bağlı perdeyi "Parkinson yönü" diye çiziyor | Radar yalnızca modele giren ölçümleri çiziyor | `e94c633` |
| 5 | Orta | Ses testinde odak gövdeye düşüyor; aşamalar duyurulmuyor; rota değişiminde odak taşınmıyor | Rota değişiminde odak yeni sayfanın `h1`'ine; ses hazır olunca "Analiz Et" düğmesine; geri sayım/kayıt/analiz adımları `role="status"` bölgesinde; spiral sayfasında klavye alternatifi olmadığı söyleniyor. `screenshots.mjs` odağı başsız Chrome'da denetliyor (✔) | `688fd27` |
| 6 | Orta | 25–30 dB'de skor ~6–14 puan şişiyor ama uyarı "bir miktar" diyor; dosyada gürültü ölçülemezse sessiz | Uyarı ve sonuç sayfası etkiyi sayıyla yazıyor; SNR ölçülemeyen dosyada not. `verify`'a 50 Hz uğultu + kırmızı gürültü satırı: aynı SNR'de skor neredeyse değişmiyor (25 dB'de 8,7 → 9,9) | `ef9a12e` |
| 7 | Orta | Oktav/diplofoni kenar durumları; 350 Hz üstü sessizce yarıya iniyor; 70 Hz altı genel hata | Perde aralığı 60–500 Hz; T/2 tepesi T'dekinin %90'ını aşarsa T/2 seçiliyor (JS = Python). 65/100/220/400/480 Hz doğru ölçülüyor (test). Perde izindeki oktav sıçraması oranı kaydediliyor; > %10 ise, perde > 300 Hz ya da < 75 Hz ise sonuçta not. **Kısmi:** güçlü diplofoni (dönüşümlü genlik %60) işaretleniyor, ama %20–40'lık dönüşümlü genlikte Jitter yine şişik ve uyarısız | `e94c633` |
| 8 | Düşük–Orta | Büyük dosya baştan sona işlenip sonra 15 sn'ye kesiliyor | Yalnızca ilk 15 sn monoya indirilip yeniden örnekleniyor; boyut sınırı 25 → 10 MB (decodeAudioData dosyanın tamamını çözdüğü için) | `3cd12c3` |
| 9 | Düşük | Anket maddelerinin dayanağı belirsiz | Her maddeye kaynak (UK Beyin Bankası ve MDS tanı ölçütleri, MDS-UPDRS Bölüm II, MDS prodromal ölçütleri); anket sonucunda kaynak/ağırlık tablosu; ağırlıkların gerekçesi ve doğrulanmamış tasarım kararı olduğu yazıyor. Ağırlıklar değişmedi (özgül olmayanlar zaten 1) | `90d7ad7` |
| 10 | Düşük | README çok uzun (3836 sözcük) | Model, bantlar, tekrar ölçüm, doğrulama ve ölçüm sınırlılıkları `docs/MODEL.md`'de; README 2803 sözcük. **Önerilen ~1200'e inilmedi:** yönergenin istediği bölümler (özellikler, kurulum, yapı, yönergeye uygunluk) README'de kalıyor. `check-docs` MODEL.md'yi de denetliyor | `3cb838f` |
| 11 | Düşük | CI'ın commit döngüsü ilk push'ta çalışmıyor; `package-lock` değişince `npm ci` yinelenmiyor | İlk push'ta tüm geçmiş denetleniyor; lockfile değişen commit'te `npm ci`; `check` betiği olmayan iskelet commit'leri açıkça atlanıyor. **Henüz GitHub'da çalıştırılmadı** (uzak depo yok) | `36fed8f` |
| 12 | Düşük | `check-bundle` sığ; `advancedChunks` kullanımdan kalkmış | Giriş betiği + Home parçasının statik import kapanışı dolaşılıyor; grafik parçası kapanışta olmamalı, toplam ≤ 180 kB gzip (şu an 168 kB). Home'a grafik importu eklenince ✗ verdiği denendi. `codeSplitting`'e geçildi, uyarı yok | `36fed8f` |
| 13 | Düşük | Testler yalnızca yön sınıyor; kenar durumlar test edilmiyor; mulberry32 altı kopya | Uzaklık testine sayısal sınır (12 dB'de 9,5 → 16,9; artış 2–25 puan aralığında olmalı); kırpılma, kısa kayıt, oktav, perde aralığı, diplofoni ve gerçekçi formant testleri; ortak `tests/helpers/rng.js` ve `synth.js`. (Commit mesajlarında bu bulgu yanlışlıkla "bulgu 12" diye anılıyor) | `221ee9b`, `e94c633`, `0b360cc`, `fa79882` |

**Bu turun kendi hatası:** `221ee9b`'de `History.jsx`'ten `MODEL` importu kaldırıldı ama bir kullanım kaldı; Geçmiş sayfası çalışma anında çöküyordu. Lint ve testler geçti; hatayı ekran görüntüsü duman testi yakaladı. Düzeltme ve `eslint/no-undef` kuralı ayrı bir commit'te (`af865d0`). Yani `221ee9b` tek başına `npm run check`'ten geçiyor ama Geçmiş sayfası o commit'te kırık.

**Bu turun commit'leri** her biri kendi içeriği üzerinde kancadan geçerek atıldı ve sonra `git archive` ile tek tek çıkarılıp yeniden denendi:

| Commit | `npm run check` (tek başına) | Test |
| --- | --- | --- |
| `221ee9b` kırpılma/kısa kayıt kapısı, ölçüm sürümü | geçti (Geçmiş sayfası çalışma anında kırık, yukarıda) | 77 |
| `e94c633` perde aralığı, oktav, radar | geçti | 83 |
| `ef9a12e` gürültü uyarısı, uğultu satırı | geçti | 83 |
| `af865d0` Geçmiş sayfası düzeltmesi, `no-undef` | geçti | 83 |
| `688fd27` erişilebilirlik | geçti | 83 |
| `0b360cc` kalibrasyon iddiası | geçti | 88 |
| `3cd12c3` dosya yükleme sınırı | geçti | 88 |
| `90d7ad7` anket kaynakları | geçti | 88 |
| `3cb838f` README → docs/MODEL.md | geçti | 88 |
| `36fed8f` CI, check-bundle, codeSplitting | geçti | 88 |
| `fa79882` uzaklık testi sınırı | geçti | 88 |

Bu belgeyi içeren son commit yalnızca kancayla denetlendi. Ekran görüntüleri yeniden üretildi: 14 sayfa hatasız, mobilde yatay taşma yok, odak denetimi ✔.

**Açık kalan:**
- Public GitHub deposu, Vercel canlı adresi, README yer tutucuları ve yeşil bir CI çalışması (öğrencinin adımları; tavan 75).
- Gerçek cihaz (Android Chrome ve iOS Safari) tablosu, sessiz ve gürültülü ortamda.
- Praat (parselmouth) ile aynı sinyallerde ve birkaç gerçek kayıtta karşılaştırma.
- Kırpılmış döngüleri genlik dizisinden çıkarmak; orta düzey diplofonide Jitter şişmesi.
- Klavyeyle baştan sona akışın videosu (hoca istedi); odak başsız Chrome'da otomatik denetleniyor ama video çekilmedi.

### Bu turda öğrenilenler

- **"Aralık içinde" demek "doğru ölçülmüş" demek değildir.** Kırpılmış seste Shimmer 0 çıkıyordu ve 0 eğitim aralığının payı içinde kaldığı için hiçbir kapıya takılmıyordu. Kalite kapısı ölçümün kendisine değil, ölçümü bozan koşula (kırpılma, süre) bakmalı.
- **Model sürümü yetmez; girdiyi üreten kodun da sürümü olmalı.** Model aynı kaldığı için eski ve yeni ölçümler "karşılaştırılabilir" sayılıyordu.
- **Kalibrasyon sinyali gerçekçi değilse sonucu da genellenemez.** Geniş formantlar döngüler arası örtüşmeyi gizliyordu; gerçekçi bant genişliğinde hata perdeye bağlı çıktı.
- **Bir importu kaldırmak bile çalışma anında sayfa çökertebilir.** Lint `no-undef` kapalıydı; testler o sayfayı çizmiyordu. Asıl güvenceyi tarayıcıda sayfayı gerçekten açan duman testi verdi.
- **Test ortamının kendisi yanıltabilir.** Uygulama içi tarayıcı panelinde animasyon kareleri çalışmadığı için odak denetimi orada başarısız görünüyordu; aynı denetim başsız Chrome'da geçti.

<!-- Sonraki turlar aşağıya eklenir -->
