# SesNabzı: model, doğrulama ve ölçüm ayrıntıları

Bu belge README'den ayrıldı (tur 5, bulgu 10): README kurulum ve genel bakış için kısa tutuldu, modelin sayıları,
skor bantları, tekrar ölçüm gürültüsü ve ölçümün sınırlılıkları burada. Sayılar `src/data/model.json` ile
`npm run check-docs` tarafından otomatik karşılaştırılır.

## Model ve veri

| | |
| --- | --- |
| **Veri seti** | Sakar ve ark. (2019) Parkinson ses veri seti, UCI ML Repository (İstanbul Üniversitesi Cerrahpaşa). 252 kişi × 3 kayıt = 756 satır; projede kullanılan CSV'de 755 satır (563 Parkinson, 192 sağlıklı) |
| **Veri kaynağı notu** | Orijinal veri setinde 754 ses özelliği vardır. Bu projede, ders kapsamındaki Python çalışmasında seçilen **19 sütun** Türkçe adlarla (`scripts/data/parkinsons_ses_verisi.csv`) kullanılır |
| **Modele giren özellikler** | `Jitter`, `Shimmer`, `HNR`, `NHR`, `MFCC_1` … `MFCC_12` (16). **Bilerek çıkarılanlar:** `meanIntensity` ve `MFCC_0` mikrofon kazancıyla değişir (aynı ses farklı cihazda farklı skor alırdı); `Fo_Hz` (temel frekans) cinsiyete bağlıdır. Fo'suz model kişi bazlı CV'de Fo'lu modelle aynı başarıyı veriyor (dengeli doğruluk %68,7'ye karşı %68,6; iç içe olmayan karşılaştırma, ayarlar Fo'suz sette seçildi). Fo'yu çıkarmak perde etkisini **yok etmedi**: MFCC'ler formant bilgisi taşır, bkz. [Ölçüm sınırlılıkları](#ölçüm-sınırlılıkları) |
| **Model** | `StandardScaler` + `SVC(kernel="rbf", C=0.3, γ=0.01, class_weight="balanced", probability=True)`; C ve γ kişi gruplu iç çapraz doğrulamayla (GridSearchCV, ROC AUC) seçildi |
| **Bölme** | **Kişi bazlı**: aynı kişinin üç kaydı hep aynı tarafta (StratifiedGroupKFold). Eğitim 602 kayıt / 201 kişi, test 153 kayıt / 51 kişi |
| **Kişi bazlı iç içe 5 katlı CV** | **dengeli doğruluk %68,1 ± %4,6**, **AUC 0,77 ± 0,06**, ham doğruluk %69,9 ± %3,2: yeni bir kişide beklenen başarı budur |
| **Taban çizgisi** | Herkese "Parkinson" diyen model: ham doğruluk **%74,6**, dengeli doğruluk %50, AUC 0,50. Ham doğruluk bu yüzden manşet metrik değildir |
| **Ayrılmış test kümesi** | dengeli doğruluk %74,3, AUC 0,84, ham doğruluk %69,3 (tek bir bölme olduğu için CV'den daha iyimser) |
| **Duyarlılık / özgüllük (test)** | %64,0 (73/114) / %84,6 (33/39): Parkinson kayıtlarının %36'sı kaçırıldı |
| **Karşılaştırma** | Satır bazlı (sızıntılı) bölmeyle aynı model %72,3 ham doğruluk görünür. İlk sürümde raporlanan %87'lik doğruluk, aynı kişinin kayıtlarının hem eğitimde hem testte bulunmasından kaynaklanan **iyimser bir tahmindi** ve düzeltildi |

## Skor bantları ne anlama geliyor?

Uygulama ses skorunu Düşük (< 35), Orta (35–59) ve Yüksek (≥ 60) olarak gösterir. Tablo, iç içe kişi bazlı çapraz doğrulamanın **kat dışı tahminlerinden** hesaplandı: 755 kaydın her biri, kendi konuşmacısını hiç görmemiş bir modelle puanlandı. (Önceki sürüm tek test katını kullanıyordu; o katta yalnızca 13 sağlıklı kişi vardı ve kat, CV ortalamasından şanslı çıkmıştı.) Parantez içindeki aralıklar kişi düzeyinde bootstrap (2000 tekrar) ile %95 güven aralığıdır.

| Bant | Sağlıklı kayıt (kişi) | Parkinson kayıt | Olabilirlik oranı | Yaygınlık %1 iken hasta olma olasılığı | Yaygınlık %20 iken |
| --- | ---: | ---: | ---: | ---: | ---: |
| Düşük | 96 (40) | 88 | 0,31 (0,22–0,45) | %0,3 (0,2–0,4) | %7,3 (5,2–10,0) |
| Orta | 47 (28) | 121 | 0,88 (0,61–1,36) | %0,9 (0,6–1,4) | %18,0 (13,3–25,3) |
| Yüksek | 49 (25) | 354 | 2,46 (1,76–3,94) | %2,4 (1,7–3,8) | %38,1 (30,5–49,6) |

- "Düşük" banttaki 184 kayıttan 88'i Parkinson grubundandı: **düşük sonuç hastalığı dışlamaz.**
- Parkinson yaygınlığı 60–69 yaşta yaklaşık %0,4, 70–79 yaşta yaklaşık %1,1'dir (Pringsheim ve ark., 2014); daha genç yetişkinlerde çok daha düşüktür. Yaygınlık %1 iken "Yüksek" sonuç alan 100 kişiden yalnızca **yaklaşık 2'si** gerçekten hastadır. Belirtileri olup hekime başvuran kişilerde yaygınlık daha yüksektir.
- Veri setinde yalnızca 64 sağlıklı kişi var; aralıklar bu yüzden geniştir. Hesap (sonsal odds = LR × önsel odds) modelin yeni cihazlarda da bu veri setindeki kadar iyi çalıştığını varsayar; bu iyimser bir varsayımdır. Aynı tablo uygulamanın Model sayfasında `model.json`'dan canlı olarak üretilir.

## Tekrar ölçüm gürültüsü

Veri setinde her kişinin aynı oturumda alınmış 3 kaydı var. Kat dışı skorlarda **kişi içi standart sapma 10,9 puan**; 252 kişiden 78'inde üç kayıt farklı bantlara düşüyor. İki ölçüm arasındaki farkın %95 güvenle gerçek bir değişim sayılması için en az **30 puan** (MDC95 = 1,96·√2·SD) olması gerekir. Bu bir üst sınır değildir: aynı kişinin kayıtları arasında 86 puana kadar fark görüldü. Sonuç sayfası ve geçmiş paneli bu eşiğin altındaki farkları renkli ok yerine gri "ölçüm gürültüsü içinde" diye gösterir; sonuç sayfası ayrıca tek ölçümün bandının kararsız olduğunu söyler. Üç kaydın skor ortalaması alınınca kişi düzeyinde AUC 0,76 (tek kayıtta 0,75): tekrar, ayırt ediciliği pek artırmaz ama sonucu kararlı hâle getirir. "Orta" bandın olabilirlik oranının güven aralığı 1'i kapsıyor (0,61–1,36): Orta sonuç, hasta ya da sağlıklı olma yönünde **bilgi taşımaz**. Ev mikrofonunda gürültü daha da büyük olacaktır; eşik bir alt sınırdır. Sezgisel testlerin ve onları içeren birleşik skorun tekrar ölçüm gürültüsü bilinmediği için onların farkı hiç renklendirilmez (tur 4'e kadar sesin 30 puanlık eşiği gerekçesiz biçimde birleşik skora da uygulanıyordu).

**Olasılık ve önsel düzeltme.** Veri setinde Parkinson oranı %74,6'dır; gerçek hayatta tarama yapan kişilerde bu oran çok daha düşüktür. Gösterilen risk, modelin ham olasılığından veri setinin önsel log-oddsunun (ln(0,746/0,254) ≈ 1,08) çıkarılmasıyla hesaplanır (Saerens ve ark., 2002). Böylece "dengeli" bir önsel varsayılır; ham olasılık da sonuç sayfasında saklanır.

**Eğitim aralığı kontrolü.** Bir ölçüm, eğitim verisindeki [min, max] aralığının aralık genişliğinin %10'undan daha fazla dışına çıkarsa sonuç "güvenilir değil" olarak işaretlenir ve birleşik skora katılmaz (ör. gürültülü ortam, fısıltı, yanlış ses).

**Tarayıcıya aktarım.** `scripts/train_model.py`; ölçekleyicinin ortalama ve standart sapmalarını, 480 destek vektörünü, ikili katsayıları (αᵢ), kesişim değerini (b), RBF γ parametresini ve Platt ölçekleme katsayılarını (A, B) JSON'a yazar. `src/lib/model.js` karar fonksiyonunu doğrudan hesaplar:

```
f(x) = Σ αᵢ · exp(−γ‖svᵢ − z‖²) + b        z = (x − μ) / σ
P(Parkinson) = 1 / (1 + exp(A·f − B))
```

**Doğrulama.** `npm run verify` şunları kontrol eder:

- 153 test örneğinde JS karar fonksiyonu scikit-learn ile en fazla 2×10⁻⁶ farklı ve sınıf tahminleri %100 aynı.
- Olasılıklarda en fazla 0,005'lik fark kalır: libsvm iki sınıflı olasılığı kapalı Platt formülü yerine yinelemeli bir yöntemle (pairwise coupling) hesaplar.
- İki örnek ses dosyasında 19 ölçüm, projenin **kendi Python uygulamasıyla** (`train_model.py` içindeki referans kod) 10⁻⁶ hassasiyetle aynı. Bu, JS'nin Python koduyla tutarlı olduğunu gösterir; Praat gibi klinik bir yazılımla birebir aynı olduğunu **göstermez** (veri setindeki ölçümler Praat ile alınmıştır).
- İki örnek sesin ölçümleri eğitim aralığında ve ses −12 dB kısıldığında skor değişmiyor (kazanç bağımsızlığı).
- Bilgi amaçlı iki duyarlılık tablosu basılır: sesin perdesi kaydırılınca ve ortama gürültü eklenince skorun nasıl değiştiği (bkz. [Ölçüm sınırlılıkları](#ölçüm-sınırlılıkları)).
- Kapsam dışı: tarayıcının çözme ve yeniden örnekleme adımı. Uygulamada aynı örneğin değerleri bu yüzden küçük farklılık gösterebilir (HNR'de ~0,1 dB).

`npm test` ayrıca skorlama, değişim eşiği, LocalStorage şema doğrulaması, CSV güvenliği, kayıt gürültüsü ölçümü, spiral/vurma ölçümleri ve model davranışı için birim testleri çalıştırır.

Ayrıntılar ve grafikler uygulamadaki **Model ve Veri** sayfasındadır.

## Ölçüm sınırlılıkları

- **Perde ve cinsiyet.** Temel frekans (Fo) cinsiyete güçlü biçimde bağlıdır; bu yüzden modelden çıkarıldı. Ancak bu, perde etkisini yok etmedi: aynı sesin perdesi ve formantları birlikte düşürüldüğünde skor artıyor (`npm run verify`: sağlıklı örnek 210 Hz'te 8,7, 189 Hz'te 13,2, 158 Hz'te 33,4, 126 Hz'te 32,4). MFCC'ler ses yolunun uzunluğunu, dolayısıyla cinsiyeti de yansıtır. **Kalın sesli kişiler (çoğunlukla erkekler) daha yüksek skor alabilir.** Projede kullanılan CSV'de cinsiyet sütunu yok; modelin kadın ve erkeklerde eşit çalıştığı **doğrulanmamıştır**. Orijinal UCI dosyasındaki cinsiyet bilgisiyle cinsiyete göre başarı ve eşik incelemesi bir sonraki adımdır.
- **Ölçüm yöntemi.** Jitter ve Shimmer döngü döngü ölçülür: her sesli bölümde ses dalgasının tepeleri işaretlenir (bir sonraki döngünün yeri dalga biçimi eşleştirmesiyle bulunur, sonra tepeye kilitlenir) ve ardışık periyotların/genliklerin farkı alınır. Bu, veri setindeki Praat "local jitter/shimmer" tanımına yakındır. Bilinen jitter ve shimmer ile üretilmiş sentetik seslerde: geniş bant genişlikli iki formantla ölçüm gerçek değerin ±%20'si içindedir; gerçekçi bant genişlikli üç formantla (F1 700 Hz/80 Hz, F2 1200/90, F3 2600/120) hata perdeye bağlıdır: Jitter ×0,9–1,4, Shimmer ×0,9–1,4; en kötüsü ~160 Hz'de, harmoniklerden biri F1'e denk geldiğinde (`tests/cycles.test.js`). Yani skor bazı perdelerde "Parkinson" tarafına kayabilir. Tur 4'e kadar kullanılan pencere tabanlı yöntem aynı seslerde Jitter'ın ~%35–65'ini, Shimmer'ın ~%20'sini buluyordu; yani skor sistematik olarak "sağlıklı" tarafa kayıyordu. Periyodikliği düşük (gürültü, nefes) çerçeveler sesli/sessiz kapısıyla ölçümden çıkarılır. Yine de Praat ile birebir aynı değildir ve gerçek kayıtlarla Praat'a karşı kalibre edilmemiştir.
- **Ortam gürültüsü.** Gürültü, tepe konumlarını ve genliklerini oynattığı için Jitter ve Shimmer'ı büyütür ve skoru yükseltir (`npm run verify`: sinyal/gürültü 30 dB'de 8,7 → 14,4, 25 dB'de 22,8, 20 dB'de 41,0). Mikrofon kaydında geri sayım sırasındaki sessizlikten gürültü ölçülür; analiz geri sayımdan sonraki bölüme yapılır. 30 dB altında uyarı verilir (skorun ne kadar yükselebileceği sayıyla), 25 dB altında ölçüm skora katılmaz. Eşikler beyaz gürültüyle (en kötü durum) seçildi: alçak frekanslı uğultuda (50 Hz şebeke + harmonikler + kırmızı gürültü) aynı SNR'de skor neredeyse değişmiyor (25 dB'de 8,7 → 9,9), çünkü uğultu döngü tepelerini pek oynatmıyor. Yüklenen dosyalarda sessiz bölüm yoksa gürültü ölçülemez; sonuç sayfası bunu not olarak yazar.

## Tüm sınırlılıklar

- **Orta düzey başarı.** Yeni kişilerde %68 dengeli doğruluk; Parkinson kayıtlarının üçte biri kaçırılır. Düşük bir sonuç hastalık olmadığını, yüksek bir sonuç hastalık olduğunu göstermez.
- **Cihaz farkı.** Veri seti klinik ortamda profesyonel mikrofonla toplanmış ve Praat ile ölçülmüştür. Kazanca bağlı iki özellik çıkarıldı, ancak telefon mikrofonlarının frekans yanıtı MFCC'leri yine de etkileyebilir. Modelin tüketici cihazlarında doğrulaması **yapılmamıştır**.
- **Tek dil, tek merkez.** Kayıtlar tek bir merkezden, Türkçe konuşan katılımcılardan alınmıştır; başka popülasyonlara genellenebilirliği bilinmiyor.
- **Perde ve cinsiyet.** Fo modelden çıkarıldı, ama MFCC'ler ses yolu uzunluğunu taşıdığı için **kalın sesli kişiler (çoğunlukla erkekler) daha yüksek skor alabilir**. Cinsiyete göre başarı doğrulanmamıştır. Ayrıntı: [docs/MODEL.md](#ölçüm-sınırlılıkları).
- **Ölçüm yöntemi.** Jitter ve Shimmer tarayıcıda döngü döngü ölçülür (Praat "local" tanımına yakın). Sentetik seslerde hata perdeye bağlı olarak ×0,9–1,4; gerçek kayıtlarda Praat'a karşı kalibre edilmemiştir. Ayrıntı: [docs/MODEL.md](#ölçüm-sınırlılıkları).
- **Ortam gürültüsü.** Gürültü skoru yükseltir; mikrofon kaydında geri sayımdaki sessizlikten ölçülür, 30 dB altında uyarı verilir, 25 dB altında ölçüm skora katılmaz. Ayrıntı: [docs/MODEL.md](#ölçüm-sınırlılıkları).
- **Tekrar ölçüm.** Aynı kişinin art arda iki kaydı arasındaki farkların %95'i 30 puanın altındadır, daha büyük farklar da görülür; kişilerin %31'inde aynı oturumdaki üç kayıt farklı bantlara düştü (bkz. [Tekrar ölçüm gürültüsü](#tekrar-ölçüm-gürültüsü)). Tek bir ölçüme göre karar verilmemeli.
- **Sezgisel testler.** Spiral, parmak vurma ve anket skorları literatürdeki bulgulardan esinlenen **sezgisel** ölçümlerdir; eşik ve ağırlıklar tasarım kararıdır, verilerle doğrulanmamıştır. Esinlenilen çalışmalar: spiral analizi için Saunders-Pullman ve ark. (2008), dijital parmak vurma için Noyce ve ark. (2014), anket maddeleri için Tanner ve ark. (1990) tarama anketi, MDS-UPDRS Bölüm II ve MDS prodromal Parkinson ölçütleri (Berg ve ark., 2015; Heinzel ve ark., 2019). Her maddenin kaynağı ve ağırlığı anket sonucunda tablo olarak gösterilir (`src/data/content.js`). Birleşik skordaki ağırlıklar (ses %45, anket %25, spiral %15, vurma %15) ve 35/60 eşikleri de tasarım kararıdır.
- SesNabzı bir tıbbi cihaz değildir ve tanı koymaz. Belirtileri olan herkes bir nöroloji uzmanına başvurmalıdır.

## Kaynaklar

- Sakar, B. E. ve ark. (2019). A comparative analysis of speech signal processing algorithms for Parkinson's disease classification and the use of the tunable Q-factor wavelet transform. *Applied Soft Computing*, 74, 255–263.
- Little, M. A. ve ark. (2009). Suitability of dysphonia measurements for telemonitoring of Parkinson's disease. *IEEE Transactions on Biomedical Engineering*, 56(4), 1015–1022.
- Saerens, M., Latinne, P. ve Decaestecker, C. (2002). Adjusting the outputs of a classifier to new a priori probabilities. *Neural Computation*, 14(1), 21–41.
- Platt, J. (1999). Probabilistic outputs for support vector machines and comparisons to regularized likelihood methods. *Advances in Large Margin Classifiers*.
- Saunders-Pullman, R. ve ark. (2008). Validity of spiral analysis in early Parkinson's disease. *Movement Disorders*, 23(4), 531–537.
- Noyce, A. J. ve ark. (2014). The BRAIN test: a keyboard-tapping test to assess disability and clinical features of Parkinson's disease. *Journal of Neurology*, 261(6), 1124–1130.
- Tanner, C. M. ve ark. (1990). A questionnaire for the early detection of Parkinson's disease. *Neurology*, 40(Suppl 1).
- Pringsheim, T., Jette, N., Frolkis, A. ve Steeves, T. D. L. (2014). The prevalence of Parkinson's disease: a systematic review and meta-analysis. *Movement Disorders*, 29(13), 1583–1590.
