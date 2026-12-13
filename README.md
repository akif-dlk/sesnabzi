# SesNabzı — Yapay Zeka Destekli Parkinson Ön Tarama

> Ses kaydı, spiral çizim, parmak vurma ve belirti anketiyle **tamamen tarayıcıda** çalışan, sonuçları zaman içinde takip etmeyi sağlayan bir web uygulaması.
> **Tıbbi tanı koymaz.** Eğitim amaçlı bir ön tarama ve kişisel takip aracıdır.

**Canlı demo:** `CANLI_ADRES` _(Vercel'e yüklendikten sonra eklenecek)_
**Depo:** https://github.com/akif-dlk/sesnabzi

![SesNabzı ana sayfa](docs/screenshots/ana-sayfa.webp)

## Bir bakışta

- 5 saniyelik bir "Aaaa" kaydından ses ölçümleri çıkarılır ve bir **yapay zeka modeli (SVM)** risk skoru hesaplar.
- Ses kaydı ve model **tarayıcıda** çalışır; ses hiçbir sunucuya gönderilmez.
- Spiral çizim, parmak vurma ve belirti anketi sesle birlikte bir **birleşik skorda** toplanır.
- Sonuçlar yazdırılabilir raporda görülür, geçmiş panelinde zaman içinde izlenir.
- Model yeni kişilerde **%68 dengeli doğruluk** gösterir: sonuç bir yönlendirme sinyalidir, tanı değildir.

## Proje açıklaması

Parkinson hastalarının çoğunda ses kısılır, monotonlaşır ve titrekleşir; bu değişiklikler bazen diğer belirtilerden önce görülür. SesNabzı, kullanıcının sesinden Jitter, Shimmer, HNR, NHR ve MFCC gibi akustik ölçümler çıkarır ve bunları 252 kişiden alınmış klinik ses kayıtlarıyla eğitilmiş bir modele verir.

Proje, "Yapay Zeka İçin Basitleştirilmiş Python" eğitiminde Google Colab'da geliştirilen Parkinson ses modelinin (StandardScaler + SVC) herkesin kullanabileceği bir web uygulamasına dönüştürülmüş hâlidir. Model Python'da eğitilip JSON'a aktarılır; tahmin **sunucu olmadan, JavaScript ile** yapılır.

## Özellikler

- 🎙️ **Ses analizi:** mikrofon kaydı (geri sayım, canlı ses dalgası), dosya yükleme veya örnek sesle deneme; gürültülü, kırpılmış ya da çok kısa kayıtlar skora katılmaz
- 🌀 **Spiral çizim** ve 👆 **parmak vurma** testleri (fare, dokunmatik, kalem, klavye)
- 📋 **Belirti anketi:** 13 madde, her maddenin klinik kaynağı gösterilir
- 📊 **Sonuç raporu:** risk göstergesi, ses profili, perde eğrisi, önceki teste göre değişim, yazdırma/PDF
- 📈 **Geçmiş paneli:** trend grafiği, etkinlik takvimi, CSV/JSON dışa aktarma
- 🔬 **Model ve Veri:** karmaşıklık matrisi, ROC eğrisi, özellik önemi ve kaydırıcılarla canlı tahmin yapılan "Ne olur?" laboratuvarı
- ♿ Erişilebilirlik (klavye, ekran okuyucu, hareket azaltma), koyu tema, mobil uyumlu tasarım

Ayrıntılı liste: [docs/GELISTIRME.md](docs/GELISTIRME.md).

## Ekran görüntüleri

| Sonuç raporu | Geçmiş paneli |
| --- | --- |
| ![Sonuç raporu](docs/screenshots/sonuc-raporu.webp) | ![Geçmiş paneli](docs/screenshots/gecmis-paneli.webp) |

| Ses testi | Mobil |
| --- | --- |
| ![Ses testi](docs/screenshots/ses-testi.webp) | ![Mobil görünüm](docs/screenshots/mobil-ana-sayfa.webp) |

Diğer görüntüler [`docs/screenshots/`](docs/screenshots) klasöründe (`npm run screenshots` ile otomatik üretilir).

## Kullanılan teknolojiler

| Katman | Teknoloji |
| --- | --- |
| Arayüz | React 19, Vite 8, React Router 7 |
| Stil ve animasyon | Tailwind CSS 4, Framer Motion |
| Grafik ve simge | Recharts, Lucide React |
| Tarayıcı API | Web Audio (AudioWorklet), Web Worker, Canvas, LocalStorage |
| Model eğitimi | Python, scikit-learn, pandas |
| Kalite | oxlint, Vitest, JS = Python doğrulaması, GitHub Actions |
| Yayın | GitHub, Vercel |
| Yapay zeka asistanı | Claude (Claude Code) |

## Kurulum ve çalıştırma

Gereksinim: Node.js 22.12 veya üstü.

```bash
git clone https://github.com/akif-dlk/sesnabzi.git
cd sesnabzi
npm install
npm run dev      # http://localhost:5173
```

`npm run build` üretim derlemesi, `npm test` birim testleri, `npm run check` tüm denetimler (lint, test, doğrulama, derleme). Diğer komutlar ve modeli yeniden eğitme: [docs/GELISTIRME.md](docs/GELISTIRME.md).

> Mikrofon yalnızca **https** veya **localhost** üzerinde çalışır.

## Yapay zeka modeli

Parkinson ses veri setinde (Sakar ve ark., 2019; 252 kişi, 755 kayıt) eğitilmiş, RBF çekirdekli bir **Destek Vektör Makinesi**. Modele 16 ölçüm girer: Jitter, Shimmer, HNR, NHR ve MFCC 1–12. Mikrofon kazancına ve cinsiyete bağlı ölçümler bilerek çıkarıldı. Aynı kişinin kayıtları hiçbir zaman hem eğitimde hem testte bulunmaz (kişi bazlı bölme).

| | |
| --- | --- |
| **Yeni bir kişide beklenen başarı** (kişi bazlı iç içe 5 katlı CV) | dengeli doğruluk %68, AUC 0,77 |
| **Herkese "Parkinson" diyen model** | ham doğruluk %74,6 (bu yüzden ham doğruluk manşet metrik değildir) |
| **Tekrar ölçüm** | aynı kişinin iki kaydı arasındaki farkın gerçek değişim sayılması için ≥ 30 puan gerekir |
| **Bantlar** | "Orta" sonuç bilgi taşımaz; "Düşük" sonuç hastalığı dışlamaz |

Tüm sayılar, skor bantları, doğrulama ve ölçüm ayrıntıları: [docs/MODEL.md](docs/MODEL.md).

## Yapay zekanın geliştirmede kullanımı

Geliştirmede **Claude (Claude Code)** kullanıldı: planlama, model aktarımı, bileşen üretimi, hata ayıklama ve dokümantasyon. Üretilen kod körü körüne kabul edilmedi; Python'a karşı otomatik doğrulama ve tarayıcıda uçtan uca test yazıldı. Bir "üniversite hocası" rolündeki eleştirmen ajan projeyi turlar hâlinde inceledi ve her bulgu ayrı commit'lerle düzeltildi.

- Örnek istemler ve sonuçları: [docs/YAPAY_ZEKA_KULLANIMI.md](docs/YAPAY_ZEKA_KULLANIMI.md)
- İnceleme turları: [docs/DEGERLENDIRME.md](docs/DEGERLENDIRME.md)

## Veri saklama ve gizlilik

Sunucu yoktur. Ses dosyası saklanmaz; yalnızca hesaplanan ölçümler tarayıcının **LocalStorage**'ında tutulur. Kullanıcı verilerini yedekleyebilir, taşıyabilir veya tek tıkla silebilir. Yazı tipleri dahil hiçbir dosya üçüncü taraf sunucudan yüklenmez.

## Yönergeye uygunluk

| Yönerge | Projedeki karşılığı |
| --- | --- |
| Teknoloji seçimi | React (Vite), LocalStorage, Vercel |
| Yapay zeka aracı ve planlama | Claude Code ile fikir, ekranlar ve veri modeli planlandı |
| Geliştirme ve fikir üretme | Bileşen üretimi, hata ayıklama, kod açıklama ve stil önerileri yapay zekayla |
| HTML, CSS, JavaScript, React | Anlamsal HTML ve ARIA; Tailwind ve koyu tema; FFT, MFCC ve SVM saf JS ile; Context, kancalar, Router |
| İstem yazma ve kod doğrulama | `docs/YAPAY_ZEKA_KULLANIMI.md`, `npm run verify`, `npm test` |
| GitHub ve sürüm kontrolü | Her inceleme turu ayrı commit'lerde; pre-commit kancası ve CI |
| Canlıya alma | `vercel.json` hazır (SPA yönlendirmesi, güvenlik başlıkları) |

## Sınırlılıklar

- **Orta düzey başarı:** Parkinson kayıtlarının yaklaşık üçte biri kaçırılır.
- **Cihaz farkı:** veri seti klinik mikrofonla toplandı; telefon mikrofonlarında doğrulama yapılmadı.
- **Perde ve cinsiyet:** kalın sesli kişiler daha yüksek skor alabilir.
- **Tekrar ölçüm:** kişilerin %31'inde aynı oturumdaki üç kayıt farklı bantlara düştü; tek ölçüme göre karar verilmemeli.
- **Sezgisel testler:** spiral, parmak vurma ve anket skorlarının eşik ve ağırlıkları tasarım kararıdır, veriyle doğrulanmamıştır.

Tüm sınırlılıklar ve kaynaklar: [docs/MODEL.md](docs/MODEL.md). SesNabzı bir tıbbi cihaz değildir; belirtileri olan herkes bir nöroloji uzmanına başvurmalıdır.

---

<sub>Web Geliştirme ve Yapay Zeka eğitim programı proje çalışmasıdır.</sub>
