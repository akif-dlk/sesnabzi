/**
 * Proje dokümantasyonu verileri: teknoloji yığını, yapay zeka kullanım günlüğü ve
 * "Web Geliştirme; Yapay Zeka Proje Yönergesi" ile eşleştirme. "Proje" sayfasında gösterilir;
 * README.md ve docs/YAPAY_ZEKA_KULLANIMI.md ile aynı bilgileri içerir.
 */

export const STACK = [
  { name: 'React 19', role: 'Bileşen tabanlı arayüz kütüphanesi', group: 'Çatı' },
  { name: 'Vite 8', role: 'Geliştirme sunucusu ve derleme aracı (npm create vite@latest)', group: 'Çatı' },
  { name: 'React Router 7', role: 'Sayfalar arası yönlendirme (13 rota, tembel yükleme)', group: 'Çatı' },
  { name: 'Tailwind CSS 4', role: 'Yardımcı sınıf tabanlı stil, koyu tema, duyarlı tasarım', group: 'Stil' },
  { name: 'Framer Motion', role: 'Sayfa geçişleri, gösterge ve liste animasyonları', group: 'Stil' },
  { name: 'Recharts', role: 'Radar, alan, çubuk, ROC ve trend grafikleri', group: 'Stil' },
  { name: 'Lucide', role: 'Simge seti', group: 'Stil' },
  { name: 'Web Audio API', role: 'AudioWorklet ile ham PCM mikrofon kaydı, yeniden örnekleme', group: 'Tarayıcı API' },
  { name: 'Web Worker', role: 'Ses analizini arayüzü dondurmadan arka planda çalıştırma', group: 'Tarayıcı API' },
  { name: 'Canvas ve Pointer Events', role: 'Spiral çizim ve dokunma testleri', group: 'Tarayıcı API' },
  { name: 'LocalStorage', role: 'Profil, ayarlar ve test geçmişinin kalıcı saklanması', group: 'Tarayıcı API' },
  { name: 'Python ve scikit-learn', role: 'Modelin eğitimi ve JSON olarak dışa aktarımı', group: 'Yapay Zeka' },
  { name: 'Claude (Claude Code)', role: 'Planlama, kod üretimi, hata ayıklama, inceleme ve dokümantasyon asistanı', group: 'Yapay Zeka' },
  { name: 'Git, GitHub ve Vercel', role: 'Sürüm kontrolü, açık depo ve canlı yayın', group: 'Yayın' },
]

/** Yapay zeka asistanının kullanıldığı aşamalar ve örnek istemler */
export const AI_LOG = [
  {
    phase: 'Fikir ve planlama',
    tool: 'Claude',
    prompt:
      'Web geliştirme ve yapay zeka yönergesine birebir uyan proje fikirleri öner. Projenin her detayına hakim olabileceğim, yönergedeki proje çıktılarının hepsini karşılayan bir fikir olsun.',
    outcome:
      'Beş fikir karşılaştırıldı. Önceki Python projesindeki Parkinson ses modelini web\'e taşıyan "Ses Sağlığı Günlüğü" seçildi. Ekranlar (13 rota), oturum veri modeli ve LocalStorage anahtarları birlikte planlandı.',
  },
  {
    phase: 'Model aktarımı',
    tool: 'Claude',
    prompt:
      'scikit-learn\'deki StandardScaler + SVC (RBF) modelini tarayıcıda çalıştırmak istiyorum. Destek vektörlerini, katsayıları ve Platt parametrelerini JSON\'a aktaran bir betik ve JavaScript\'te aynı karar fonksiyonunu yaz.',
    outcome: 'scripts/train_model.py ve src/lib/model.js oluşturuldu. Destek vektörleri, katsayılar ve eğitim aralığı JSON olarak aktarıldı. Model daha sonra kişi bazlı doğrulamayla yeniden ayarlandı.',
  },
  {
    phase: 'Bileşen üretimi',
    tool: 'Claude',
    prompt:
      'React ve Tailwind ile mikrofon kayıt bileşeni yaz: 3-2-1 geri sayım, canlı ses dalgası, anlık perde göstergesi, ses seviyesi uyarısı. Kayıt MediaRecorder ile değil, AudioWorklet ile ham PCM olarak alınsın.',
    outcome: 'VoiceTest bileşeni üretildi. Kayıpsız ham ses sayesinde Jitter ve Shimmer ölçümleri sıkıştırmadan etkilenmiyor.',
  },
  {
    phase: 'Hata ayıklama',
    tool: 'Claude',
    prompt: 'JavaScript\'teki olasılıklar Python\'dan farklı çıkıyor (0,05 ve 0,23), ama karar fonksiyonu aynı. Sebebi ne?',
    outcome:
      'Sorun Platt ölçeklemesindeki işaret kuralıydı: libsvm ilk sınıfın olasılığını verir ve scikit-learn karar değerinin işaretini ters çevirir. Formül P = 1/(1+exp(A·f−B)) olarak düzeltildi. Kalan küçük fark (5×10⁻³ toleransın altında) libsvm\'in yinelemeli hesaplamasından kaynaklanıyor ve belgelendi.',
  },
  {
    phase: 'Doğrulama',
    tool: 'Claude ve Node.js',
    prompt: 'JS ses özelliği çıkarımının Python fonksiyonuyla birebir aynı sonucu verdiğini otomatik test eden bir betik yaz.',
    outcome: 'scripts/verify.mjs: 19 özelliğin tamamı 10⁻⁶ hassasiyetle, 153 test örneğinde sınıf tahminleri %100 eşleşiyor; ses 12 dB kısıldığında skorun değişmediği de test ediliyor (npm run verify). Bu, JavaScript kodunun kendi Python uygulamasıyla aynı olduğunu gösterir; ölçümlerin doğruluğunu değil. Doğruluk için Jitter ve Shimmer, gerçek değeri bilinen sentetik seslerle ayrıca sınanıyor (tests/cycles.test.js, tur 4).',
  },
  {
    phase: 'Stil önerisi',
    tool: 'Claude',
    prompt: 'Sağlık uygulamasına uygun, güven veren bir renk paleti ve koyu tema öner. Risk seviyeleri renk körlüğüne dikkat edilerek ayırt edilebilsin.',
    outcome: 'İndigo ve turkuaz marka renkleri, yeşil, amber ve kırmızı risk ölçeği kullanıldı. Risk her yerde renkle birlikte metin etiketiyle de gösteriliyor.',
  },
  {
    phase: 'Kod incelemesi',
    tool: 'Claude (eleştirmen ajanı)',
    prompt:
      'Bir üniversite hocası gibi davran. Projeyi yönergeye, kod kalitesine, erişilebilirliğe ve bilimsel dürüstlüğe göre incele, eksikleri sert ama yapıcı biçimde listele.',
    outcome: 'Birden fazla inceleme turu yapıldı. Her turun bulguları ve düzeltmeleri docs/DEGERLENDIRME.md dosyasında ve git geçmişinde yer alıyor.',
  },
  {
    phase: 'Dokümantasyon',
    tool: 'Claude',
    prompt: 'README dosyasını hazırla: proje açıklaması, kurulum adımları, kullanılan teknolojiler, yapay zekanın hangi aşamada nasıl kullanıldığı ve ekran görüntüleri.',
    outcome: 'README.md, docs/YAPAY_ZEKA_KULLANIMI.md ve bu sayfa oluşturuldu. Yapay zekanın taslakları tek tek kontrol edilip düzeltildi.',
  },
]

/** Yönergedeki "Proje Çıktıları" ile projedeki karşılıkları */
export const OUTCOMES = [
  { outcome: 'HTML temellerini uygular, geliştirme yapar.', where: 'Anlamsal etiketler (header, nav, main, section, footer), erişilebilir formlar, ARIA etiketleri, SVG grafikler ve meta/OG etiketleri.' },
  { outcome: 'CSS temellerini uygular, kütüphaneler kurar ve geliştirme yapar.', where: 'Tailwind CSS 4 kurulumu, @theme ile özel tasarım sistemi, koyu tema, duyarlı ızgaralar, anahtar kare animasyonları ve yazdırma (print) stilleri.' },
  { outcome: 'JavaScript temellerini uygular, kütüphaneler kurar ve geliştirme yapar.', where: 'FFT, otokorelasyon, MFCC ve SVM hesapları saf JavaScript ile yazıldı. Web Audio API, Web Worker, Canvas ve Pointer Events kullanıldı.' },
  { outcome: 'React vb. kütüphane ve çatıların temellerini uygular, geliştirme yapar.', where: 'React 19 bileşenleri, Context API, özel kancalar (hooks), React Router 7 ve tembel yükleme (lazy/Suspense).' },
  { outcome: 'Yapay zeka araçlarıyla etkili istem yazmayı, üretilen kodu değerlendirmeyi ve doğrulamayı öğrenir.', where: 'Kullanılan istemler ve sonuçları yapay zeka günlüğünde. Üretilen kod npm run verify ile Python\'a karşı, npm test ile birim testleriyle doğrulandı.' },
  { outcome: 'Yapay zeka destekli hata ayıklama ve dokümantasyon deneyimi kazanır.', where: 'Kişi bazlı veri sızıntısı ve Platt işaret hatası bulunup düzeltildi. README ve docs/ belgeleri yapay zeka taslağından düzenlendi. Eleştirmen ajanının inceleme turları belgelendi.' },
  { outcome: "GitHub'a proje yükleyerek sürüm kontrolü deneyimi kazanır.", where: "Her değerlendirme turunun ayrı commit'lerle izlenebildiği git geçmişi; depo public olarak GitHub'a yüklenecek." },
  { outcome: 'Projeyi canlıya alarak yayınlama sürecini deneyimler.', where: "vercel.json ile SPA yönlendirmesi, sıkı içerik güvenliği politikası (CSP) ve güvenlik başlıkları tanımlandı; proje Vercel'e yüklenmeye hazır, canlı adres README'ye eklenecek." },
  { outcome: 'Gerçek bir web projesine başlamış olur.', where: '13 sayfalık, ölçülebilir modeli olan, gizliliğe saygılı, gerçek kullanıcıların kullanabileceği bir uygulama.' },
]

/** Yönergedeki uygulama adımlarının durumu */
export const GUIDELINE_STEPS = [
  { step: '1. Teknoloji seçimi', done: 'React (Vite ile) ve LocalStorage. Vercel\'de yayına alınabilir.' },
  { step: '2. Yapay zeka aracı seçimi', done: 'Claude (Claude Code) planlama, kodlama, hata ayıklama, inceleme ve dokümantasyonda kullanıldı.' },
  { step: '3. Kurulum ve ortam', done: 'npm create vite@latest ile kurulum, yapay zeka destekli IDE, Tailwind CSS.' },
  { step: '4. Yapay zeka ile planlama', done: 'Fikir, ekranlar ve oturum veri modeli yapay zeka ile birlikte planlandı.' },
  { step: '5. Geliştirme', done: 'Bileşen üretimi, hata ayıklama, kod açıklama ve stil önerilerinde yapay zekadan yararlanıldı.' },
  { step: '6. Fikir üretme', done: 'Örnek istemlere benzer şekilde: React ile ses kayıt arayüzü ve LocalStorage kayıt fonksiyonu.' },
  { step: '7. Dokümantasyon ve teslim', done: 'README ve ekran görüntüleri hazır; public GitHub deposu ve Vercel linki teslimde eklenecek.' },
]
