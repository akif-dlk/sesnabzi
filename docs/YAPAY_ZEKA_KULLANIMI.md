# Yapay Zekanın Geliştirmede Kullanımı

Bu belge, SesNabzı geliştirilirken yapay zeka asistanının **hangi aşamada, hangi istemle ve nasıl** kullanıldığını kaydeder. Ayrıca üretilen çıktının **nasıl doğrulandığını** anlatır.

**Kullanılan araç:** Claude (Claude Code), Anthropic. Terminal ve IDE içinde çalışan, dosya okuyup yazabilen ve komut çalıştırabilen bir kodlama asistanı.

**Temel ilke:** Yapay zekanın ürettiği kod, doğrulanmadan kabul edilmedi. Her kritik parçanın bir otomatik kontrolü vardır:

| Parça | Otomatik kontrol |
| --- | --- |
| Model ve ses analizi | `npm run verify` |
| Saf fonksiyonlar (skorlama, depolama, spiral, vurma, model) | `npm test` (Vitest) |
| Belgelerdeki model sayıları | `npm run check-docs` |
| Bütün sayfalar | `npm run screenshots` |
| Kod kalitesi | `npm run lint` |
| Hepsi birden (CI'da; pre-commit kancası bunu commit'e girecek içerikte çalıştırır: `npm run check-staged`) | `npm run check` |

---

## 1. Fikir ve planlama

**İstem (özet):**

> "Web geliştirme ve yapay zeka yönergesine birebir uyan proje fikirleri öner. Projenin her detayına hakim olabileceğim, yönergedeki proje çıktılarının hepsini karşılayan bir fikir olsun."

**Sonuç**

- Yapay zeka beş fikir önerdi; her biri yönergedeki zorunlu teknolojilerle karşılaştırıldı.
- Önceki Python projesindeki Parkinson ses modelini web'e taşıyan "Ses Sağlığı Günlüğü" seçildi. Seçimin gerekçesi, modelin ve verinin zaten bilinmesi ve projenin her detayına hakim olunabilmesiydi.
- Seçimden sonra yapay zekayla birlikte planlananlar:
  - **13 rota:** ana sayfa, test merkezi, tam tarama, dört ayrı test, sonuç, geçmiş, model, rehber, proje, ayarlar.
  - **Oturum veri modeli:** `{ id, createdAt, kind, voice?, spiral?, tapping?, survey?, combined }`.
  - **LocalStorage anahtarları:** `sesnabzi:sessions`, `sesnabzi:profile`, `sesnabzi:settings`.
  - **Birleşik skor ağırlıkları:** ses %45, anket %25, spiral %15, parmak vurma %15. Yapılmayan testlerde ağırlıklar yeniden dağıtılır.

**Mimari karar:** Model için sunucu tarafında bir Python API'si kurmak da mümkündü. Bunun yerine model tarayıcıya taşındı. Böylece yönergedeki "LocalStorage + Vercel" yapısına uyuluyor ve ses verisi cihazdan hiç çıkmıyor.

## 2. Model aktarımı (Python → JavaScript)

**İstem:**

> "scikit-learn'deki StandardScaler + SVC (RBF) modelini tarayıcıda çalıştırmak istiyorum. Destek vektörlerini, katsayıları ve Platt parametrelerini JSON'a aktaran bir betik ve JavaScript'te aynı karar fonksiyonunu yaz."

**Sonuç:**

- `scripts/train_model.py` modeli eğitir ve dışa aktarır: 480 destek vektörü, `dual_coef_`, `intercept_`, `_gamma`, `probA_`, `probB_`. Bunlar yaklaşık 80 KB'lık bir JSON dosyasına yazılır. (Sayılar güncel modele aittir; ilk sürümde 368 destek vektörü vardı. Güncelliği `npm run check-docs` denetler.)
- `src/lib/model.js` RBF çekirdeği, karar fonksiyonu ve Platt olasılığını saf JavaScript'le hesaplar.

**Doğrulama:** `scripts/verify.mjs` 153 test örneğinde JS ile Python'u karşılaştırır.

- Karar fonksiyonundaki en büyük fark 2×10⁻⁶'nın altında.
- Sınıf uyuşmazlığı yok.

## 3. Ses özelliklerinin JavaScript'e aktarılması

**İstem:**

> "Colab defterimdeki `sesten_ozellik_cikar` ve `mfcc_cikar` fonksiyonlarını (otokorelasyonla perde, Jitter, Shimmer, HNR, NHR, 13 MFCC) bağımlılıksız JavaScript'e çevir. numpy ve scipy ile aynı sonucu vermeli."

**Sonuç:**

- FFT, mel filtre bankası, DCT-II (ortho), Hanning ve Hamming pencereleri ile parabolik tepe interpolasyonu sıfırdan yazıldı.
- Kod `src/lib/audio/features.js` ve `src/lib/audio/fft.js` dosyalarında.

**Doğrulama:**

- İki örnek ses dosyasında 19 özelliğin tamamı Python ile 10⁻⁶ hassasiyetle aynı.
- Uyuşmayan özellik olursa `npm run verify` hata koduyla çıkar.

## 4. Bileşen üretimi

Bileşenler tek tek istemlerle üretildi, sonra elle düzenlendi.

| Bileşen | Örnek istem (özet) |
| --- | --- |
| `VoiceTest` | "Mikrofon kayıt bileşeni: 3-2-1 geri sayım, canlı dalga, anlık perde, seviye uyarısı. MediaRecorder değil, AudioWorklet ile ham PCM al; tarayıcının yankı ve gürültü engellemesini kapat." |
| `SpiralTest` | "Canvas ve Pointer Events ile Arşimet spirali çizim testi. Fare, dokunmatik ve kalemle çalışsın. Sapma, titreme ve hız değişkenliği hesapla; hesaplamaları DOM'dan ayrı saf fonksiyonlara koy." |
| `TappingTest` | "15 saniyelik iki hedefli parmak vurma testi. F/J tuşlarıyla da çalışsın. Ritim düzensizliği ve yorulmayı ölç." |
| `ModelPage` | "Karmaşıklık matrisi, ROC eğrisi, özellik önemi ve kaydırıcılarla canlı tahmin yapan bir 'Ne olur?' laboratuvarı." |
| `History` | "Trend grafiği (risk bantları ile), GitHub tarzı etkinlik takvimi, filtre, arama, CSV/JSON dışa aktarma." |

**Neden AudioWorklet?** Tarayıcıda ses kaydının en kolay yolu `MediaRecorder`'dır, ama bu API sesi Opus veya AAC ile sıkıştırır. Sıkıştırma, Jitter ve Shimmer gibi mikro düzeydeki düzensizlikleri bozar. Bu yüzden istemde ham PCM alan AudioWorklet açıkça istendi.

## 5. Yapay zeka destekli hata ayıklama

Aşağıdaki hatalar yapay zekayla birlikte bulundu ve düzeltildi.

| Belirti | Kök neden | Çözüm |
| --- | --- | --- |
| JS olasılıkları Python'dan çok farklı (0,05 ve 0,23), ama karar değeri aynı | Platt ölçeklemesinde işaret kuralı. libsvm ilk sınıfın olasılığını verir ve scikit-learn karar değerinin işaretini ters çevirir | `P = 1/(1+exp(A·f−B))`. Kalan küçük fark (5×10⁻³ toleransın altında) libsvm'in yinelemeli hesaplamasından kaynaklanıyor ve belgelendi |
| Sayfa değişiminde React "destroy is not a function" hatası | Yeni Chrome'da `window.scrollTo` bir Promise döndürüyor. Ok fonksiyonu bunu `useEffect`'ten döndürünce React onu temizleme fonksiyonu sanıyor | Efekt gövdesi süslü parantezle yazıldı |
| Sonuç sayfasındaki ses dalgası boş görünüyor | SVG gradyanı `objectBoundingBox` birimindeydi. Sıfır genişlikli dikey çizgilerde gradyan çizilemiyor | `gradientUnits="userSpaceOnUse"` |
| Risk göstergesinin ibresi merkezden kayarak dönüyor | Framer Motion, `<g>` öğesini kendi sınırlayıcı kutusunun ortası etrafında döndürüyor | Kutu ortası dönme merkezine denk gelsin diye görünmez bir yardımcı çizgi eklendi |
| Mobilde sayfalar yatay kayıyor (390 px'de 599 px'e kadar) | Grid hücrelerinin varsayılan `min-width: auto` değeri, kod parçaları ve tablolar yüzünden hücreleri genişletiyor. Ayrıca `hidden sm:inline-flex` sınıfları çakışıyordu | `.grid > * { min-width: 0 }`, sarmalayıcı `span`, uzun metinlerde `break-words`. `screenshots.mjs` artık taşmayı otomatik ölçüyor |
| Örnek geçmişte spiral ve parmak vurma grafikleri boş | Demo verisi sabit sayılardan oluşuyordu; `path`, `residuals` ve `intervals` alanları yoktu | Demo verisi sentetik çizim ve vuruşlar üretip uygulamanın gerçek analiz fonksiyonlarından (`analyzeSpiral`, `computeTappingMetrics`) geçiriyor |
| Derleme uyarısı: "INEFFECTIVE_DYNAMIC_IMPORT" | `features.js` hem statik hem dinamik içe aktarılıyordu | Canlı perde ölçümü ayrı bir dosyaya (`livePitch.js`) taşındı |

## 6. Doğrulama araçları (yapay zekayla yazıldı, sonuçları elle incelendi)

- **`scripts/verify.mjs`:** JavaScript ve Python sonuçlarının eşitliği (model ve ses özellikleri).
- **`scripts/screenshots.mjs`:**
  - Görünmez Chrome'u Chrome DevTools Protokolü ile yönetir.
  - Örnek verileri yükler; 13 sayfayı ve 404 sayfasını (toplam 14 adres) gezer.
  - Konsol hatalarını ve mobilde yatay taşmayı raporlar.
  - README için masaüstü, koyu tema ve mobil ekran görüntülerini üretir.
- **`npm run lint`:** oxlint ile kod denetimi.

## 7. Kod incelemesi: "Eleştirmen hoca" ajanı

Geliştirmenin sonunda ayrı bir yapay zeka ajanına aşağıdaki rol verildi. Ajan, geliştirme konuşmasını görmeden yalnızca dosyaları okudu.

> "Bir üniversitede Web Geliştirme ve Yapay Zeka dersini veren, titiz bir öğretim üyesisin. Bu projeyi yönergeye, kod kalitesine, erişilebilirliğe ve bilimsel dürüstlüğe göre incele. Eksikleri sert ama yapıcı biçimde listele ve not ver."

İncelemeler turlar hâlinde yapıldı. Her turun bulguları, yapılan düzeltmeler ve verilen not [`DEGERLENDIRME.md`](DEGERLENDIRME.md) dosyasındadır. Her tur ayrı bir commit olarak git geçmişinde görülebilir.

## 8. Dokümantasyon

README, bu belge ve uygulamadaki **Proje** sayfası yapay zeka taslağından düzenlendi. Model metrikleri (doğruluk, AUC, bantlar, destek vektörü sayısı) `scripts/check-docs.mjs` ile `model.json`'a karşı **otomatik** denetlenir. Tur 4'e kadar kanca bunu diskteki dosyalarda yapıyordu; tur 3'ün 7 commit'inin 6'sı tek başına bu denetimden geçmiyordu (iş bitip sonradan bölünmüştü). Tur 4'ten itibaren kanca index'i geçici bir klasöre çıkarıp orada denetliyor; CI da push'taki her commit'i ayrı ayrı deniyor. Bu denetimin kapsamı dışındaki sayılar (ör. test sayısı, doğrulama farkı) değerlendirme turu 3'te iki kez bayatladığı için belgelerden çıkarıldı; yerine komutun kendisi gösteriliyor.

Eleştirmen turu 1'den sonra README'deki eski metrikler (%87,4 doğruluk, 0,931 AUC) iyimser oldukları anlaşıldığı için değiştirildi; eski değerler ve nedenleri README'nin "Karşılaştırma" satırında ve [`DEGERLENDIRME.md`](DEGERLENDIRME.md)'de duruyor.

---

## Yapay zekanın yanıldığı yerler ve öğrendiklerim

- **Platt işareti:** İlk iki denemede olasılık formülünün işareti yanlıştı. Hata, ancak Python ile otomatik karşılaştırma yapılınca fark edildi. Ders: model aktarımında *test vektörü olmadan* yazılan kod güvenilir değildir.
- **Kolay yol her zaman doğru yol değil:** `MediaRecorder` gibi yaygın çözümler teknik olarak çalışır, ama ölçümün bilimsel geçerliliğini bozabilir. Yapay zekadan "çalışan" kod almak kolaydır; "doğru ölçen" kodu istemek alan bilgisi gerektirir.
- **Kişi sızıntısı (%87 → %70):** Yapay zekanın ilk yazdığı eğitim betiği satır bazlı rastgele bölme yapıyordu. Eleştirmen ajan, veri setinde her kişinin üç kaydı olduğunu fark etti. Kişi bazlı bölmeyle doğruluk %70'e indi. Ders: veri setinin yapısını anlamadan yapılan doğrulama, sayıyı şişirir.
- **Kazanç bağımlılığı:** En önemli özellik "ses şiddeti" çıkmıştı ve bu, mikrofonun uzaklığına bağlıydı. Yapay zeka bunu "önemli özellik" olarak sunmuştu; gerçekte bir ölçüm artefaktıydı. Çözüm: kazanca bağlı özellikleri çıkarıp `verify`'a kazanç testi eklemek.
- **Kesme sınırları:** HNR hesaplamasındaki 0,995 üst sınırı, temiz sesleri 23 dB'de kesiyordu. Kod "çalışıyordu", ama ölçüm yanlıştı. Örnek sesin değerinin tam sınıra (22,99) denk gelmesi ipucuydu.
- **Totolojik testler (tur 3):** "Fo değişse de skor değişmez" testi, modelin zaten okumadığı bir alanı değiştiriyordu; her zaman geçerdi. Gerçek sesin perdesi kaydırılınca skorun yine değiştiği görüldü (MFCC'ler formant bilgisi taşıyor). Ders: bir testin değeri, onu başarısız kılabilecek bir girdi kullanmasına bağlıdır.
- **Tek test katına güvenmek (tur 3):** Bant tablosu tek bir şanslı test katından (13 sağlıklı kişi) hesaplanmıştı. Kat dışı tahminlerle 755 kaydın tamamı kullanılınca "Yüksek" bandın olabilirlik oranı 5,6'dan 2,5'e düştü ve tekrar ölçüm gürültüsü (30 puan) ortaya çıktı.
- **Görsel bir rozetin yanlış hesabı (tur 3):** "Parkinson ortalamasına daha yakın" rozeti her grubun kendi standart sapmasına bölüyordu; çok temiz bir ses bu yüzden "Parkinson'a yakın" etiketi alıyordu. Hiçbir bileşen testi yoktu. Hesap saf bir fonksiyona taşınıp test edildi.
- **Aynı sonucu vermek doğru ölçmek değildir (tur 4):** JS ve Python'un ses özelliklerinde birebir aynı olması iki turdur "doğrulandı" diye sunuldu; oysa iki kopya aynı *yaklaşımı* hesaplıyordu. Bilinen jitter ve shimmer ile sentezlenen seslerde eski yöntem Jitter'ın ~%35–65'ini, Shimmer'ın ~%20'sini buluyordu. Döngü bazlı ölçüme geçildi; kalibrasyon artık bir birim testi.
- **Kanca neyi denetliyor? (tur 4):** Pre-commit kancası çalışma ağacını denetlediği için, iş bitip sonradan bölündüğünde ara commit'ler kırık kalıyordu (tur 3'te 6/7). Kanca artık commit'e girecek içeriği geçici bir klasörde denetliyor ve bu turda bir hatalı commit'i gerçekten durdurdu.
- **Sessiz sayısal hata (tur 4):** Testlerdeki rastgele sayı üreteci JavaScript'te 2⁵³'ü aşan çarpım yüzünden ~10 bin örnekte tekrarlıyordu. "Beyaz gürültü" sanılan sinyal periyodikti; sesli/sessiz kapısı testinde ortaya çıktı.
- **Sezgisel skorlar:** Spiral, parmak vurma ve anket eşikleri literatürden yola çıkılarak seçildi; eğitilmiş model değildir. Bu durum hem arayüzde hem README'de açıkça yazılı.
