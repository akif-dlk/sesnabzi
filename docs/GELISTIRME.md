# SesNabzı: geliştirici rehberi

README'yi kısa tutmak için ayrıntılı özellik listesi, komutlar, proje yapısı ve yayın adımları burada.

## Özellikler (ayrıntılı)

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

## Kurulum ve komutlar

**Gereksinimler:** Node.js 22.12+ (geliştirmede 24 kullanıldı; Vitest 22.12 altını desteklemiyor). Modeli yeniden eğitmek isterseniz Python 3.10+ da gerekir.

```bash
# 1) Depoyu klonlayın
git clone https://github.com/akif-dlk/sesnabzi.git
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

## Yayına alma (Vercel)

1. Projeyi GitHub'da **public** bir depoya yükleyin:
   ```bash
   git remote add origin https://github.com/akif-dlk/sesnabzi.git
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

## Yapay zekanın geliştirmede kullanımı (aşama aşama)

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
