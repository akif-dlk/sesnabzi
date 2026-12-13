# SesNabzı — Yapay Zeka Destekli Parkinson Ön Tarama

> Ses kaydı, spiral çizim, parmak vurma ve belirti anketiyle **tamamen tarayıcıda** çalışan, sonuçları zaman içinde takip etmeyi sağlayan bir web uygulaması.
> **Tıbbi tanı koymaz.** Eğitim amaçlı geliştirilmiş bir ön tarama ve kişisel takip aracıdır.

**Canlı demo:** https://sesnabzi.vercel.app _(Vercel'e yüklendikten sonra kendi adresinizle güncelleyin)_
**Depo:** https://github.com/KULLANICI_ADI/sesnabzi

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

Parkinson hastalarının büyük çoğunluğunda ses ve konuşma değişiklikleri görülür. Ses kısılır, monotonlaşır ve titrekleşir. Bu değişiklikler bazen diğer belirtilerden önce ortaya çıkar. SesNabzı, kullanıcının 5 saniyelik bir "Aaaa" kaydından **19 akustik özellik** çıkarır: temel frekans, Jitter, Shimmer, HNR, NHR, ses şiddeti ve 13 MFCC. Bu özellikler, 755 klinik ses kaydıyla eğitilmiş bir **Destek Vektör Makinesi (SVM)** modeline verilir.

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
| 🧠 **Tarayıcıda yapay zeka** | 19 özelliğin çıkarımı ve RBF-SVM tahmini bir Web Worker'da çalışır, arayüz donmaz. Sonuçlar Python ile birebir aynıdır (`npm run verify`) |
| 🌀 **Spiral çizim testi** | Canvas ve Pointer Events (fare, dokunmatik, kalem). Eğriden sapma, titreme indeksi ve hız değişkenliği ölçülür; çizim animasyonla tekrar oynatılır |
| 👆 **Parmak vurma testi** | 15 saniyelik iki hedefli test (F/J tuşları da çalışır). Vuruş sayısı, ritim düzensizliği, yorulma ve sıra hatası ölçülür |
| 📋 **Belirti anketi** | 13 maddelik animasyonlu sihirbaz, klavye kısayolları (1/2/3) |
| 🧭 **Tam ön tarama** | Dört testi sırayla yürüten adım adım sihirbaz; her test atlanabilir |
| 📊 **Sonuç raporu** | Animasyonlu risk göstergesi, radar ses profili, perde eğrisi, referans çubukları, MFCC grafiği, önceki teste göre değişim, not ekleme, yazdırma/PDF |
| 📈 **Geçmiş paneli** | Trend grafiği (risk bantlarıyla), GitHub tarzı etkinlik takvimi, filtreleme, arama, sıralama, CSV/JSON dışa aktarma |
| 🔬 **Model ve Veri** | Karmaşıklık matrisi, ROC eğrisi, özellik önemi, çapraz doğrulama, veri histogramları, saçılım grafiği ve **"Ne olur?" laboratuvarı** (kaydırıcılarla canlı model tahmini) |
| ⚙️ **Ayarlar** | Profil, tema (sistem, açık, koyu), kayıt süresi, JSON yedekleme ve geri yükleme, tüm verileri silme |
| ♿ **Erişilebilirlik** | Anlamsal HTML, ARIA etiketleri, klavye ile gezinme, "içeriğe geç" bağlantısı, `prefers-reduced-motion` desteği, renkle birlikte metin etiketi |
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
| Kalite | oxlint, Node.js doğrulama betiği, CDP tabanlı uçtan uca duman testi | Kod denetimi, Python=JS eşitliği, tüm sayfaların hatasız yüklenmesi |
| Yayın | Git, GitHub, **Vercel** | Sürüm kontrolü ve canlı yayın |
| Yapay zeka asistanı | **Claude (Claude Code)** | Planlama, kod üretimi, hata ayıklama, inceleme, dokümantasyon |

## Kurulum ve çalıştırma

**Gereksinimler:** Node.js 20+ (geliştirmede 24 kullanıldı). Modeli yeniden eğitmek isterseniz Python 3.10+ da gerekir.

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
| **Veri seti** | İstanbul Üniversitesi Cerrahpaşa Parkinson ses veri seti (UCI ML Repository, Sakar vd.), 755 kayıt (563 Parkinson, 192 sağlıklı) |
| **Özellikler** | `Fo_Hz`, `Jitter`, `Shimmer`, `HNR`, `NHR`, `meanIntensity`, `MFCC_0` … `MFCC_12` (19 özellik) |
| **Model** | `StandardScaler` + `SVC(kernel="rbf", C=2.5, class_weight="balanced", probability=True)` |
| **Bölme** | %80 eğitim (604) / %20 test (151), sınıf oranı korunarak (`stratify`) |
| **Test doğruluğu** | **%87,4** |
| **ROC AUC** | **0,931** |
| **5 katlı çapraz doğrulama** | %85,3 ± %3,5 |
| **Parkinson duyarlılığı / özgüllük** | %88,5 / %84,2 |

**Tarayıcıya aktarım.** `scripts/train_model.py`; ölçekleyicinin ortalama ve standart sapmalarını, 368 destek vektörünü, ikili katsayıları (αᵢ), kesişim değerini (b), RBF γ parametresini ve Platt ölçekleme katsayılarını (A, B) JSON'a yazar. `src/lib/model.js` karar fonksiyonunu doğrudan hesaplar:

```
f(x) = Σ αᵢ · exp(−γ‖svᵢ − z‖²) + b        z = (x − μ) / σ
P(Parkinson) = 1 / (1 + exp(A·f − B))
```

**Doğrulama.** `npm run verify` şunları kontrol eder:

- 151 test örneğinde karar fonksiyonu farkı en fazla 3,5×10⁻⁶ ve sınıf tahminleri %100 aynı.
- İki örnek ses dosyasında 19 özelliğin tamamı Python ile 10⁻⁶ hassasiyetle aynı.

Olasılıklarda en fazla 0,003'lük bir fark kalır. Sebebi, libsvm'in iki sınıflı olasılığı kapalı Platt formülü yerine yinelemeli bir yöntemle (pairwise coupling) yaklaşık hesaplamasıdır.

Ayrıntılar ve grafikler uygulamadaki **Model ve Veri** sayfasındadır.

## Yapay zekanın geliştirmede kullanımı

Geliştirme boyunca **Claude (Claude Code)** yapay zeka asistanı kullanıldı. Her aşamadan örnek istemler ve sonuçları [`docs/YAPAY_ZEKA_KULLANIMI.md`](docs/YAPAY_ZEKA_KULLANIMI.md) dosyasında ve uygulamanın **Proje** sayfasında yer alıyor. Kısa özet:

| Aşama | Yapay zekanın rolü |
| --- | --- |
| **Planlama** | Proje fikirleri karşılaştırıldı. Ekranlar (13 rota), oturum veri modeli ve LocalStorage anahtarları birlikte tasarlandı |
| **Model aktarımı** | scikit-learn modelini JSON'a aktaran betik ve JavaScript karar fonksiyonu üretildi |
| **Bileşen üretimi** | Kayıt bileşeni, test bileşenleri, grafikler ve sayfalar istemlerle üretilip düzenlendi |
| **Hata ayıklama** | Platt ölçeklemesindeki işaret hatası, Chrome'da `scrollTo`'nun Promise döndürmesinden kaynaklanan React hatası, sıfır genişlikli SVG gradyanı, ibre dönme merkezi ve mobilde yatay taşma bulunup düzeltildi |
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

- **Sunucu yoktur.** Ses kaydı, özellik çıkarımı ve model tahmini kullanıcının tarayıcısında yapılır.
- **Ses dosyası saklanmaz.** Yalnızca hesaplanan sayısal ölçümler kaydedilir.
- Veriler **LocalStorage**'da tutulur:

  | Anahtar | İçerik |
  | --- | --- |
  | `sesnabzi:sessions` | Test oturumları |
  | `sesnabzi:profile` | Profil |
  | `sesnabzi:settings` | Tema ve kayıt süresi |

- Kullanıcı verilerini JSON olarak yedekleyebilir, başka bir cihaza taşıyabilir veya tek tıkla silebilir.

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
| 7. Dokümantasyon ve teslim | Bu README, ekran görüntüleri, public GitHub deposu, Vercel canlı linki |
| HTML temelleri | Anlamsal etiketler, erişilebilir formlar, ARIA, SVG |
| CSS temelleri ve kütüphane | Tailwind CSS 4, özel tema, koyu mod, animasyonlar, yazdırma stilleri |
| JavaScript temelleri ve kütüphane | FFT, MFCC ve SVM saf JS ile yazıldı. Web Audio, Worker ve Canvas kullanıldı |
| React temelleri | Bileşenler, Context, özel kancalar, Router, lazy/Suspense |
| İstem yazma ve kod doğrulama | `docs/YAPAY_ZEKA_KULLANIMI.md`, `npm run verify` |
| YZ destekli hata ayıklama ve dokümantasyon | Hata günlüğü, eleştirmen turları (`docs/DEGERLENDIRME.md`) |
| GitHub ve sürüm kontrolü | Anlamlı mesajlarla adım adım commit geçmişi |
| Canlıya alma | Vercel |

## Sınırlılıklar

- Veri seti klinik ortamda profesyonel mikrofonlarla toplanmıştır. Telefon ve dizüstü mikrofonları özellikle **ses şiddeti** ve **MFCC** değerlerini farklı ölçebilir.
- Veri setinin %75'i Parkinson kaydıdır. Model `class_weight="balanced"` ile dengelense de belirsiz durumlarda Parkinson yönüne eğilim gösterebilir.
- Spiral, parmak vurma ve anket skorları literatürdeki bilinen bulgulara dayanan **sezgisel (heuristic)** ölçümlerdir. Eğitilmiş model değildirler ve klinik olarak doğrulanmamışlardır.
- SesNabzı bir tıbbi cihaz değildir ve tanı koymaz. Belirtileri olan herkes bir nöroloji uzmanına başvurmalıdır.

---

<sub>Web Geliştirme ve Yapay Zeka eğitim programı proje çalışmasıdır. React + Vite + Tailwind CSS ile geliştirilmiştir.</sub>
