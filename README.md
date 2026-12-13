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

Parkinson hastalarının büyük çoğunluğunda ses ve konuşma değişiklikleri görülür. Ses kısılır, monotonlaşır ve titrekleşir. Bu değişiklikler bazen diğer belirtilerden önce ortaya çıkar. SesNabzı, kullanıcının 5 saniyelik bir "Aaaa" kaydından **19 akustik ölçüm** çıkarır: temel frekans, Jitter, Shimmer, HNR, NHR, ses şiddeti ve 13 MFCC. Bunlardan mikrofon kazancına bağlı olmayan **17'si**, 252 kişiden alınmış 755 klinik ses kaydıyla eğitilmiş bir **Destek Vektör Makinesi (SVM)** modeline verilir.

> **Dürüst performans özeti:** Modelin daha önce hiç duymadığı kişilerdeki doğruluğu **yaklaşık %70**'tir (kişi bazlı iç içe çapraz doğrulama, AUC 0,78). Bu, bir tarama aracı için orta düzeydir: sonuç bir **yönlendirme sinyalidir**, tanı değildir. Neden daha yüksek değil? Bkz. [Yapay zeka modeli](#yapay-zeka-modeli).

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
| Kalite | oxlint, **Vitest** (41 birim testi), Node.js doğrulama betiği, CDP tabanlı uçtan uca duman testi | Kod denetimi, saf fonksiyon testleri, Python=JS eşitliği, tüm sayfaların hatasız yüklenmesi |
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
| `npm run check` | lint + test + verify + build: teslimden önce tek komutla tüm kontroller |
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
| **Modele giren özellikler** | `Fo_Hz`, `Jitter`, `Shimmer`, `HNR`, `NHR`, `MFCC_1` … `MFCC_12` (17). `meanIntensity` ve `MFCC_0` **bilerek çıkarıldı**: ikisi de mikrofon kazancıyla değişir, yani aynı ses farklı cihazda farklı skor alırdı |
| **Model** | `StandardScaler` + `SVC(kernel="rbf", C=0.3, γ=0.01, class_weight="balanced", probability=True)`; C ve γ kişi gruplu iç çapraz doğrulamayla (GridSearchCV, ROC AUC) seçildi |
| **Bölme** | **Kişi bazlı**: aynı kişinin üç kaydı hep aynı tarafta (StratifiedGroupKFold). Eğitim 602 kayıt / 201 kişi, test 153 kayıt / 51 kişi |
| **Kişi bazlı iç içe 5 katlı CV** | **%70,5 ± %4,4** doğruluk, **AUC 0,78 ± 0,04**: yeni bir kişide beklenen başarı budur |
| **Ayrılmış test kümesi** | doğruluk %68,0, dengeli doğruluk %70,9, AUC 0,81 |
| **Duyarlılık / özgüllük (test)** | %64,9 (74/114) / %76,9 (30/39) |
| **Karşılaştırma** | Satır bazlı (sızıntılı) bölmeyle aynı model %72,9 görünür. İlk sürümde raporlanan %87'lik doğruluk, aynı kişinin kayıtlarının hem eğitimde hem testte bulunmasından kaynaklanan **iyimser bir tahmindi** ve düzeltildi |

**Olasılık ve önsel düzeltme.** Veri setinde Parkinson oranı %74,6'dır; gerçek hayatta tarama yapan kişilerde bu oran çok daha düşüktür. Gösterilen risk, modelin ham olasılığından veri setinin önsel log-oddsunun (ln(0,746/0,254) ≈ 1,08) çıkarılmasıyla hesaplanır (Saerens ve ark., 2002). Böylece "dengeli" bir önsel varsayılır; ham olasılık da sonuç sayfasında saklanır.

**Eğitim aralığı kontrolü.** Bir ölçüm, eğitim verisindeki [min, max] aralığının aralık genişliğinin %10'undan daha fazla dışına çıkarsa sonuç "güvenilir değil" olarak işaretlenir ve birleşik skora katılmaz (ör. gürültülü ortam, fısıltı, yanlış ses).

**Tarayıcıya aktarım.** `scripts/train_model.py`; ölçekleyicinin ortalama ve standart sapmalarını, 466 destek vektörünü, ikili katsayıları (αᵢ), kesişim değerini (b), RBF γ parametresini ve Platt ölçekleme katsayılarını (A, B) JSON'a yazar. `src/lib/model.js` karar fonksiyonunu doğrudan hesaplar:

```
f(x) = Σ αᵢ · exp(−γ‖svᵢ − z‖²) + b        z = (x − μ) / σ
P(Parkinson) = 1 / (1 + exp(A·f − B))
```

**Doğrulama.** `npm run verify` şunları kontrol eder:

- 153 test örneğinde JS karar fonksiyonu scikit-learn ile en fazla 1,6×10⁻⁶ farklı ve sınıf tahminleri %100 aynı.
- Olasılıklarda en fazla 0,005'lik fark kalır: libsvm iki sınıflı olasılığı kapalı Platt formülü yerine yinelemeli bir yöntemle (pairwise coupling) hesaplar.
- İki örnek ses dosyasında 19 ölçüm, projenin **kendi Python uygulamasıyla** (`train_model.py` içindeki referans kod) 10⁻⁶ hassasiyetle aynı. Bu, JS'nin Python koduyla tutarlı olduğunu gösterir; Praat gibi klinik bir yazılımla birebir aynı olduğunu **göstermez** (veri setindeki ölçümler Praat ile alınmıştır).
- Ses kazancı −12 dB değiştirildiğinde skor değişmiyor (kazanç bağımsızlığı testi).

`npm test` ayrıca skorlama, LocalStorage şema doğrulaması, CSV güvenliği, spiral/vurma ölçümleri ve model davranışı için 41 birim testi çalıştırır.

Ayrıntılar ve grafikler uygulamadaki **Model ve Veri** sayfasındadır.

## Yapay zekanın geliştirmede kullanımı

Geliştirme boyunca **Claude (Claude Code)** yapay zeka asistanı kullanıldı. Her aşamadan örnek istemler ve sonuçları [`docs/YAPAY_ZEKA_KULLANIMI.md`](docs/YAPAY_ZEKA_KULLANIMI.md) dosyasında ve uygulamanın **Proje** sayfasında yer alıyor. Kısa özet:

| Aşama | Yapay zekanın rolü |
| --- | --- |
| **Planlama** | Proje fikirleri karşılaştırıldı. Ekranlar (13 rota), oturum veri modeli ve LocalStorage anahtarları birlikte tasarlandı |
| **Model aktarımı** | scikit-learn modelini JSON'a aktaran betik ve JavaScript karar fonksiyonu üretildi |
| **Bileşen üretimi** | Kayıt bileşeni, test bileşenleri, grafikler ve sayfalar istemlerle üretilip düzenlendi |
| **Hata ayıklama** | Kişi bazlı sızıntının fark edilip düzeltilmesi (%87 → dürüst %70), kazanca bağlı özelliklerin çıkarılması, Platt ölçeklemesindeki işaret hatası, Chrome'da `scrollTo`'nun Promise döndürmesinden kaynaklanan React hatası, sıfır genişlikli SVG gradyanı, ibre dönme merkezi ve mobilde yatay taşma bulunup düzeltildi |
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
│   └── data/parkinsons_ses_verisi.csv
├── tests/                       # Vitest birim testleri
├── src/
│   ├── lib/
│   │   ├── audio/               # features.js (Fo, Jitter, Shimmer, HNR, MFCC), fft.js,
│   │   │                        # recorder.js (AudioWorklet), analyze.worker.js
│   │   ├── model.js             # RBF-SVM + Platt çıkarımı
│   │   ├── scoring.js           # Test skorları, eşikler ve birleşik skor
│   │   ├── spiral.js, tapping.js
│   │   └── storage.js           # LocalStorage, yedekleme, CSV
│   ├── context/                 # AppDataContext (kalıcı durum), ToastContext
│   ├── components/
│   │   ├── tests/               # VoiceTest, SpiralTest, TappingTest, SurveyTest + sonuç bileşenleri
│   │   ├── model/, history/, charts/, layout/, ui/
│   ├── pages/                   # 13 sayfa (lazy yüklenir)
│   └── data/                    # model.json, dataset.json, metin içerikleri
├── docs/                        # Ekran görüntüleri, YZ kullanımı, değerlendirme raporu
└── vercel.json                  # SPA yönlendirmesi ve güvenlik başlıkları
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
4. `vercel.json` iki şey sağlar:
   - Sayfa yenilendiğinde yönlendirmenin çalışması (`/gecmis`, `/sonuc/...`)
   - `Permissions-Policy: microphone=(self)` başlığı
5. Verilen canlı adresi bu README'nin başına ekleyin.

## Yönergeye uygunluk

| Yönerge adımı / çıktısı | Projedeki karşılığı |
| --- | --- |
| 1. Teknoloji seçimi | React (Vite ile) ve LocalStorage. Vercel'de yayın |
| 2. Yapay zeka aracı | Claude (Claude Code) |
| 3. Kurulum ve ortam | `npm create vite@latest`, yapay zeka destekli IDE, Tailwind CSS |
| 4. Yapay zeka ile planlama | Fikir, ekranlar ve veri modeli yapay zeka ile planlandı |
| 5. Geliştirme | Bileşen üretimi, hata ayıklama, kod açıklama ve stil önerileri |
| 7. Dokümantasyon ve teslim | Bu README ve ekran görüntüleri hazır. Public GitHub deposu ve Vercel canlı linki öğrenci tarafından yüklenip buraya eklenecek |
| HTML temelleri | Anlamsal etiketler, erişilebilir formlar, ARIA, SVG |
| CSS temelleri ve kütüphane | Tailwind CSS 4, özel tema, koyu mod, animasyonlar, yazdırma stilleri |
| JavaScript temelleri ve kütüphane | FFT, MFCC ve SVM saf JS ile yazıldı. Web Audio, Worker ve Canvas kullanıldı |
| React temelleri | Bileşenler, Context, özel kancalar, Router, lazy/Suspense |
| İstem yazma ve kod doğrulama | `docs/YAPAY_ZEKA_KULLANIMI.md`, `npm run verify`, `npm test` |
| YZ destekli hata ayıklama ve dokümantasyon | Hata günlüğü, eleştirmen turları (`docs/DEGERLENDIRME.md`) |
| GitHub ve sürüm kontrolü | Anlamlı mesajlarla adım adım commit geçmişi |
| Canlıya alma | `vercel.json` hazır (SPA yönlendirmesi, güvenlik başlıkları); yayın adımları yukarıda |

## Sınırlılıklar

- **Orta düzey doğruluk.** Yeni kişilerde ~%70 doğruluk, her on kişiden üçünün yanlış sınıflanması demektir. Düşük bir sonuç hastalık olmadığını, yüksek bir sonuç hastalık olduğunu göstermez.
- **Cihaz farkı.** Veri seti klinik ortamda profesyonel mikrofonla toplanmış ve Praat ile ölçülmüştür. Kazanca bağlı iki özellik çıkarıldı, ancak telefon mikrofonlarının frekans yanıtı MFCC'leri yine de etkileyebilir. Modelin tüketici cihazlarında doğrulaması **yapılmamıştır**.
- **Tek dil, tek merkez.** Kayıtlar tek bir merkezden, Türkçe konuşan katılımcılardan alınmıştır; başka popülasyonlara genellenebilirliği bilinmiyor.
- **Cinsiyet.** Temel frekans (Fo) cinsiyete güçlü biçimde bağlıdır ve veri setinde cinsiyet bilgisi kullanılmamıştır. Arayüz Fo değerini yorumlamaz.
- **Sezgisel testler.** Spiral, parmak vurma ve anket skorları literatürdeki bulgulardan esinlenen **sezgisel** ölçümlerdir; eşik ve ağırlıklar tasarım kararıdır, verilerle doğrulanmamıştır. Esinlenilen çalışmalar: spiral analizi için Saunders-Pullman ve ark. (2008), dijital parmak vurma için Noyce ve ark. (2014), anket maddeleri için Tanner ve ark. (1990) tarama anketi. Birleşik skordaki ağırlıklar (ses %45, anket %25, spiral %15, vurma %15) ve 35/60 eşikleri de tasarım kararıdır.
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

---

<sub>Web Geliştirme ve Yapay Zeka eğitim programı proje çalışmasıdır. React + Vite + Tailwind CSS ile geliştirilmiştir.</sub>
