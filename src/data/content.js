/**
 * Uygulama içi metin içerikleri: ses özellikleri sözlüğü, belirti anketi, rehber ve SSS.
 * Anket maddeleri, Parkinson'un yaygın motor ve motor-dışı erken belirtilerine dayanılarak
 * proje için özgün olarak yazılmıştır; standart bir klinik ölçek değildir.
 */

/** Modelin kullandığı ses özellikleri ve anlamları */
export const FEATURE_INFO = {
  Fo_Hz: {
    label: 'Temel Frekans (Fo)',
    unit: 'Hz',
    digits: 1,
    pdDirection: 'down',
    desc: 'Ses tellerinin saniyedeki titreşim sayısı, yani sesin perdesi. Parkinson\'da ses daha monoton ve genellikle daha pes olabilir.',
  },
  Jitter: {
    label: 'Jitter (Perde Titreşimi)',
    unit: 'oran',
    digits: 5,
    pdDirection: 'up',
    desc: 'Ardışık titreşim periyotları arasındaki küçük düzensizlikler. Ses tellerinin kontrolü azaldıkça artar.',
  },
  Shimmer: {
    label: 'Shimmer (Genlik Dalgalanması)',
    unit: 'oran',
    digits: 4,
    pdDirection: 'up',
    desc: 'Ardışık dalgaların yüksekliğindeki (ses gücündeki) düzensizlik. Titrek, kısık seste yükselir.',
  },
  HNR: {
    label: 'HNR (Harmonik / Gürültü)',
    unit: 'dB',
    digits: 2,
    pdDirection: 'down',
    desc: 'Sesteki düzenli (harmonik) enerjinin gürültüye oranı. Değer düştükçe ses daha hırıltılı ve nefesli algılanır.',
  },
  NHR: {
    label: 'NHR (Gürültü / Harmonik)',
    unit: 'oran',
    digits: 4,
    pdDirection: 'up',
    desc: 'HNR\'nin tersi: gürültü bileşeninin harmoniklere oranı. Yüksek değer daha fazla ses kısıklığına işaret eder.',
  },
  meanIntensity: {
    label: 'Ortalama Ses Şiddeti',
    unit: 'dB',
    digits: 1,
    pdDirection: 'down',
    desc: 'Kaydın ortalama yüksekliği. Parkinson\'da hipofoni (sesin kısılması) sık görülür. Mikrofon kazancından etkilenir.',
  },
}

export const MFCC_INFO =
  'MFCC (Mel-Frekans Kepstral Katsayıları), sesin tınısını insan kulağının algısına benzer şekilde özetleyen 13 sayıdır. Ağız, dil ve gırtlak hareketlerindeki (artikülasyon) değişimleri yakalar.'

/**
 * Belirti anketi: 0 = Hayır, 1 = Bazen / Hafif, 2 = Evet / Sık.
 * Maddeler yayımlanmış ölçütlerden seçildi (source). Ağırlıklar (1–3) ise bu projenin tasarım kararıdır,
 * bir veri setinde eğitilmemiş ya da doğrulanmamıştır: tanı ölçütlerinin ana bulguları 3, destekleyici
 * motor bulgular ve güçlü prodromal belirteçler 2, toplumda sık görülen özgüllüğü düşük belirtiler 1
 * (tur 5, bulgu 9).
 */
export const SURVEY_QUESTIONS = [
  { id: 'tremor', group: 'Motor', weight: 3, text: 'Dinlenirken (örneğin elinizi kucağınızda tutarken) elinizde, parmaklarınızda veya çenenizde titreme fark ediyor musunuz?', source: 'Dinlenme titremesi: UK Beyin Bankası tanı ölçütlerinin destekleyici bulgusu; MDS-UPDRS Bölüm II (günlük yaşamda motor deneyimler), madde 2.10' },
  { id: 'slowness', group: 'Motor', weight: 3, text: 'Düğme iliklemek, diş fırçalamak gibi günlük işleri eskisine göre daha yavaş yaptığınızı hissediyor musunuz?', source: 'Bradikinezi: UK Beyin Bankası ve MDS klinik tanı ölçütlerinin zorunlu bulgusu; MDS-UPDRS Bölüm II (günlük yaşamda motor deneyimler), madde 2.5–2.6' },
  { id: 'stiffness', group: 'Motor', weight: 2, text: 'Kol, bacak veya boynunuzda nedeni belli olmayan bir sertlik ya da kasılma hissi var mı?', source: 'Rijidite: UK Beyin Bankası ve MDS klinik tanı ölçütlerinin ana bulgularından' },
  { id: 'handwriting', group: 'Motor', weight: 2, text: 'El yazınız küçüldü mü ya da satır ilerledikçe harfleriniz sıkışıyor mu?', source: 'Mikrografi: MDS-UPDRS Bölüm II (günlük yaşamda motor deneyimler), madde 2.7' },
  { id: 'gait', group: 'Motor', weight: 2, text: 'Yürürken adımlarınız kısaldı mı, ayaklarınızı sürüdüğünüzü ya da kollarınızın daha az sallandığını fark ettiniz mi?', source: 'Yürüme: MDS-UPDRS Bölüm II (günlük yaşamda motor deneyimler), madde 2.12' },
  { id: 'balance', group: 'Motor', weight: 1, text: 'Dengenizi kaybetme veya düşme yaşadınız mı?', source: 'Postüral instabilite: hastalığın genellikle ileri evresinde belirginleşir; erken dönemde düşük özgüllük' },
  { id: 'voice', group: 'Ses ve Yüz', weight: 2, text: 'Çevrenizdekiler sesinizin kısıldığını, alçaldığını veya monotonlaştığını söylüyor mu?', source: 'Hipofoni ve monoton konuşma: MDS-UPDRS Bölüm II (günlük yaşamda motor deneyimler), madde 2.1' },
  { id: 'face', group: 'Ses ve Yüz', weight: 1, text: 'Yüz ifadenizin azaldığı, donuk ya da ciddi göründüğünüz söyleniyor mu?', source: 'Hipomimi: MDS-UPDRS Bölüm III, madde 3.2 (muayene bulgusu; burada öz bildirim olarak soruluyor)' },
  { id: 'smell', group: 'Motor dışı', weight: 2, text: 'Koku alma duyunuzda belirgin bir azalma var mı (soğuk algınlığı dışında)?', source: 'Koku kaybı: MDS prodromal Parkinson araştırma ölçütleri (Berg ve ark., 2015; Heinzel ve ark., 2019)' },
  { id: 'sleep', group: 'Motor dışı', weight: 2, text: 'Uykunuzda rüyanızı yaşıyormuş gibi bağırma, tekme atma ya da kol sallama oluyor mu?', source: 'REM uykusu davranış bozukluğu: MDS prodromal Parkinson araştırma ölçütleri (Berg ve ark., 2015; Heinzel ve ark., 2019); ölçütlerdeki en güçlü prodromal belirteç (polisomnografiyle doğrulandığında)' },
  { id: 'constipation', group: 'Motor dışı', weight: 1, text: 'Uzun süredir devam eden kabızlık sorununuz var mı?', source: 'Kabızlık: MDS prodromal Parkinson araştırma ölçütleri (Berg ve ark., 2015; Heinzel ve ark., 2019); toplumda sık, özgüllüğü düşük' },
  { id: 'mood', group: 'Motor dışı', weight: 1, text: 'Son aylarda belirgin isteksizlik, kaygı veya çökkünlük hissediyor musunuz?', source: 'Depresyon/kaygı: MDS prodromal Parkinson araştırma ölçütleri (Berg ve ark., 2015; Heinzel ve ark., 2019); özgüllüğü düşük' },
  { id: 'dizzy', group: 'Motor dışı', weight: 1, text: 'Ayağa kalktığınızda baş dönmesi veya kararma yaşıyor musunuz?', source: 'Ortostatik hipotansiyon belirtisi: MDS prodromal Parkinson araştırma ölçütleri (Berg ve ark., 2015; Heinzel ve ark., 2019); özgüllüğü düşük' },
]

export const SURVEY_OPTIONS = [
  { value: 0, label: 'Hayır' },
  { value: 1, label: 'Bazen / Hafif' },
  { value: 2, label: 'Evet / Sık' },
]

export const GUIDE_SECTIONS = [
  {
    id: 'nedir',
    title: 'Parkinson hastalığı nedir?',
    body: 'Parkinson, beyinde dopamin üreten sinir hücrelerinin zamanla azalmasıyla ortaya çıkan, ilerleyici bir nörolojik hastalıktır. Dünyada 10 milyondan fazla kişiyi etkilediği tahmin edilmektedir ve en sık 60 yaş üstünde görülür. Erken dönemde fark edilmesi, tedavi ve yaşam kalitesi planlaması için önemlidir.',
  },
  {
    id: 'belirtiler',
    title: 'Belirtiler nelerdir?',
    body: 'Temel motor belirtiler: istirahat titremesi, hareketlerde yavaşlama (bradikinezi), kas sertliği (rijidite) ve denge bozukluğudur. Motor belirtilerden yıllar önce koku kaybı, REM uyku davranış bozukluğu, kabızlık ve ruh hali değişiklikleri görülebilir.',
  },
  {
    id: 'ses',
    title: 'Ses neden önemli?',
    body: 'Hastaların büyük kısmında ses ve konuşma değişiklikleri (hipokinetik dizartri) görülür: ses kısılır, monotonlaşır, titrekleşir ve nefesli hale gelir. Bu değişiklikler bazen diğer belirtilerden önce ortaya çıkar. Jitter, Shimmer ve HNR gibi akustik ölçütler bu değişimleri sayısal olarak yakalar.',
  },
  {
    id: 'spiral',
    title: 'Spiral çizim ve parmak vurma testleri ne ölçer?',
    body: 'Arşimet spirali çizimi, nörologların titremeyi ve hareket akıcılığını değerlendirmek için kullandığı klasik bir yöntemdir. Parmak vurma (finger tapping) testi ise hareket hızını, ritmini ve tekrarlandıkça yavaşlamayı (dekreman) gözlemler. SesNabzı bu testlerin dijital ve basitleştirilmiş birer benzerini sunar.',
  },
  {
    id: 'ne-zaman',
    title: 'Ne zaman doktora gitmeliyim?',
    body: 'Dinlenirken geçmeyen titreme, belirgin yavaşlama, yürüme veya denge sorunları, el yazısında küçülme ya da çevrenizin fark ettiği ses değişiklikleri varsa bir nöroloji uzmanına başvurun. Bu uygulamanın sonucu ne olursa olsun belirtileriniz varsa doktora danışmak doğru adımdır.',
  },
]

export const FAQ = [
  {
    q: 'Bu uygulama bana Parkinson tanısı koyabilir mi?',
    a: 'Hayır. SesNabzı eğitim amaçlı bir ön tarama ve kişisel takip aracıdır. Tanı yalnızca uzman hekim muayenesi ve gerektiğinde ek tetkiklerle konur. Sonuçlar yalnızca farkındalık sağlamak içindir.',
  },
  {
    q: 'Ses kaydım bir sunucuya gönderiliyor mu?',
    a: 'Hayır. Kayıt, özellik çıkarımı ve yapay zeka modeli tamamen tarayıcınızda çalışır. Ses dosyası hiçbir yere yüklenmez ve kaydedilmez; yalnızca hesaplanan sayısal ölçümler cihazınızın LocalStorage alanında saklanır.',
  },
  {
    q: 'Sonuçlarım neden testten teste değişiyor?',
    a: 'Mikrofon kalitesi, ortam gürültüsü, ağız-mikrofon mesafesi, yorgunluk ve soğuk algınlığı ses ölçümlerini etkiler. En tutarlı sonuç için sessiz bir odada, aynı cihazla, mikrofona yaklaşık 20 cm uzaktan ve rahat bir ses tonuyla kayıt yapın. Tek bir sonuç yerine zaman içindeki eğilime bakın.',
  },
  {
    q: 'Model ne kadar doğru?',
    a: 'Model, eğitimde hiç görmediği kişilerde yaklaşık %68 dengeli doğruluk ve 0,77 AUC gösterir (252 kişilik veri setinde kişi bazlı çapraz doğrulama). Dengeli doğrulukta yazı tura %50, kusursuz model %100 alır. Parkinson kayıtlarının yaklaşık üçte biri kaçırılır. Genel nüfusta Parkinson seyrek olduğu için "Yüksek" sonuç alanların büyük çoğunluğu hasta değildir. Veri profesyonel mikrofonla toplandığından sizin cihazınızda başarı daha düşük olabilir. Ayrıntılar Model ve Veri sayfasında.',
  },
  {
    q: 'Verilerimi nasıl silerim veya taşırım?',
    a: 'Ayarlar sayfasından tüm verileri tek tıkla silebilir, JSON yedeği alıp başka bir cihaza yükleyebilirsiniz. Geçmiş sayfasından CSV olarak da dışa aktarabilirsiniz.',
  },
]
