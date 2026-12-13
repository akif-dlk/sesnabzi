# SesNabzı — Yapay Zeka Destekli Parkinson Ön Tarama

> Ses kaydı, spiral çizim, parmak vurma ve belirti anketiyle **tamamen tarayıcıda** çalışan, sonuçları zaman içinde takip etmeyi sağlayan bir web uygulaması.
> **Tıbbi tanı koymaz.** Eğitim amaçlı geliştirilmiş bir ön tarama ve kişisel takip aracıdır.

**Canlı demo:** `CANLI_ADRES` _(Vercel'e yüklendikten sonra buraya gerçek adres yazılacak)_
**Depo:** `https://github.com/KULLANICI_ADI/sesnabzi` _(GitHub'a yüklendikten sonra güncellenecek)_

![SesNabzı ana sayfa](docs/screenshots/ana-sayfa.webp)

---

## İçindekiler

1. [Proje açıklaması](#proje-açıklaması)
2. [Özellikler](#özellikler)
3. [Ekran görüntüleri](#ekran-görüntüleri)
4. [Kullanılan teknolojiler](#kullanılan-teknolojiler)
5. [Kurulum ve çalıştırma](#kurulum-ve-çalıştırma)
6. [Yapay zeka modeli](#yapay-zeka-modeli)
7. [Yapay zekanın geliştirmede kullanımı](#yapay-zekanın-geliştirmede-kullanımı)
8. [Proje yapısı](#proje-yapısı)
9. [Veri saklama ve gizlilik](#veri-saklama-ve-gizlilik)
10. [Yayına alma (Vercel)](#yayına-alma-vercel)
11. [Yönergeye uygunluk](#yönergeye-uygunluk)
12. [Sınırlılıklar](#sınırlılıklar)

---

## Proje açıklaması

Parkinson hastalarının büyük çoğunluğunda ses ve konuşma değişiklikleri görülür. Ses kısılır, monotonlaşır ve titrekleşir. Bu değişiklikler bazen diğer belirtilerden önce ortaya çıkar. SesNabzı, kullanıcının 5 saniyelik bir "Aaaa" kaydından **19 akustik ölçüm** çıkarır: temel frekans, Jitter, Shimmer, HNR, NHR, ses şiddeti ve 13 MFCC. Bunlardan mikrofon kazancına ve cinsiyete bağlı olmayan **16'sı**, 252 kişiden alınmış 755 klinik ses kaydından oluşan veri setinin eğitim bölümüyle (602 kayıt) eğitilmiş bir **Destek Vektör Makinesi (SVM)** modeline verilir.

> **Dürüst performans özeti:** Model, daha önce hiç duymadığı kişilerde **%68 dengeli doğruluk** ve **0,77 AUC** gösterir (kişi bazlı iç içe çapraz doğrulama; yazı tura %50 / 0,50). Ham doğruluk (%70) tek başına anlamsızdır: veri setinin %74,6'sı Parkinson olduğu için herkese "Parkinson" diyen bir model bile %74,6 alır. Parkinson kayıtlarının yaklaşık **üçte biri kaçırılır**. Genel nüfusta "Yüksek" sonuç alanların büyük çoğunluğu hasta değildir (bkz. [skor bantları](#skor-bantları-ne-anlama-geliyor)). Aynı kişinin art arda iki kaydı bile 30 puana kadar farklı skor alabilir. Sonuç bir **yönlendirme sinyalidir**, tanı değildir.

Ses analizine ek olarak üç tamamlayıcı test vardır:

- **Spiral çizim:** dijital Arşimet spirali, titreme ve çizgi düzensizliği
- **Parmak vurma:** hız, ritim ve yavaşlama
- **Belirti anketi:** motor ve motor dışı erken belirtiler

Testlerin sonuçları ağırlıklı bir **birleşik skorda** toplanır. Kullanıcı sonuçlarını yazdırılabilir bir raporda görür ve geçmiş panelinden zaman içindeki değişimi izler.

Proje, "Yapay Zeka İçin Basitleştirilmiş Python" eğitiminde Google Colab'da geliştirilen Parkinson ses analizi modelinin (StandardScaler + SVC), herkesin kullanabileceği modern bir web uygulamasına dönüştürülmüş hâlidir. Model Python'da eğitilip JSON'a aktarılır, tahmin ise **sunucu olmadan, tarayıcıda JavaScript ile** yapılır.

## Özellikler

| Alan | Ayrıntı |
| --- | --- |
| 🎙️ **Ses analizi** | AudioWorklet ile kayıpsız (ham PCM) mikrofon kaydı, 3-2-1 geri sayım, canlı ses dalgası, anlık perde ve seviye göstergesi. Alternatif olarak WAV/MP3/M4A dosyası yükleme veya örnek sesle deneme |
| 🧠 **Tarayıcıda yapay zeka** | Özellik çıkarımı ve RBF-SVM tahmini bir Web Worker'da çalışır, arayüz donmaz. Karar fonksiyonu scikit-learn ile 10⁻⁵ hassasiyetle aynı; özellik çıkarımı projenin kendi Python uygulamasıyla aynı (`npm run verify`). Eğitim aralığı dışındaki ölçümler "güvenilir değil" olarak işaretlenir |
| 🌀 **Spiral çizim testi** | Canvas ve Pointer Events (fare, dokunmatik, kalem). Uydurulan spirale göre sapma, zaman pencereli titreme indeksi (cihazın örnekleme hızından bağımsız) ve hız değişkenliği ölçülür; girdi türü kaydedilir |
| 👆 **Parmak vurma testi** | 15 saniyelik iki hedefli test (F/J tuşları da çalışır). Vuruş sayısı, ritim düzensizliği, yorulma ve sıra hatası ölçülür; 10 vuruştan az test değerlendirilmez |
| 📋 **Belirti anketi** | 13 maddelik animasyonlu sihirbaz, klavye kısayolları (1/2/3) |
| 🧭 **Tam ön tarama** | Dört testi sırayla yürüten adım adım sihirbaz; her test atlanabilir |
| 📊 **Sonuç raporu** | Animasyonlu risk göstergesi, radar ses profili, perde eğrisi, referans çubukları, MFCC grafiği, önceki teste göre değişim, not ekleme, yazdırma/PDF |
| 📈 **Geçmiş paneli** | Trend grafiği (risk bantlarıyla), GitHub tarzı etkinlik takvimi, filtreleme, arama, sıralama, CSV/JSON dışa aktarma |
| 🔬 **Model ve Veri** | Karmaşıklık matrisi, ROC eğrisi, özellik önemi, çapraz doğrulama, veri histogramları, saçılım grafiği ve **"Ne olur?" laboratuvarı** (kaydırıcılarla canlı model tahmini) |
| ⚙️ **Ayarlar** | Profil, tema (sistem, açık, koyu), kayıt süresi, hareketi azaltma, JSON yedekleme ve geri yükleme (şema doğrulamalı), tüm verileri silme |
| ♿ **Erişilebilirlik** | Anlamsal HTML, ARIA etiketleri, klavye ile gezinme (ok tuşlu seçim grupları, odak tuzaklı diyaloglar), "içeriğe geç" bağlantısı, sistem ayarına ve uygulama ayarına bağlı hareket azaltma, WCAG AA metin kontrastı, renkle birlikte metin etiketi |
| 📱 **Duyarlı tasarım** | 390 px mobilden geniş ekrana kadar yatay taşma olmadan çalışır (otomatik test edilir) |

## Ekran görüntüleri

| Sonuç raporu | Geçmiş paneli |
| --- | --- |
| ![Sonuç raporu](docs/screenshots/sonuc-raporu.webp) | ![Geçmiş paneli](docs/screenshots/gecmis-paneli.webp) |

| Ses testi | Model ve Veri |
| --- | --- |
| ![Ses testi](docs/screenshots/ses-testi.webp) | ![Model ve Veri](docs/screenshots/model-ve-veri.webp) |

| Spiral çizim | Parmak vurma |
| --- | --- |
| ![Spiral çizim testi](docs/screenshots/spiral-testi.webp) | ![Parmak vurma testi](docs/screenshots/parmak-vurma-testi.webp) |

| Koyu tema | Mobil |
| --- | --- |
| ![Koyu tema](docs/screenshots/sonuc-raporu-koyu.webp) | ![Mobil görünüm](docs/screenshots/mobil-ana-sayfa.webp) |

Tam sayfa görüntüler [`docs/screenshots/`](docs/screenshots) klasöründedir. Hepsi `npm run screenshots` komutuyla otomatik üretilir.

## Kullanılan teknolojiler

| Katman | Teknoloji | Kullanım amacı |
| --- | --- | --- |
| Çatı | **React 19** + **Vite 8** | Bileşen tabanlı arayüz, hızlı geliştirme sunucusu, üretim derlemesi |
| Yönlendirme | **React Router 7** | 13 rota, `lazy` + `Suspense` ile sayfa bazlı kod bölme |
| Stil | **Tailwind CSS 4** | `@theme` ile tasarım sistemi, koyu tema, duyarlı ızgara, yazdırma stilleri |
| Animasyon | **Framer Motion** | Sayfa geçişleri, gösterge ibresi, liste ve beliren bölüm animasyonları |
| Grafik | **Recharts** | Radar, alan, çubuk, saçılım, ROC ve trend grafikleri |
| Simge | **Lucide React** | Tutarlı simge seti |
| Tarayıcı API | Web Audio (AudioWorklet, OfflineAudioContext), Web Worker, Canvas, Pointer Events, LocalStorage | Kayıt, yeniden örnekleme, arka plan hesaplama, çizim testleri, kalıcı veri |
| Model eğitimi | **Python**, scikit-learn, pandas, SciPy | SVC modelinin eğitimi ve JSON olarak dışa aktarımı |
| Kalite | oxlint, **Vitest** birim testleri, Node.js doğrulama betiği, CDP tabanlı uçtan uca duman testi | Kod denetimi, saf fonksiyon testleri, Python=JS eşitliği, tüm sayfaların hatasız yüklenmesi |
| Yazı tipi | @fontsource (Plus Jakarta Sans, JetBrains Mono) | Yazı tipleri pakete gömülü: üçüncü taraf isteği yok |
| Yayın | Git, GitHub, **Vercel** | Sürüm kontrolü ve canlı yayın |
| Yapay zeka asistanı | **Claude (Claude Code)** | Planlama, kod üretimi, hata ayıklama, inceleme, dokümantasyon |

## Kurulum ve çalıştırma

**Gereksinimler:** Node.js 22.12+ (geliştirmede 24 kullanıldı; Vitest 22.12 altını desteklemiyor). Modeli yeniden eğitmek isterseniz Python 3.10+ da gerekir.

```bash
# 1) Depoyu klonlayın
git clone https://github.com/KULLANICI_ADI/sesnabzi.git
cd sesnabzi

# 2) Bağımlılıkları kurun
npm install

# 3) Geliştirme sunucusunu başlatın → http://localhost:5173
npm run dev
```

| Komut | Açıklama |
| --- | --- |
| `npm run dev` | Geliştirme sunucusu (anında yenileme) |
| `npm run build` | `dist/` klasörüne üretim derlemesi |
| `npm run preview` | Üretim derlemesini yerelde önizleme |
| `npm run lint` | oxlint ile kod denetimi |
| `npm test` | Vitest birim testleri (skorlama, depolama, spiral, parmak vurma, model) |
| `npm run check-docs` | README ve belgelerdeki model sayılarının `model.json` ile aynı olduğunu denetler |
| `npm run check` | lint + test + verify + check-docs + build; CI'da push'taki her commit için ayrı ayrı çalışır |
| `npm run check-staged` | `check`'i commit'e girecek içerikte (git index'i geçici klasörde) çalıştırır; pre-commit kancası bunu kullanır |
| `npm run train` | Modeli Python ile yeniden eğitir, `src/data/*.json` dosyalarını üretir |
| `npm run verify` | JavaScript ses analizi ve SVM tahmininin Python ile aynı olduğunu doğrular |
| `npm run screenshots` | Tüm sayfaları görünmez Chrome/Edge ile gezer, konsol hatalarını raporlar ve ekran görüntüsü alır (dev sunucusu açıkken) |

Modeli yeniden eğitmek için:

```bash
pip install scikit-learn pandas scipy numpy
npm run train
npm run verify
```

> Mikrofon erişimi yalnızca **https** veya **localhost** üzerinde çalışır. Vercel otomatik olarak https sağlar.

## Yapay zeka modeli

| | |
| --- | --- |
| **Veri seti** | Sakar ve ark. (2019) Parkinson ses veri seti, UCI ML Repository (İstanbul Üniversitesi Cerrahpaşa). 252 kişi × 3 kayıt = 756 satır; projede kullanılan CSV'de 755 satır (563 Parkinson, 192 sağlıklı) |
| **Veri kaynağı notu** | Orijinal veri setinde 754 ses özelliği vardır. Bu projede, ders kapsamındaki Python çalışmasında seçilen **19 sütun** Türkçe adlarla (`scripts/data/parkinsons_ses_verisi.csv`) kullanılır |
| **Modele giren özellikler** | `Jitter`, `Shimmer`, `HNR`, `NHR`, `MFCC_1` … `MFCC_12` (16). **Bilerek çıkarılanlar:** `meanIntensity` ve `MFCC_0` mikrofon kazancıyla değişir (aynı ses farklı cihazda farklı skor alırdı); `Fo_Hz` (temel frekans) cinsiyete bağlıdır. Fo'suz model kişi bazlı CV'de Fo'lu modelle aynı başarıyı veriyor (dengeli doğruluk %68,7'ye karşı %68,6; iç içe olmayan karşılaştırma, ayarlar Fo'suz sette seçildi). Fo'yu çıkarmak perde etkisini **yok etmedi**: MFCC'ler formant bilgisi taşır, bkz. [Sınırlılıklar](#sınırlılıklar) |
| **Model** | `StandardScaler` + `SVC(kernel="rbf", C=0.3, γ=0.01, class_weight="balanced", probability=True)`; C ve γ kişi gruplu iç çapraz doğrulamayla (GridSearchCV, ROC AUC) seçildi |
| **Bölme** | **Kişi bazlı**: aynı kişinin üç kaydı hep aynı tarafta (StratifiedGroupKFold). Eğitim 602 kayıt / 201 kişi, test 153 kayıt / 51 kişi |
| **Kişi bazlı iç içe 5 katlı CV** | **dengeli doğruluk %68,1 ± %4,6**, **AUC 0,77 ± 0,06**, ham doğruluk %69,9 ± %3,2: yeni bir kişide beklenen başarı budur |
| **Taban çizgisi** | Herkese "Parkinson" diyen model: ham doğruluk **%74,6**, dengeli doğruluk %50, AUC 0,50. Ham doğruluk bu yüzden manşet metrik değildir |
| **Ayrılmış test kümesi** | dengeli doğruluk %74,3, AUC 0,84, ham doğruluk %69,3 (tek bir bölme olduğu için CV'den daha iyimser) |
| **Duyarlılık / özgüllük (test)** | %64,0 (73/114) / %84,6 (33/39): Parkinson kayıtlarının %36'sı kaçırıldı |
| **Karşılaştırma** | Satır bazlı (sızıntılı) bölmeyle aynı model %72,3 ham doğruluk görünür. İlk sürümde raporlanan %87'lik doğruluk, aynı kişinin kayıtlarının hem eğitimde hem testte bulunmasından kaynaklanan **iyimser bir tahmindi** ve düzeltildi |

### Skor bantları ne anlama geliyor?

Uygulama ses skorunu Düşük (< 35), Orta (35–59) ve Yüksek (≥ 60) olarak gösterir. Tablo, iç içe kişi bazlı çapraz doğrulamanın **kat dışı tahminlerinden** hesaplandı: 755 kaydın her biri, kendi konuşmacısını hiç görmemiş bir modelle puanlandı. (Önceki sürüm tek test katını kullanıyordu; o katta yalnızca 13 sağlıklı kişi vardı ve kat, CV ortalamasından şanslı çıkmıştı.) Parantez içindeki aralıklar kişi düzeyinde bootstrap (2000 tekrar) ile %95 güven aralığıdır.

| Bant | Sağlıklı kayıt (kişi) | Parkinson kayıt | Olabilirlik oranı | Yaygınlık %1 iken hasta olma olasılığı | Yaygınlık %20 iken |
| --- | ---: | ---: | ---: | ---: | ---: |
| Düşük | 96 (40) | 88 | 0,31 (0,22–0,45) | %0,3 (0,2–0,4) | %7,3 (5,2–10,0) |
| Orta | 47 (28) | 121 | 0,88 (0,61–1,36) | %0,9 (0,6–1,4) | %18,0 (13,3–25,3) |
| Yüksek | 49 (25) | 354 | 2,46 (1,76–3,94) | %2,4 (1,7–3,8) | %38,1 (30,5–49,6) |

- "Düşük" banttaki 184 kayıttan 88'i Parkinson grubundandı: **düşük sonuç hastalığı dışlamaz.**
- Parkinson yaygınlığı 60–69 yaşta yaklaşık %0,4, 70–79 yaşta yaklaşık %1,1'dir (Pringsheim ve ark., 2014); daha genç yetişkinlerde çok daha düşüktür. Yaygınlık %1 iken "Yüksek" sonuç alan 100 kişiden yalnızca **yaklaşık 2'si** gerçekten hastadır. Belirtileri olup hekime başvuran kişilerde yaygınlık daha yüksektir.
- Veri setinde yalnızca 64 sağlıklı kişi var; aralıklar bu yüzden geniştir. Hesap (sonsal odds = LR × önsel odds) modelin yeni cihazlarda da bu veri setindeki kadar iyi çalıştığını varsayar; bu iyimser bir varsayımdır. Aynı tablo uygulamanın Model sayfasında `model.json`'dan canlı olarak üretilir.

### Tekrar ölçüm gürültüsü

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
- Bilgi amaçlı iki duyarlılık tablosu basılır: sesin perdesi kaydırılınca ve ortama gürültü eklenince skorun nasıl değiştiği (bkz. [Sınırlılıklar](#sınırlılıklar)).
- Kapsam dışı: tarayıcının çözme ve yeniden örnekleme adımı. Uygulamada aynı örneğin değerleri bu yüzden küçük farklılık gösterebilir (HNR'de ~0,1 dB).

`npm test` ayrıca skorlama, değişim eşiği, LocalStorage şema doğrulaması, CSV güvenliği, kayıt gürültüsü ölçümü, spiral/vurma ölçümleri ve model davranışı için birim testleri çalıştırır.

Ayrıntılar ve grafikler uygulamadaki **Model ve Veri** sayfasındadır.

## Yapay zekanın geliştirmede kullanımı

Geliştirme boyunca **Claude (Claude Code)** yapay zeka asistanı kullanıldı. Her aşamadan örnek istemler ve sonuçları [`docs/YAPAY_ZEKA_KULLANIMI.md`](docs/YAPAY_ZEKA_KULLANIMI.md) dosyasında ve uygulamanın **Proje** sayfasında yer alıyor. Kısa özet:

| Aşama | Yapay zekanın rolü |
| --- | --- |
| **Planlama** | Proje fikirleri karşılaştırıldı. Ekranlar (13 rota), oturum veri modeli ve LocalStorage anahtarları birlikte tasarlandı |
| **Model aktarımı** | scikit-learn modelini JSON'a aktaran betik ve JavaScript karar fonksiyonu üretildi |
| **Bileşen üretimi** | Kayıt bileşeni, test bileşenleri, grafikler ve sayfalar istemlerle üretilip düzenlendi |
| **Hata ayıklama** | Kişi bazlı sızıntının fark edilip düzeltilmesi (%87 → dürüst %68 dengeli doğruluk), kazanca bağlı özelliklerin çıkarılması, MFCC'deki sabit log tabanının yarattığı gizli kazanç bağımlılığı, Platt ölçeklemesindeki işaret hatası, Chrome'da `scrollTo`'nun Promise döndürmesinden kaynaklanan React hatası, sıfır genişlikli SVG gradyanı, ibre dönme merkezi ve mobilde yatay taşma bulunup düzeltildi |
| **Doğrulama** | Üretilen kod körü körüne kabul edilmedi. Python'a karşı otomatik test (`verify.mjs`) ve tarayıcıda uçtan uca test (`screenshots.mjs`) yazıldı |
| **Kod incelemesi** | Bir "üniversite hocası" rolündeki eleştirmen ajan projeyi turlar hâlinde inceledi. Bulgular ve düzeltmeler [`docs/DEGERLENDIRME.md`](docs/DEGERLENDIRME.md) dosyasında |
| **Dokümantasyon** | README ve belgeler yapay zeka taslağından düzenlendi |

## Proje yapısı

```
sesnabzi/
├── public/samples/              # Mikrofonsuz deneme için örnek "aaa" sesleri
├── scripts/
│   ├── train_model.py           # Python: model eğitimi ve JSON'a aktarım
│   ├── verify.mjs               # JS = Python doğrulaması
│   ├── screenshots.mjs          # Uçtan uca duman testi ve ekran görüntüleri
│   ├── check-docs.mjs           # README ve YZ belgesindeki model sayıları = model.json
│   ├── make-sample.mjs          # "Titrek ses" demo örneğinin sentezi
│   └── data/parkinsons_ses_verisi.csv
├── tests/                       # Vitest birim testleri
├── src/
│   ├── lib/
│   │   ├── audio/               # features.js (Fo, Jitter, Shimmer, HNR, MFCC), fft.js,
│   │   │                        # recorder.js (kayıt, gürültü ölçümü), pcm-collector.worklet.js,
│   │   │                        # analyze.worker.js
│   │   ├── model.js             # RBF-SVM + Platt çıkarımı
│   │   ├── scoring.js           # Test skorları, eşikler ve birleşik skor
│   │   ├── change.js            # Anlamlı değişim eşiği (MDC95), sürüm uyumlu karşılaştırma
│   │   ├── featureZone.js       # Ölçümün grup ortalamalarına göre konumu
│   │   ├── spiral.js, tapping.js
│   │   └── storage.js           # LocalStorage, yedekleme, CSV
│   ├── context/                 # AppDataContext (kalıcı durum), ToastContext
│   ├── components/
│   │   ├── tests/               # VoiceTest, SpiralTest, TappingTest, SurveyTest + sonuç bileşenleri
│   │   ├── model/, history/, charts/, layout/, ui/
│   ├── pages/                   # 13 sayfa (lazy yüklenir)
│   └── data/                    # model.json, dataset.json, metin içerikleri
├── docs/                        # Ekran görüntüleri, YZ kullanımı, değerlendirme raporu
├── .githooks/pre-commit         # Her commit'ten önce npm run check
├── .github/workflows/ci.yml     # GitHub Actions: npm ci + npm run check
└── vercel.json                  # SPA yönlendirmesi, CSP ve güvenlik başlıkları
```

## Veri saklama ve gizlilik

- **Sunucu yoktur.** Ses kaydı, özellik çıkarımı ve model tahmini kullanıcının tarayıcısında yapılır. Yazı tipleri dahil hiçbir dosya üçüncü taraf bir sunucudan yüklenmez (barındırma sağlayıcısı Vercel'in kendi erişim kayıtları hariç).
- **Ses dosyası saklanmaz.** Yalnızca hesaplanan sayısal ölçümler kaydedilir.
- Veriler **LocalStorage**'da tutulur:

  | Anahtar | İçerik |
  | --- | --- |
  | `sesnabzi:sessions` | Test oturumları |
  | `sesnabzi:profile` | Profil |
  | `sesnabzi:settings` | Tema, kayıt süresi, hareketi azaltma |

- Okunan her kayıt şemaya göre doğrulanır; bozuk veya elle değiştirilmiş veri uygulamayı çökertmez, geçersiz kayıtlar atlanır.
- Kullanıcı verilerini JSON olarak yedekleyebilir, başka bir cihaza taşıyabilir veya tek tıkla silebilir. CSV dışa aktarımı Excel formül enjeksiyonuna karşı korunur.

## Yayına alma (Vercel)

1. Projeyi GitHub'da **public** bir depoya yükleyin:
   ```bash
   git remote add origin https://github.com/KULLANICI_ADI/sesnabzi.git
   git push -u origin main
   ```
2. [vercel.com](https://vercel.com) → **Add New… → Project** → GitHub deposunu seçin.
3. Framework olarak **Vite** otomatik algılanır (`npm run build`, çıktı `dist`). **Deploy**'a basın.
4. `vercel.json` şunları sağlar:
   - Sayfa yenilendiğinde yönlendirmenin çalışması (`/gecmis`, `/sonuc/...`)
   - `Permissions-Policy` (yalnızca mikrofon açık; kamera, konum vb. kapalı)
   - Sıkı **Content-Security-Policy**: yalnızca kendi kaynaklar; satır içi betik, `blob:` betik ve üçüncü taraf kaynak yok. Ses kaydı işlemcisi (AudioWorklet) bu yüzden ayrı bir dosyadan yüklenir
   - `X-Frame-Options: DENY`, `X-Content-Type-Options`, `Referrer-Policy`
5. Verilen canlı adresi bu README'nin başına ekleyin.

## Yönergeye uygunluk

| Yönerge adımı / çıktısı | Projedeki karşılığı |
| --- | --- |
| 1. Teknoloji seçimi | React (Vite ile) ve LocalStorage. Vercel'de yayın |
| 2. Yapay zeka aracı | Claude (Claude Code) |
| 3. Kurulum ve ortam | `npm create vite@latest`, yapay zeka destekli IDE, Tailwind CSS |
| 4. Yapay zeka ile planlama | Fikir, ekranlar ve veri modeli yapay zeka ile planlandı |
| 5. Geliştirme | Bileşen üretimi, hata ayıklama, kod açıklama ve stil önerileri |
| 6. Fikir üretme | Yönergedeki örnek istemlere benzer şekilde ses kayıt arayüzü ve LocalStorage kayıt fonksiyonu yapay zekayla üretildi |
| 7. Dokümantasyon ve teslim | Bu README ve ekran görüntüleri hazır. Public GitHub deposu ve Vercel canlı linki öğrenci tarafından yüklenip buraya eklenecek |
| HTML temelleri | Anlamsal etiketler, erişilebilir formlar, ARIA, SVG |
| CSS temelleri ve kütüphane | Tailwind CSS 4, özel tema, koyu mod, animasyonlar, yazdırma stilleri |
| JavaScript temelleri ve kütüphane | FFT, MFCC ve SVM saf JS ile yazıldı. Web Audio, Worker ve Canvas kullanıldı |
| React temelleri | Bileşenler, Context, özel kancalar, Router, lazy/Suspense |
| İstem yazma ve kod doğrulama | `docs/YAPAY_ZEKA_KULLANIMI.md`, `npm run verify`, `npm test` |
| YZ destekli hata ayıklama ve dokümantasyon | Hata günlüğü, eleştirmen turları (`docs/DEGERLENDIRME.md`) |
| GitHub ve sürüm kontrolü | Her değerlendirme turunun ayrı commit'lerde izlenebildiği geçmiş, pre-commit kancası ve GitHub Actions CI (`npm run check`) |
| Canlıya alma | `vercel.json` hazır (SPA yönlendirmesi, CSP ve güvenlik başlıkları; üretim derlemesi aynı başlıklarla yerelde denendi); yayın adımları yukarıda |

## Sınırlılıklar

- **Orta düzey başarı.** Yeni kişilerde %68 dengeli doğruluk; Parkinson kayıtlarının üçte biri kaçırılır. Düşük bir sonuç hastalık olmadığını, yüksek bir sonuç hastalık olduğunu göstermez.
- **Cihaz farkı.** Veri seti klinik ortamda profesyonel mikrofonla toplanmış ve Praat ile ölçülmüştür. Kazanca bağlı iki özellik çıkarıldı, ancak telefon mikrofonlarının frekans yanıtı MFCC'leri yine de etkileyebilir. Modelin tüketici cihazlarında doğrulaması **yapılmamıştır**.
- **Tek dil, tek merkez.** Kayıtlar tek bir merkezden, Türkçe konuşan katılımcılardan alınmıştır; başka popülasyonlara genellenebilirliği bilinmiyor.
- **Perde ve cinsiyet.** Temel frekans (Fo) cinsiyete güçlü biçimde bağlıdır; bu yüzden modelden çıkarıldı. Ancak bu, perde etkisini yok etmedi: aynı sesin perdesi ve formantları birlikte düşürüldüğünde skor artıyor (`npm run verify`: sağlıklı örnek 210 Hz'te 8,7, 189 Hz'te 13,2, 158 Hz'te 33,4, 126 Hz'te 32,4). MFCC'ler ses yolunun uzunluğunu, dolayısıyla cinsiyeti de yansıtır. **Kalın sesli kişiler (çoğunlukla erkekler) daha yüksek skor alabilir.** Projede kullanılan CSV'de cinsiyet sütunu yok; modelin kadın ve erkeklerde eşit çalıştığı **doğrulanmamıştır**. Orijinal UCI dosyasındaki cinsiyet bilgisiyle cinsiyete göre başarı ve eşik incelemesi bir sonraki adımdır.
- **Ölçüm yöntemi.** Jitter ve Shimmer döngü döngü ölçülür: her sesli bölümde ses dalgasının tepeleri işaretlenir (bir sonraki döngünün yeri dalga biçimi eşleştirmesiyle bulunur, sonra tepeye kilitlenir) ve ardışık periyotların/genliklerin farkı alınır. Bu, veri setindeki Praat "local jitter/shimmer" tanımına yakındır. Bilinen jitter ve shimmer ile üretilmiş sentetik seslerde: geniş bant genişlikli iki formantla ölçüm gerçek değerin ±%20'si içindedir; gerçekçi bant genişlikli üç formantla (F1 700 Hz/80 Hz, F2 1200/90, F3 2600/120) hata perdeye bağlıdır: Jitter ×0,9–1,4, Shimmer ×0,9–1,4; en kötüsü ~160 Hz'de, harmoniklerden biri F1'e denk geldiğinde (`tests/cycles.test.js`). Yani skor bazı perdelerde "Parkinson" tarafına kayabilir. Tur 4'e kadar kullanılan pencere tabanlı yöntem aynı seslerde Jitter'ın ~%35–65'ini, Shimmer'ın ~%20'sini buluyordu; yani skor sistematik olarak "sağlıklı" tarafa kayıyordu. Periyodikliği düşük (gürültü, nefes) çerçeveler sesli/sessiz kapısıyla ölçümden çıkarılır. Yine de Praat ile birebir aynı değildir ve gerçek kayıtlarla Praat'a karşı kalibre edilmemiştir.
- **Ortam gürültüsü.** Gürültü, tepe konumlarını ve genliklerini oynattığı için Jitter ve Shimmer'ı büyütür ve skoru yükseltir (`npm run verify`: sinyal/gürültü 30 dB'de 8,7 → 14,4, 25 dB'de 22,8, 20 dB'de 41,0). Mikrofon kaydında geri sayım sırasındaki sessizlikten gürültü ölçülür; analiz geri sayımdan sonraki bölüme yapılır. 30 dB altında uyarı verilir (skorun ne kadar yükselebileceği sayıyla), 25 dB altında ölçüm skora katılmaz. Eşikler beyaz gürültüyle (en kötü durum) seçildi: alçak frekanslı uğultuda (50 Hz şebeke + harmonikler + kırmızı gürültü) aynı SNR'de skor neredeyse değişmiyor (25 dB'de 8,7 → 9,9), çünkü uğultu döngü tepelerini pek oynatmıyor. Yüklenen dosyalarda sessiz bölüm yoksa gürültü ölçülemez; sonuç sayfası bunu not olarak yazar.
- **Tekrar ölçüm.** Aynı kişinin art arda iki kaydı arasındaki farkların %95'i 30 puanın altındadır, daha büyük farklar da görülür; kişilerin %31'inde aynı oturumdaki üç kayıt farklı bantlara düştü (bkz. [Tekrar ölçüm gürültüsü](#tekrar-ölçüm-gürültüsü)). Tek bir ölçüme göre karar verilmemeli.
- **Sezgisel testler.** Spiral, parmak vurma ve anket skorları literatürdeki bulgulardan esinlenen **sezgisel** ölçümlerdir; eşik ve ağırlıklar tasarım kararıdır, verilerle doğrulanmamıştır. Esinlenilen çalışmalar: spiral analizi için Saunders-Pullman ve ark. (2008), dijital parmak vurma için Noyce ve ark. (2014), anket maddeleri için Tanner ve ark. (1990) tarama anketi, MDS-UPDRS Bölüm II ve MDS prodromal Parkinson ölçütleri (Berg ve ark., 2015; Heinzel ve ark., 2019). Her maddenin kaynağı ve ağırlığı anket sonucunda tablo olarak gösterilir (`src/data/content.js`). Birleşik skordaki ağırlıklar (ses %45, anket %25, spiral %15, vurma %15) ve 35/60 eşikleri de tasarım kararıdır.
- SesNabzı bir tıbbi cihaz değildir ve tanı koymaz. Belirtileri olan herkes bir nöroloji uzmanına başvurmalıdır.

---

## Kaynaklar

- Sakar, B. E. ve ark. (2019). A comparative analysis of speech signal processing algorithms for Parkinson's disease classification and the use of the tunable Q-factor wavelet transform. *Applied Soft Computing*, 74, 255–263.
- Little, M. A. ve ark. (2009). Suitability of dysphonia measurements for telemonitoring of Parkinson's disease. *IEEE Transactions on Biomedical Engineering*, 56(4), 1015–1022.
- Saerens, M., Latinne, P. ve Decaestecker, C. (2002). Adjusting the outputs of a classifier to new a priori probabilities. *Neural Computation*, 14(1), 21–41.
- Platt, J. (1999). Probabilistic outputs for support vector machines and comparisons to regularized likelihood methods. *Advances in Large Margin Classifiers*.
- Saunders-Pullman, R. ve ark. (2008). Validity of spiral analysis in early Parkinson's disease. *Movement Disorders*, 23(4), 531–537.
- Noyce, A. J. ve ark. (2014). The BRAIN test: a keyboard-tapping test to assess disability and clinical features of Parkinson's disease. *Journal of Neurology*, 261(6), 1124–1130.
- Tanner, C. M. ve ark. (1990). A questionnaire for the early detection of Parkinson's disease. *Neurology*, 40(Suppl 1).
- Pringsheim, T., Jette, N., Frolkis, A. ve Steeves, T. D. L. (2014). The prevalence of Parkinson's disease: a systematic review and meta-analysis. *Movement Disorders*, 29(13), 1583–1590.

---

<sub>Web Geliştirme ve Yapay Zeka eğitim programı proje çalışmasıdır. React + Vite + Tailwind CSS ile geliştirilmiştir.</sub>
