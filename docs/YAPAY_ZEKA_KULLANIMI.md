# Yapay Zekanın Geliştirmede Kullanımı

Bu belge, SesNabzı geliştirilirken yapay zeka asistanına **hangi istemlerin verildiğini** ve çıktının **nasıl doğrulandığını** kaydeder.

**Kullanılan araç:** Claude (Claude Code), Anthropic.

**Başlangıç noktası:** "Yapay Zeka İçin Basitleştirilmiş Python" eğitiminde Google Colab'da geliştirdiğim, sesten Parkinson tespiti yapan bir model (StandardScaler + SVC) elimdeydi. Projenin fikri, mimarisi ve kullanılacak teknolojiler istemlerde baştan belirtildi; yapay zeka bunları uygulamaya döktü.

**Temel ilke:** Yapay zekanın ürettiği kod doğrulanmadan kabul edilmedi:

| Parça | Otomatik kontrol |
| --- | --- |
| Model ve ses analizi | `npm run verify` |
| Saf fonksiyonlar (skorlama, depolama, spiral, vurma, model) | `npm test` (Vitest) |
| Belgelerdeki model sayıları | `npm run check-docs` |
| Bütün sayfalar | `npm run screenshots` |
| Kod kalitesi | `npm run lint` |

---

## 1. Proje ve mimari

**İstem:**

> "Elimde Python'da eğittiğim, sesten Parkinson tespiti yapan bir SVM modeli var. React + Vite + Tailwind CSS ile bu modeli kullanan bir Parkinson ön tarama web uygulaması yaz. Sunucu olmasın: model tarayıcıda JavaScript ile çalışsın, veriler LocalStorage'da tutulsun, Vercel'de yayınlanacak."

**Sonuç:**

- Uygulamanın iskeleti bu mimariye göre kuruldu: 13 rota (ana sayfa, test merkezi, tam tarama, dört test, sonuç, geçmiş, model, rehber, proje, ayarlar).
- **Oturum veri modeli:** `{ id, createdAt, kind, voice?, spiral?, tapping?, survey?, combined }`.
- **LocalStorage anahtarları:** `sesnabzi:sessions`, `sesnabzi:profile`, `sesnabzi:settings`.
- Modelin tarayıcıda çalışması sayesinde ses verisi cihazdan hiç çıkmıyor.

## 2. Modelin entegrasyonu (Python → JavaScript)

**İstem:**

> "scikit-learn'deki StandardScaler + SVC (RBF) modelimi tarayıcıda çalıştır. Destek vektörlerini, katsayıları ve Platt parametrelerini JSON'a aktaran bir Python betiği ve JavaScript'te aynı karar fonksiyonunu yaz."

**Sonuç:**

- `scripts/train_model.py` modeli eğitir ve dışa aktarır: 480 destek vektörü, `dual_coef_`, `intercept_`, `_gamma`, `probA_`, `probB_` (yaklaşık 80 KB'lık bir JSON). Güncelliği `npm run check-docs` denetler.
- `src/lib/model.js` RBF çekirdeği, karar fonksiyonu ve Platt olasılığını saf JavaScript'le hesaplar.

**İstem:**

> "Colab defterimdeki `sesten_ozellik_cikar` ve `mfcc_cikar` fonksiyonlarını (perde, Jitter, Shimmer, HNR, NHR, 13 MFCC) bağımlılıksız JavaScript'e çevir. numpy ve scipy ile aynı sonucu versin."

**Sonuç:** FFT, mel filtre bankası, DCT-II, pencereleme ve tepe interpolasyonu `src/lib/audio/features.js` ve `fft.js` dosyalarında saf JavaScript ile yazıldı.

**Doğrulama:** `scripts/verify.mjs` 153 test örneğinde JS ile Python'u karşılaştırır: karar fonksiyonundaki en büyük fark 2×10⁻⁶'nın altında, sınıf uyuşmazlığı yok. İki örnek ses dosyasında 19 özelliğin tamamı Python ile 10⁻⁶ hassasiyetle aynı.

## 3. Arayüz bileşenleri

| Bileşen | İstem |
| --- | --- |
| `VoiceTest` | "React ile mikrofon kayıt bileşeni yaz: 3-2-1 geri sayım, canlı ses dalgası, anlık perde göstergesi. MediaRecorder değil, AudioWorklet ile ham PCM al." |
| `SpiralTest` | "Canvas ve Pointer Events ile Arşimet spirali çizim testi yaz. Sapma, titreme ve hız değişkenliğini ayrı saf fonksiyonlarda hesapla." |
| `TappingTest` | "15 saniyelik iki hedefli parmak vurma testi yaz; F/J tuşlarıyla da çalışsın." |
| `History` | "Geçmiş sayfası için trend grafiği, etkinlik takvimi ve CSV/JSON dışa aktarma ekle." |
| `useSaveSession` | "Test sonucunu LocalStorage'a kaydeden bir React kancası yaz; okurken şemayı doğrula." |

**Neden AudioWorklet?** `MediaRecorder` sesi Opus veya AAC ile sıkıştırır; sıkıştırma Jitter ve Shimmer gibi mikro düzeydeki düzensizlikleri bozar. Bu yüzden istemde ham PCM açıkça istendi.

## 4. Arayüzdeki açıklama metinleri

**İstem:**

> "Sonuç sayfasında her ses ölçümünün (Jitter, Shimmer, HNR, MFCC) ne anlama geldiğini teknik olmayan bir dille açıklayan kısa metinler yaz. Sonucun tanı olmadığını ve skor bantlarının ne anlama geldiğini açıkça belirt."

**Sonuç:** Ölçüm kartlarındaki açıklamalar, skor bantlarının anlamı, "tek ölçüm kararlı değildir" notu, kayıt ipuçları, Parkinson rehberi sayfası ve Ayarlar'daki KVKK aydınlatma metni bu şekilde yazıldı (`src/data/content.js`, `src/components/tests/`).

## 5. Ek özellik önerileri

**İstem:**

> "Bu ön tarama uygulamasına kullanıcıya fayda sağlayacak ek özellikler öner."

**Önerilip eklenenler:**

- Sesin yanında üç tamamlayıcı test: spiral çizim, parmak vurma ve belirti anketi; hepsinin **birleşik skorda** toplanması (ses %45, anket %25, spiral %15, parmak vurma %15).
- Geçmiş paneli ve önceki teste göre değişim.
- Model sayfasında kaydırıcılarla canlı tahmin yapılan "Ne olur?" laboratuvarı.
- Yazdırılabilir sonuç raporu, koyu tema, JSON yedekleme ve geri yükleme.
- Gürültülü, kırpılmış ya da çok kısa kayıtların skora katılmaması.

## 6. Hata ayıklama

| Belirti | Kök neden | Çözüm |
| --- | --- | --- |
| JS olasılıkları Python'dan çok farklı, karar değeri aynı | Platt ölçeklemesinde işaret kuralı | `P = 1/(1+exp(A·f−B))` |
| Sayfa değişiminde React "destroy is not a function" hatası | Yeni Chrome'da `window.scrollTo` bir Promise döndürüyor; React onu temizleme fonksiyonu sanıyor | Efekt gövdesi süslü parantezle yazıldı |
| Sonuç sayfasındaki ses dalgası boş | Sıfır genişlikli çizgide `objectBoundingBox` gradyanı çizilemiyor | `gradientUnits="userSpaceOnUse"` |
| Mobilde sayfalar yatay kayıyor | Grid hücrelerinin varsayılan `min-width: auto` değeri | `.grid > * { min-width: 0 }`; `screenshots.mjs` taşmayı otomatik ölçüyor |
| Derleme uyarısı: "INEFFECTIVE_DYNAMIC_IMPORT" | `features.js` hem statik hem dinamik içe aktarılıyordu | Canlı perde ölçümü `livePitch.js`'e taşındı |

## 7. Dokümantasyon

**İstem:**

> "Proje için README yaz: proje açıklaması, kullanılan teknolojiler, kurulum adımları, canlı link ve ekran görüntüleri olsun. Kısa tut; model ayrıntılarını ayrı bir belgeye koy."

**Sonuç:** README (yaklaşık 1000 kelime), model ayrıntıları için [`MODEL.md`](MODEL.md) ve geliştirici rehberi [`GELISTIRME.md`](GELISTIRME.md) yapay zeka taslağından düzenlendi. Ekran görüntüleri `npm run screenshots` ile otomatik üretiliyor. Belgelerdeki model sayıları (doğruluk, AUC, bantlar, destek vektörü sayısı) `scripts/check-docs.mjs` ile `model.json`'a karşı otomatik denetleniyor; model yeniden eğitilip belge güncellenmezse denetim başarısız oluyor.

---

## Yapay zekanın yanıldığı yerler ve öğrendiklerim

- **Platt işareti:** İlk denemelerde olasılık formülünün işareti yanlıştı; hata ancak Python ile otomatik karşılaştırma yapılınca fark edildi. Model aktarımında test vektörü olmadan yazılan kod güvenilir değildir.
- **Kolay yol her zaman doğru yol değil:** `MediaRecorder` çalışır ama ölçümün geçerliliğini bozar. "Çalışan" kodu almak kolaydır; "doğru ölçen" kodu istemek alan bilgisi gerektirir.
- **Kişi sızıntısı (%87 → %68):** İlk eğitim betiği satır bazlı rastgele bölme yapıyordu. Veri setinde her kişinin üç kaydı olduğu için aynı kişi hem eğitimde hem testte kalıyordu. Kişi bazlı bölmeyle dengeli doğruluk %68'e indi.
- **Kazanç bağımlılığı:** En önemli özellik "ses şiddeti" çıkmıştı; bu mikrofonun uzaklığına bağlı bir ölçüm artefaktıydı. Kazanca bağlı özellikler modelden çıkarıldı.
- **Aynı sonucu vermek doğru ölçmek değildir:** JS ile Python'un birebir aynı olması iki kopyanın aynı olduğunu gösteriyordu, doğru ölçtüğünü değil. Bilinen jitter ve shimmer ile sentezlenen seslerde eski yöntemin değerleri olduğundan düşük ölçtüğü görüldü; döngü bazlı ölçüme geçildi.
- **Sessiz sayısal hata:** Testlerdeki rastgele sayı üreteci JavaScript'te 2⁵³'ü aşan çarpım yüzünden kendini tekrarlıyordu; "beyaz gürültü" sanılan sinyal periyodikti.
- **Sezgisel skorlar:** Spiral, parmak vurma ve anket eşikleri literatürden seçildi; eğitilmiş model değildir. Bu durum hem arayüzde hem README'de açıkça yazılı.
