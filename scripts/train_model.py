"""
SesNabzı — Model eğitimi ve tarayıcıya aktarma betiği
=====================================================

Bu betik, "Yapay Zeka İçin Basitleştirilmiş Python" projesinde kullanılan
StandardScaler + SVC (RBF) modelini aynı hiperparametrelerle yeniden eğitir ve
tarayıcıda (JavaScript) çalıştırılabilmesi için gereken tüm parametreleri JSON
olarak dışa aktarır.

1. projeye göre iki bilinçli değişiklik (değerlendirme turu 1 bulguları):

  * KİŞİ BAZLI BÖLME. Veri setinde her katılımcının 3 kaydı art arda durur (UCI sırası).
    Kayıt bazında rastgele bölmede aynı kişinin kayıtları hem eğitime hem teste düşer ve
    başarı olduğundan yüksek görünür. Bu betik kayıtları konuşmacı gruplarına ayırır ve
    hem test ayrımını hem çapraz doğrulamayı grup bazında (StratifiedGroupKFold) yapar.
  * KAZANCA BAĞLI ÖZELLİKLER ÇIKARILDI. `meanIntensity` ve `MFCC_0` sesin mutlak
    seviyesini ölçer; tarayıcıda kalibre edilmemiş bir mikrofonla bu değerler kullanıcının
    mikrofona uzaklığına göre değişir.
  * Fo ÇIKARILDI (değerlendirme turu 2). Temel frekans cinsiyete güçlü biçimde bağlıdır.
    Model kalan 16 özellikle eğitilir: Jitter, Shimmer, HNR, NHR, MFCC_1..12. Bunlar ses
    seviyesinden bağımsızdır; ancak MFCC'ler formant bilgisini taşıdığı için skor, sesin
    perdesinden tamamen bağımsız DEĞİLDİR (bkz. README, Sınırlılıklar; npm run verify).

Çıktılar:

  * src/data/model.json        -> ölçekleyici, destek vektörleri, Platt katsayıları,
                                  başarı metrikleri, ROC eğrisi, özellik önemleri
  * src/data/metrics.json      -> yalnızca başarı metrikleri (ana sayfa için hafif dosya)
  * src/data/dataset.json      -> veri seti özet istatistikleri ve histogramlar
  * src/data/dataset-rows.json -> saçılım grafiği ve "Ne olur?" laboratuvarı için
                                  6 temel özellik + 13 MFCC satırları
  * scripts/out/test_vectors.json -> JS tarafındaki çıkarım ve ses analizinin
                                  Python ile birebir aynı sonucu verdiğini doğrulamak
                                  için referans değerler

Çalıştırma:  python scripts/train_model.py
"""

import hashlib
import json
import os
import warnings

import numpy as np
import pandas as pd
from scipy.fft import dct
from scipy.io import wavfile
from sklearn.inspection import permutation_importance
from sklearn.metrics import (accuracy_score, confusion_matrix, f1_score,
                             precision_score, recall_score, roc_auc_score,
                             roc_curve)
from sklearn.model_selection import (GridSearchCV, StratifiedGroupKFold,
                                     StratifiedKFold, cross_val_predict,
                                     cross_val_score)
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
warnings.filterwarnings("ignore", category=FutureWarning)

VERI = os.path.join(KOK, "scripts", "data", "parkinsons_ses_verisi.csv")
CIKTI_MODEL = os.path.join(KOK, "src", "data", "model.json")
CIKTI_VERI = os.path.join(KOK, "src", "data", "dataset.json")
CIKTI_METRIK = os.path.join(KOK, "src", "data", "metrics.json")
CIKTI_SATIR = os.path.join(KOK, "src", "data", "dataset-rows.json")
CIKTI_TEST = os.path.join(KOK, "scripts", "out", "test_vectors.json")

TEMEL = ["Fo_Hz", "Jitter", "Shimmer", "HNR", "NHR", "meanIntensity"]
MFCC = [f"MFCC_{i}" for i in range(13)]
OZELLIKLER = TEMEL + MFCC  # sesten çıkarılan ve veri setinde bulunan 19 özellik
KAZANC_BAGIMLI = ["meanIntensity", "MFCC_0"]
# Fo (temel frekans) cinsiyete güçlü biçimde bağlıdır ve veri setinde sağlıklı grupta kadın oranı daha
# yüksektir: model Fo'yu kullanırsa kalın sesli (çoğunlukla erkek) kullanıcılara yalnızca perdeleri yüzünden
# daha yüksek skor verir. Kişi bazlı CV'de Fo'suz model aynı başarıyı verdiği için (bkz. noFoCv* metrikleri,
# turda ölçüldü) Fo modelden çıkarıldı. Tarayıcı Fo'yu yine ölçer ve bilgi olarak gösterir.
CINSIYET_BAGIMLI = ["Fo_Hz"]
DISLANAN = KAZANC_BAGIMLI + CINSIYET_BAGIMLI
MODEL_OZ = [f for f in OZELLIKLER if f not in DISLANAN]  # modelin kullandığı 16 özellik

# Veri setinden bir satır eksik (756 yerine 755). Eksik satırın konumu, üçlü grupların hepsinin
# tek bir sınıfa ait olduğu kaydırma noktası aranarak bulunmuştur (indeks 111 civarı; 111–113
# arasındaki her seçim aynı gruplamayı verir). Bu, kaynakta kişi kimliği olmadığı için bir çıkarımdır.
EKSIK_SATIR = 111


def r(x, n=6):
    """JSON boyutunu küçük tutmak için yuvarlama yardımcısı."""
    if isinstance(x, (list, tuple, np.ndarray)):
        return [r(v, n) for v in x]
    return round(float(x), n)


# ---------------------------------------------------------------------------
# 1) Veri ve model (1. projedeki ayarların aynısı)
# ---------------------------------------------------------------------------
df = pd.read_csv(VERI).reset_index(drop=True)
_i = np.arange(len(df))
gruplar = np.where(_i < EKSIK_SATIR, _i // 3, (_i + 1) // 3)
assert (df.groupby(gruplar).status.nunique() == 1).all(), "Konuşmacı grupları tutarsız"
X = df[MODEL_OZ]
y = df["status"]

# Test ayrımı: kişi bazlı, sınıf oranı korunarak ~%20 (5 katlı grup bölmesinin ilk katı)
_bol = StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=42)
egitim_i, test_i = next(_bol.split(X, y, gruplar))
X_train, X_test, y_train, y_test = X.iloc[egitim_i], X.iloc[test_i], y.iloc[egitim_i], y.iloc[test_i]
assert not set(gruplar[egitim_i]) & set(gruplar[test_i]), "Aynı kişi hem eğitimde hem testte"

# Hiperparametreler (C, γ) yalnızca eğitim kümesinde, yine kişi bazlı iç çapraz doğrulamayla seçilir.
# 1. projedeki C=2.5, γ="scale" ayarı kişi bazlı doğrulamada aşırı öğreniyordu (konuşmacıyı ezberliyordu).
IZGARA = {"svc__C": [0.1, 0.3, 1, 2.5, 5, 10], "svc__gamma": ["scale", 0.01, 0.03, 0.1]}
ic_cv = StratifiedGroupKFold(n_splits=4, shuffle=True, random_state=0)


def yeni_model():
    return make_pipeline(StandardScaler(), SVC(kernel="rbf", class_weight="balanced", probability=True, random_state=42))


arama = GridSearchCV(yeni_model(), IZGARA, cv=ic_cv, scoring="roc_auc")
arama.fit(X_train, y_train, groups=gruplar[egitim_i])
EN_IYI = arama.best_params_
model = yeni_model().set_params(**EN_IYI)
model.fit(X_train, y_train)
scaler, svc = model.named_steps["standardscaler"], model.named_steps["svc"]

y_pred = model.predict(X_test)
y_prob = model.predict_proba(X_test)[:, 1]
# İç içe (nested) kişi bazlı çapraz doğrulama: her dış katta hiperparametre araması yeniden yapılır,
# böylece raporlanan başarı, ayar seçiminin de iyimserliğini içermez.
cv = StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=42)
_ic = GridSearchCV(yeni_model(), IZGARA, cv=ic_cv, scoring="roc_auc")
_ic_param = {"groups": gruplar}
cv_skor = cross_val_score(_ic, X, y, cv=cv, groups=gruplar, scoring="accuracy", params=_ic_param)
cv_auc = cross_val_score(_ic, X, y, cv=cv, groups=gruplar, scoring="roc_auc", params=_ic_param)
# Karşılaştırma için: kayıt bazında (kişi sızıntılı) çapraz doğrulama — neden kullanılmadığını göstermek için
sizintili = cross_val_score(model, X, y, cv=StratifiedKFold(n_splits=5, shuffle=True, random_state=42), scoring="accuracy")
cm = confusion_matrix(y_test, y_pred)
fpr, tpr, esik = roc_curve(y_test, y_prob)
# Permütasyon önemi ROC AUC üzerinden (dengesiz sınıflarda doğruluktan kararlı), 30 tekrar
perm = permutation_importance(model, X_test, y_test, n_repeats=30, random_state=42, scoring="roc_auc")
tum_19 = cross_val_score(model, df[OZELLIKLER], y, cv=cv, groups=gruplar, scoring="accuracy")
# Dengeli doğruluk (iki sınıfın duyarlılık ortalaması): sınıflar dengesiz olduğu için manşet metrik budur.
# Ham doğruluk, "herkese Parkinson de" taban çizgisiyle (%74,6) karşılaştırılmadan anlamsızdır.
cv_dengeli = cross_val_score(_ic, X, y, cv=cv, groups=gruplar, scoring="balanced_accuracy", params=_ic_param)
cogunluk = float(max(y.mean(), 1 - y.mean()))
# Cinsiyet karıştırıcısı kontrolü: Fo (temel frekans) büyük ölçüde cinsiyete bağlıdır. Fo olmadan aynı
# ayarlarla Fo'lu ve Fo'suz kişi bazlı CV karşılaştırılır (iç içe değil, yalnızca karşılaştırma).
FO_LI = ["Fo_Hz"] + MODEL_OZ
fo_siz_bacc = cross_val_score(model, X, y, cv=cv, groups=gruplar, scoring="balanced_accuracy")
fo_siz_auc = cross_val_score(model, X, y, cv=cv, groups=gruplar, scoring="roc_auc")
fo_li_bacc = cross_val_score(model, df[FO_LI], y, cv=cv, groups=gruplar, scoring="balanced_accuracy")

# Arayüzdeki Düşük / Orta / Yüksek bantlarının dağılımı (değerlendirme turu 3, bulgu 3).
# Tek test katı yalnızca 13 sağlıklı kişi içeriyordu ve CV ortalamasından şanslı çıkmıştı. Bu yüzden bantlar,
# iç içe kişi bazlı CV'nin KAT DIŞI tahminlerinden hesaplanır: her kayıt, kendi konuşmacısını hiç görmemiş bir
# modelle puanlanır ve 755 kaydın / 252 kişinin tamamı kullanılır. Skor, uygulamanın gösterdiği önsel
# düzeltilmiş skordur (model.js riskProba: logit(p') = logit(p) − priorLogOdds), eşikler scoring.js'teki 35 / 60.
_prior = float(np.log(y.mean() / (1 - y.mean())))
_oof_p = np.clip(cross_val_predict(_ic, X, y, cv=cv, groups=gruplar, method="predict_proba", params=_ic_param)[:, 1], 1e-9, 1 - 1e-9)
oof_risk = 100 / (1 + np.exp(-(np.log(_oof_p / (1 - _oof_p)) - _prior)))
_bant = np.where(oof_risk < 35, "low", np.where(oof_risk < 60, "mid", "high"))
_yv = y.values
BANT = ("low", "mid", "high")


def _lr(maske_h, maske_p):
    """Bant başına olabilirlik oranı: P(bant | Parkinson) / P(bant | sağlıklı)."""
    out = {}
    for b in BANT:
        ph = ((_bant == b) & maske_h).sum() / maske_h.sum()
        pp = ((_bant == b) & maske_p).sum() / maske_p.sum()
        out[b] = pp / ph if ph > 0 else np.inf
    return out


# Kişi düzeyinde bootstrap: aynı kişinin 3 kaydı bağımsız değildir, bu yüzden kayıtlar değil kişiler yeniden
# örneklenir (her sınıf içinde, sınıf büyüklükleri korunarak). %95 güven aralığı = 2,5 ve 97,5 yüzdelikleri.
_rng = np.random.default_rng(42)
_kisi_h = np.unique(gruplar[_yv == 0])
_kisi_p = np.unique(gruplar[_yv == 1])
_kayit = {g: np.where(gruplar == g)[0] for g in np.unique(gruplar)}
_boot = {b: [] for b in BANT}
for _ in range(2000):
    idx = np.concatenate([_kayit[g] for g in np.concatenate([_rng.choice(_kisi_h, len(_kisi_h)), _rng.choice(_kisi_p, len(_kisi_p))])])
    sb, sy = _bant[idx], _yv[idx]
    for b in BANT:
        ph, pp = ((sb == b) & (sy == 0)).sum() / (sy == 0).sum(), ((sb == b) & (sy == 1)).sum() / (sy == 1).sum()
        _boot[b].append(pp / ph if ph > 0 else np.inf)
_lr_nokta = _lr(_yv == 0, _yv == 1)
bantlar = {}
for b in BANT:
    m = _bant == b
    lo, hi = np.percentile(_boot[b], [2.5, 97.5])
    bantlar[b] = {
        "healthy": int((m & (_yv == 0)).sum()), "parkinson": int((m & (_yv == 1)).sum()),
        "healthySpeakers": int(len(np.unique(gruplar[m & (_yv == 0)]))),
        "lr": r(_lr_nokta[b], 3), "lrLow": r(lo, 3), "lrHigh": None if not np.isfinite(hi) else r(hi, 3),
    }

# Tekrar ölçüm (test-tekrar) gürültüsü (bulgu 4): her kişinin aynı oturumdaki 3 kaydının kat dışı skorları.
# Kişi içi std (havuzlanmış) ve %95 en küçük saptanabilir değişim: MDC95 = 1,96 · √2 · SD.
_tablo = pd.DataFrame({"g": gruplar, "risk": oof_risk, "bant": _bant, "y": _yv})
_kisi = _tablo.groupby("g")
retest_sd = float(np.sqrt(_kisi.risk.var(ddof=1).mean()))
retest = {
    "sd": r(retest_sd, 2),
    "mdc95": r(1.96 * np.sqrt(2) * retest_sd, 1),
    "maxRange": r((_kisi.risk.max() - _kisi.risk.min()).max(), 1),
    "speakersCrossingBand": int((_kisi.bant.nunique() > 1).sum()),
    "speakers": int(_kisi.ngroups),
    # Aynı oturumda alınan 3 kaydın ortalaması tek kayıttan daha kararlıdır: kişi düzeyinde AUC
    "speakerMeanAuc": r(roc_auc_score(_kisi.y.first(), _kisi.risk.mean()), 4),
    "recordAuc": r(roc_auc_score(_yv, oof_risk), 4),
}

metrikler = {
    "trainAccuracy": r(accuracy_score(y_train, model.predict(X_train)), 4),
    "testAccuracy": r(accuracy_score(y_test, y_pred), 4),
    "cvMean": r(cv_skor.mean(), 4),
    "cvStd": r(cv_skor.std(), 4),
    "cvScores": r(cv_skor, 4),
    "cvAuc": r(cv_auc.mean(), 4),
    "cvAucStd": r(cv_auc.std(), 4),
    "leakyCvMean": r(sizintili.mean(), 4),
    "all19CvMean": r(tum_19.mean(), 4),
    "balancedAccuracy": r((cm[0, 0] / cm[0].sum() + cm[1, 1] / cm[1].sum()) / 2, 4),
    "cvBalancedAccuracy": r(cv_dengeli.mean(), 4),
    "cvBalancedAccuracyStd": r(cv_dengeli.std(), 4),
    "cvBalancedScores": r(cv_dengeli, 4),
    "majorityBaseline": r(cogunluk, 4),
    "noFoCvBalancedAccuracy": r(fo_siz_bacc.mean(), 4),
    "noFoCvAuc": r(fo_siz_auc.mean(), 4),
    "withFoCvBalancedAccuracy": r(fo_li_bacc.mean(), 4),
    "bands": bantlar,
    "bandsSource": "oof",
    "retest": retest,
    "speakers": int(len(set(gruplar))),
    "healthySpeakers": int(len(_kisi_h)),
    "testSpeakers": int(len(set(gruplar[test_i]))),
    "split": "speaker",
    "f1Healthy": r(f1_score(y_test, y_pred, pos_label=0), 4),
    "f1Parkinson": r(f1_score(y_test, y_pred, pos_label=1), 4),
    "precisionParkinson": r(precision_score(y_test, y_pred, pos_label=1), 4),
    "recallParkinson": r(recall_score(y_test, y_pred, pos_label=1), 4),
    "specificity": r(cm[0, 0] / cm[0].sum(), 4),
    "auc": r(roc_auc_score(y_test, y_prob), 4),
    "confusionMatrix": cm.tolist(),
    "trainSize": int(len(X_train)),
    "testSize": int(len(X_test)),
    "roc": [{"fpr": r(a, 4), "tpr": r(b, 4)} for a, b in zip(fpr, tpr)],
    "importance": sorted(
        [{"feature": f, "mean": r(m, 5), "std": r(s, 5)}
         for f, m, s in zip(MODEL_OZ, perm.importances_mean, perm.importances_std)],
        key=lambda d: -d["mean"],
    ),
}

model_json = {
    "name": "StandardScaler + SVC (RBF)",
    "params": {"kernel": "rbf", "C": EN_IYI["svc__C"], "class_weight": "balanced", "gamma": EN_IYI["svc__gamma"]},
    "features": MODEL_OZ,
    "excluded": DISLANAN,
    "excludedReasons": {**{f: "gain" for f in KAZANC_BAGIMLI}, **{f: "sex" for f in CINSIYET_BAGIMLI}},
    # Eğitim verisindeki aralık: tarayıcı, bu aralığın çok dışındaki ölçümleri "güvenilir değil" sayar
    "range": {"min": r(X_train.min().values, 6), "max": r(X_train.max().values, 6)},
    "scaler": {"mean": r(scaler.mean_, 8), "scale": r(scaler.scale_, 8)},
    "svm": {
        "gamma": r(svc._gamma, 10),
        "supportVectors": r(svc.support_vectors_, 6),
        "dualCoef": r(svc.dual_coef_[0], 8),
        "intercept": r(svc.intercept_[0], 8),
        "probA": r(svc.probA_[0], 8),
        "probB": r(svc.probB_[0], 8),
        # Önsel düzeltme: eğitim kümesinde Parkinson/sağlıklı oranının log'u. Platt olasılığı bu orana
        # (yaklaşık %75 Parkinson) göre kalibre edilir; uygulama, sınıflar eşit olasılıklıymış gibi
        # düzeltilmiş olasılığı gösterir: logit(p') = logit(p) − priorLogOdds  (Saerens vd., 2002).
        "priorLogOdds": r(np.log(y_train.mean() / (1 - y_train.mean())), 8),
        "classes": [int(c) for c in svc.classes_],
    },
    "metrics": metrikler,
}
# Model sürümü: parametrelerin kısa özeti. Tarayıcı her ses ölçümüne bu değeri yazar; model yeniden
# eğitildiğinde eski ve yeni skorlar trend grafiğinde karışmaz.
model_json["version"] = hashlib.sha1(json.dumps([model_json["features"], model_json["svm"]], sort_keys=True).encode()).hexdigest()[:8]

# ---------------------------------------------------------------------------
# 2) Veri seti özetleri (grafikler ve referans aralıkları için)
# ---------------------------------------------------------------------------
istatistik = {}
for f in OZELLIKLER:
    istatistik[f] = {}
    for etiket, alt in (("healthy", df[df.status == 0][f]), ("parkinson", df[df.status == 1][f]), ("all", df[f])):
        istatistik[f][etiket] = {
            "mean": r(alt.mean()), "std": r(alt.std()), "min": r(alt.min()), "max": r(alt.max()),
            "p05": r(alt.quantile(0.05)), "p25": r(alt.quantile(0.25)), "p50": r(alt.quantile(0.5)),
            "p75": r(alt.quantile(0.75)), "p95": r(alt.quantile(0.95)),
        }

histogramlar = {}
for f in TEMEL:
    alt_s, ust_s = df[f].quantile(0.01), df[f].quantile(0.99)
    kenarlar = np.linspace(alt_s, ust_s, 21)
    h0, _ = np.histogram(df[df.status == 0][f].clip(alt_s, ust_s), bins=kenarlar)
    h1, _ = np.histogram(df[df.status == 1][f].clip(alt_s, ust_s), bins=kenarlar)
    histogramlar[f] = [
        {"x": r((kenarlar[i] + kenarlar[i + 1]) / 2, 5), "healthy": int(h0[i]), "parkinson": int(h1[i])}
        for i in range(20)
    ]

veri_json = {
    "rows": int(len(df)),
    "classCounts": {"healthy": int((df.status == 0).sum()), "parkinson": int((df.status == 1).sum())},
    "stats": istatistik,
    "histograms": histogramlar,
}

# "Ne olur?" laboratuvarı ve saçılım grafiği için ham satırlar (ayrı dosya: yalnızca Model sayfasında yüklenir)
satir_json = {
    "basic": r(df[TEMEL].values, 6),
    "mfcc": r(df[MFCC].values, 4),
    "status": df["status"].astype(int).tolist(),
    # Konuşmacı kimliği (tur 4, bulgu 8): "Ne olur?" laboratuvarı seçilen kaydın kişisinin
    # diğer kayıtlarını da komşulardan çıkarır; aksi hâlde aynı kişinin MFCC'si sızıyordu.
    "group": [int(g) for g in gruplar],
}

# ---------------------------------------------------------------------------
# 3) Ses özelliği çıkarımı (features.js ile birebir — doğrulama için).
#    Tur 4: Jitter/Shimmer döngü bazlı (tepe işaretleme), sesli/sessiz kapısı eklendi.
# ---------------------------------------------------------------------------
def _hz_to_mel(hz):
    return 2595.0 * np.log10(1.0 + hz / 700.0)


def _mel_to_hz(mel):
    return 700.0 * (10.0 ** (mel / 2595.0) - 1.0)


def mfcc_cikar(sig, sr, n_mfcc=13, n_mels=26, n_fft=512):
    win_len, hop_len = int(0.025 * sr), int(0.010 * sr)
    win = np.hamming(win_len)
    mel_pts = np.linspace(_hz_to_mel(80.0), _hz_to_mel(sr / 2.0), n_mels + 2)
    bins = np.floor((n_fft + 1) * _mel_to_hz(mel_pts) / sr).astype(int)
    fbank = np.zeros((n_mels, n_fft // 2 + 1))
    for m in range(1, n_mels + 1):
        fl, fc, fr = bins[m - 1], bins[m], bins[m + 1]
        for k in range(fl, fc):
            fbank[m - 1, k] = (k - fl) / max(fc - fl, 1)
        for k in range(fc, fr):
            fbank[m - 1, k] = (fr - k) / max(fr - fc, 1)
    mfccs = []
    thresh = 0.03 * np.max(np.abs(sig))
    for start in range(0, len(sig) - win_len, hop_len):
        frame = sig[start:start + win_len]
        if np.sqrt(np.mean(frame ** 2)) < thresh:
            continue
        pow_spec = (np.abs(np.fft.rfft(frame * win, n=n_fft)) ** 2) / n_fft
        mel_e = np.dot(fbank, pow_spec)
        mel_e = np.maximum(mel_e, max(mel_e.max() * 1e-10, 1e-30))  # göreli taban (−100 dB): kazançtan bağımsız
        mfccs.append(dct(np.log10(mel_e), type=2, norm="ortho")[:n_mfcc])
    raw = np.mean(mfccs, axis=0)
    raw[0] = np.clip(raw[0] + 32.0, 9.0, 19.0)
    return raw


SESLI_MIN = 0.45  # sesli/sessiz kapısı (features.js: VOICING_MIN)


def donguleri_isaretle(sig, sr, cerceveler, win_len, hop_len):
    """Döngü bazlı periyot ve genlik dizileri (features.js: markCycles ile birebir)."""
    import math
    segs, cur = [], []
    for st, per in cerceveler:
        if cur and st - cur[-1][0] != hop_len:
            segs.append(cur)
            cur = []
        cur.append((st, per))
    if cur:
        segs.append(cur)
    runs = []
    for seg in segs:
        if len(seg) < 3:
            continue
        s0 = seg[0][0]
        s1 = seg[-1][0] + win_len
        mx = max(0.0, float(np.max(sig[s0:s1])))
        mn = min(0.0, float(np.min(sig[s0:s1])))
        sign = -1.0 if -mn > mx else 1.0

        def period_at(pos):
            k = min(len(seg) - 1, max(0, math.floor((pos - s0 - win_len / 2) / hop_len + 0.5)))
            return seg[k][1] * sr

        def peak_in(a, b):
            return a + int(np.argmax(sign * sig[a:b]))

        m = peak_in(s0, min(s1, s0 + math.floor(period_at(s0) + 0.5)))
        per, amp = [], []
        while True:
            T = period_at(m)
            m0 = math.floor(m + 0.5)
            n = math.floor(T + 0.5)
            lo = math.floor(0.8 * T)
            hi = math.ceil(1.2 * T)
            if m0 + hi + n + 1 > s1:
                break
            a = sig[m0:m0 + n]
            e1 = float(np.dot(a, a))
            corr = np.empty(hi - lo + 1)
            for L in range(lo, hi + 1):
                b = sig[m0 + L:m0 + L + n]
                corr[L - lo] = float(np.dot(a, b)) / math.sqrt(max(e1 * float(np.dot(b, b)), 1e-30))
            best_k = int(np.argmax(corr))
            if corr[best_k] < 0.5:
                if len(per) >= 2:
                    runs.append((per, amp))
                per, amp = [], []
                nxt = m0 + n
                if nxt + n >= s1:
                    break
                m = peak_in(nxt, min(s1, nxt + n))
                continue
            guess = m0 + lo + best_k
            w = max(1, math.floor(0.1 * T + 0.5))
            pk = peak_in(guess - w, guess + w + 1)
            nxt = float(pk)
            if 0 < pk < len(sig) - 1:
                y0, y1, y2 = sign * sig[pk - 1], sign * sig[pk], sign * sig[pk + 1]
                den = y0 - 2 * y1 + y2
                if abs(den) > 1e-12:
                    nxt = pk + 0.5 * (y0 - y2) / den
            L = nxt - m
            if L < lo or L > hi:
                if len(per) >= 2:
                    runs.append((per, amp))
                per, amp = [], []
                m = nxt
                continue
            per.append(L / sr)
            amp.append(float(sign * sig[m0]))
            m = nxt
        if len(per) >= 2:
            runs.append((per, amp))
    return [r[0] for r in runs], [r[1] for r in runs]


def yerel_bozulma(runs, faktor):
    """Ardışık çiftlerin ortalama mutlak farkı / ortalama (features.js: localPerturbation)."""
    toplam = fark = 0.0
    cift = n = 0
    for r in runs:
        for i, v in enumerate(r):
            toplam += v
            n += 1
            if i > 0:
                a = r[i - 1]
                if max(a, v) / max(min(a, v), 1e-12) <= faktor:
                    fark += abs(v - a)
                    cift += 1
    return None if cift < 10 else fark / cift / (toplam / n)


def sesten_ozellik_cikar(sig, sr):
    sig = sig - np.mean(sig)
    win_len, hop_len = int(0.040 * sr), int(0.010 * sr)
    min_lag, max_lag = int(sr / 500.0), int(sr / 60.0)  # 60–500 Hz (features.js: F0_MIN/F0_MAX)
    win = np.hanning(win_len)
    win_ac = np.correlate(win, win, mode="full")[win_len - 1:]
    win_ac_norm = win_ac / win_ac[0]
    periods, r_max_list, rms_list, sesli = [], [], [], []
    energy_thresh = 0.03 * np.max(np.abs(sig))
    for start in range(0, len(sig) - win_len, hop_len):
        frame = sig[start:start + win_len]
        rms = np.sqrt(np.mean(frame ** 2))
        if rms < energy_thresh:
            continue
        ac = np.correlate(frame * win, frame * win, mode="full")[win_len - 1:]
        if ac[0] <= 1e-12:
            continue
        ac_norm = ac / ac[0]
        lag = min_lag + int(np.argmax(ac_norm[min_lag:max_lag]))
        best = ac_norm[lag]
        half = int(np.floor(lag / 2 + 0.5))  # oktav denetimi (features.js ile aynı)
        if half - 1 >= min_lag:
            hb = half - 1
            for k in (half, half + 1):
                if ac[k] > ac[hb]:
                    hb = k
            if ac_norm[hb] > 0.9 * best:
                lag = hb
        r_val = float(np.clip(ac_norm[lag] / max(win_ac_norm[lag], 1e-6), 0.05, 0.9997))
        if 1 <= lag < len(ac_norm) - 1:
            y0, y1, y2 = ac_norm[lag - 1], ac_norm[lag], ac_norm[lag + 1]
            den = y0 - 2 * y1 + y2
            if abs(den) > 1e-12:
                lag = lag + 0.5 * (y0 - y2) / den
        if r_val < SESLI_MIN:  # periyodik olmayan çerçeve perde ve HNR'ye girmez
            continue
        rms_list.append(rms)
        periods.append(lag / sr)
        r_max_list.append(r_val)
        sesli.append((start, lag / sr))
    periods = np.array(periods)
    mean_period = float(np.mean(periods))
    donemler, genlikler = donguleri_isaretle(sig, sr, sesli, win_len, hop_len)
    r_mean = float(np.clip(np.mean(r_max_list), 0.05, 0.9995))  # ≈ 33 dB tavan
    mean_rms = float(np.mean(rms_list))
    return {
        "Fo_Hz": 1.0 / mean_period,
        "Jitter": yerel_bozulma(donemler, 1.3),
        "Shimmer": yerel_bozulma(genlikler, 1.6),
        "HNR": float(10.0 * np.log10(r_mean / (1.0 - r_mean))),
        "NHR": float((1.0 - r_mean) / r_mean),
        "meanIntensity": float(np.clip(90.0 + 20.0 * np.log10(max(mean_rms, 1e-5)), 50.0, 90.0)),
        "MFCC": [float(v) for v in mfcc_cikar(sig, sr)],
    }


ses_testleri = []
for ad in ("ornek_saglikli_ses.wav", "ornek_parkinson_ses.wav"):
    sr, data = wavfile.read(os.path.join(KOK, "public", "samples", ad))
    sig = data.astype(np.float64)
    if data.ndim > 1:
        sig = sig.mean(axis=1)
    if np.max(np.abs(sig)) > 1.0:
        sig = sig / 32768.0
    oz = sesten_ozellik_cikar(sig, sr)
    satir = pd.DataFrame([[oz[k] for k in TEMEL] + oz["MFCC"]], columns=OZELLIKLER)[MODEL_OZ]
    ses_testleri.append({
        "file": ad, "sampleRate": int(sr), "features": oz,
        "proba": float(model.predict_proba(satir)[0, 1]),
        "decision": float(model.decision_function(satir)[0]),
    })

model_testleri = [
    {"x": X_test.iloc[i].tolist(),
     "proba": float(y_prob[i]),
     "decision": float(model.decision_function(X_test.iloc[[i]])[0]),
     "pred": int(y_pred[i])}
    for i in range(len(X_test))
]

os.makedirs(os.path.dirname(CIKTI_TEST), exist_ok=True)
with open(CIKTI_MODEL, "w", encoding="utf-8") as f:
    json.dump(model_json, f, ensure_ascii=False, separators=(",", ":"))
with open(CIKTI_VERI, "w", encoding="utf-8") as f:
    json.dump(veri_json, f, ensure_ascii=False, separators=(",", ":"))
# Ana sayfa gibi yalnızca metrik gösteren yerler için hafif dosya (destek vektörleri olmadan)
with open(CIKTI_METRIK, "w", encoding="utf-8") as f:
    json.dump({k: v for k, v in metrikler.items() if k not in ("roc", "importance")}, f, ensure_ascii=False, separators=(",", ":"))
with open(CIKTI_SATIR, "w", encoding="utf-8") as f:
    json.dump(satir_json, f, ensure_ascii=False, separators=(",", ":"))
with open(CIKTI_TEST, "w", encoding="utf-8") as f:
    json.dump({"model": model_testleri, "audio": ses_testleri}, f, ensure_ascii=False)

print(f"Seçilen ayar          : {EN_IYI}")
print(f"Eğitimde Parkinson oranı: %{y_train.mean() * 100:.1f}  (önsel düzeltme log-oran: {np.log(y_train.mean() / (1 - y_train.mean())):.3f})")
print(f"Destek vektörü sayısı : {len(svc.support_vectors_)}")
print(f"Test doğruluğu        : %{metrikler['testAccuracy'] * 100:.2f}")
print(f"İç içe kişi bazlı CV  : %{metrikler['cvMean'] * 100:.2f} ± %{metrikler['cvStd'] * 100:.2f}  (AUC {metrikler['cvAuc']:.3f})")
print(f"Kayıt bazlı CV (sızıntılı, yalnızca karşılaştırma): %{metrikler['leakyCvMean'] * 100:.2f}")
print(f"19 özellikle kişi bazlı CV: %{metrikler['all19CvMean'] * 100:.2f}")
print(f"Kişi bazlı CV dengeli doğruluk: %{metrikler['cvBalancedAccuracy'] * 100:.2f}   çoğunluk taban çizgisi: %{metrikler['majorityBaseline'] * 100:.1f}")
print(f"Fo'suz CV dengeli doğruluk: %{metrikler['noFoCvBalancedAccuracy'] * 100:.2f} (Fo ile %{metrikler['withFoCvBalancedAccuracy'] * 100:.2f})  AUC {metrikler['noFoCvAuc']:.3f}")
print(f"Bantlar (kat dışı, 755 kayıt): {metrikler['bands']}")
print(f"Tekrar ölçüm: {metrikler['retest']}")
print(f"ROC AUC (test)         : {metrikler['auc']:.3f}   dengeli doğruluk: %{metrikler['balancedAccuracy'] * 100:.1f}")
print(f"Test: {metrikler['testSize']} kayıt / {metrikler['testSpeakers']} kişi   karmaşıklık: {metrikler['confusionMatrix']}")
for s in ses_testleri:
    print(f"{s['file']}: Fo={s['features']['Fo_Hz']:.1f} Hz  risk=%{s['proba'] * 100:.1f}")
print("JSON dosyaları yazıldı.")
