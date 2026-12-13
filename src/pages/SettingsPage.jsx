import { AlertTriangle, Database, Download, HardDrive, KeyRound, Monitor, Moon, Palette, RotateCcw, Save, Settings, ShieldCheck, Sparkles, Sun, Timer, Trash2, Upload, UserRound } from 'lucide-react'
import { useId, useMemo, useRef, useState } from 'react'
import { Page } from '../components/layout/Layout'
import { Badge, Button, Card, CardTitle, Disclaimer, Modal, PageHeader, Progress, Reveal, Segmented } from '../components/ui/ui'
import { cx } from '../lib/cx'
import { useAppData } from '../context/AppDataContext'
import { useToast } from '../context/ToastContext'
import { STORAGE_KEYS, buildBackup, downloadFile, parseBackup, estimateUsageKb } from '../lib/storage'

const CURRENT_YEAR = new Date().getFullYear()

const HAND_OPTIONS = [
  { value: 'sağ', label: 'Sağ el' },
  { value: 'sol', label: 'Sol el' },
]

const THEME_OPTIONS = [
  { value: 'system', label: 'Sistem' },
  { value: 'light', label: 'Açık' },
  { value: 'dark', label: 'Koyu' },
]

const MOTION_OPTIONS = [
  { value: 'off', label: 'Kapalı' },
  { value: 'on', label: 'Açık' },
]

const RECORD_OPTIONS = [3, 5, 7, 10].map((s) => ({ value: s, label: `${s} sn` }))

/** LocalStorage anahtarlarının kullanıcıya açıklaması. */
const KEY_INFO = {
  sessions: 'Test oturumları ve sonuçları',
  profile: 'Profil bilgileriniz',
  settings: 'Tema ve kayıt ayarları',
}

/** Tarayıcıların LocalStorage için ayırdığı yaklaşık kota (KB). */
const QUOTA_KB = 5 * 1024

const CONFIRM_WORD = 'SİL'

/* ------------------------------------------------------------------ Profil formu */

/**
 * Profil formunu doğrular; hatalı alanlar için Türkçe mesaj döndürür.
 * @returns {Record<string, string>}
 */
function validateProfile(f) {
  const errors = {}
  if (f.name.trim().length > 60) errors.name = 'Ad en fazla 60 karakter olabilir.'
  if (String(f.birthYear).trim() !== '') {
    const y = Number(f.birthYear)
    if (!Number.isInteger(y)) errors.birthYear = 'Doğum yılı tam sayı olmalıdır.'
    else if (y < 1900 || y > CURRENT_YEAR) errors.birthYear = `Doğum yılı 1900 ile ${CURRENT_YEAR} arasında olmalıdır.`
  }
  if (f.notes.length > 500) errors.notes = 'Notlar en fazla 500 karakter olabilir.'
  return errors
}

/** Kontrollü girişlerle çalışan profil formu. Kaydedilen profil değişince `key` ile yeniden kurulur. */
function ProfileForm({ profile, onSave }) {
  const uid = useId()
  const [form, setForm] = useState(() => ({
    name: profile.name ?? '',
    birthYear: profile.birthYear === '' || profile.birthYear == null ? '' : String(profile.birthYear),
    hand: profile.hand || 'sağ',
    notes: profile.notes ?? '',
  }))
  const [errors, setErrors] = useState({})
  const [submitted, setSubmitted] = useState(false)

  const set = (k) => (e) => {
    const next = { ...form, [k]: e.target.value }
    setForm(next)
    if (submitted) setErrors(validateProfile(next))
  }

  const dirty =
    form.name !== (profile.name ?? '') ||
    form.birthYear !== (profile.birthYear === '' || profile.birthYear == null ? '' : String(profile.birthYear)) ||
    form.hand !== (profile.hand || 'sağ') ||
    form.notes !== (profile.notes ?? '')

  const age = /^\d{4}$/.test(form.birthYear) && !errors.birthYear ? CURRENT_YEAR - Number(form.birthYear) : null

  const submit = (e) => {
    e.preventDefault()
    setSubmitted(true)
    const errs = validateProfile(form)
    setErrors(errs)
    if (Object.keys(errs).length) {
      onSave(null, 'Lütfen işaretli alanları düzeltin.')
      return
    }
    onSave({
      name: form.name.trim(),
      birthYear: form.birthYear.trim() === '' ? '' : Number(form.birthYear),
      hand: form.hand,
      notes: form.notes.trim(),
    })
  }

  const reset = () => {
    setForm({
      name: profile.name ?? '',
      birthYear: profile.birthYear === '' || profile.birthYear == null ? '' : String(profile.birthYear),
      hand: profile.hand || 'sağ',
      notes: profile.notes ?? '',
    })
    setErrors({})
    setSubmitted(false)
  }

  const err = (k) =>
    errors[k] && (
      <p id={`${uid}-${k}-err`} className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
        {errors[k]}
      </p>
    )
  const invalid = (k) => (errors[k] ? { 'aria-invalid': true, 'aria-describedby': `${uid}-${k}-err` } : {})
  const errCls = (k) => errors[k] && 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15 dark:border-rose-500/60'

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor={`${uid}-name`} className="label">
            Ad (isteğe bağlı)
          </label>
          <input id={`${uid}-name`} className={cx('input', errCls('name'))} value={form.name} onChange={set('name')} placeholder="Örn. Ayşe" autoComplete="given-name" maxLength={80} {...invalid('name')} />
          {err('name')}
        </div>
        <div>
          <label htmlFor={`${uid}-year`} className="label">
            Doğum yılı
          </label>
          <input
            id={`${uid}-year`}
            type="number"
            inputMode="numeric"
            min={1900}
            max={CURRENT_YEAR}
            step={1}
            className={cx('input', errCls('birthYear'))}
            value={form.birthYear}
            onChange={set('birthYear')}
            placeholder={`Örn. ${CURRENT_YEAR - 60}`}
            {...invalid('birthYear')}
          />
          {err('birthYear') || (age != null && <p className="mt-1.5 text-xs text-slate-500">Yaş: yaklaşık {age}</p>)}
        </div>
        <fieldset>
          <legend className="label">Baskın el</legend>
          <div className="flex gap-2">
            {HAND_OPTIONS.map((o) => (
              <label
                key={o.value}
                className={cx(
                  'flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition',
                  form.hand === o.value
                    ? 'border-brand-500 bg-brand-50 text-brand-700 ring-4 ring-brand-500/10 dark:bg-brand-500/10 dark:text-brand-300'
                    : 'border-slate-300 text-slate-600 hover:border-brand-300 dark:border-slate-700 dark:text-slate-300',
                )}
              >
                <input type="radio" name={`${uid}-hand`} value={o.value} checked={form.hand === o.value} onChange={set('hand')} className="sr-only" />
                {o.label}
              </label>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-slate-500">Spiral ve parmak vurma testlerinde varsayılan el olarak kullanılır.</p>
        </fieldset>
      </div>
      <div>
        <label htmlFor={`${uid}-notes`} className="label">
          Notlar
        </label>
        <textarea
          id={`${uid}-notes`}
          className={cx('input min-h-24 resize-y', errCls('notes'))}
          value={form.notes}
          onChange={set('notes')}
          placeholder="Örn. kullandığınız ilaçlar, bilinen rahatsızlıklar (yalnızca bu cihazda saklanır)"
          {...invalid('notes')}
        />
        <div className="mt-1 flex justify-between gap-2">
          <span>{err('notes')}</span>
          <span className={cx('text-xs', form.notes.length > 500 ? 'text-rose-600' : 'text-slate-500')}>{form.notes.length}/500</span>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" icon={Save} disabled={!dirty}>
          Profili kaydet
        </Button>
        <Button variant="ghost" icon={RotateCcw} onClick={reset} disabled={!dirty}>
          Değişiklikleri geri al
        </Button>
        {dirty && <Badge color="amber">Kaydedilmemiş değişiklikler</Badge>}
      </div>
    </form>
  )
}

/* ------------------------------------------------------------------ Ayar satırı */

function SettingRow({ icon: Icon, title, desc, children }) {
  return (
    <div className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <Icon className="mt-0.5 size-5 shrink-0 text-slate-500" aria-hidden />
        <div>
          <p className="font-semibold text-slate-900 dark:text-white">{title}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{desc}</p>
        </div>
      </div>
      <div className="overflow-x-auto">{children}</div>
    </div>
  )
}

/* ------------------------------------------------------------------ Sayfa */

/**
 * Ayarlar ve Profil sayfası: profil bilgileri, görünüm tercihleri ve
 * yerel verilerin yedeklenmesi / geri yüklenmesi / silinmesi.
 */
export default function SettingsPage() {
  const { profile, settings, sessions, setProfile, setSettings, replaceAll, clearAll } = useAppData()
  const toast = useToast()
  const fileRef = useRef(null)
  const [pendingRestore, setPendingRestore] = useState(null) // { data, fileName }
  const [wipeOpen, setWipeOpen] = useState(false)
  const [wipeText, setWipeText] = useState('')

  // Kullanım, bellekteki verinin LocalStorage'a yazılan JSON boyutundan hesaplanır (yazma sonrası okumaya gerek yok)
  const usageKb = useMemo(() => estimateUsageKb({ sessions, profile, settings }), [sessions, profile, settings])

  const saveProfile = (data, error) => {
    if (!data) {
      toast(error, 'error')
      return
    }
    setProfile(data)
    toast('Profil kaydedildi.', 'success')
  }

  const themeValue = settings.theme ?? 'system'
  const setTheme = (v) => setSettings((s) => ({ ...s, theme: v === 'system' ? null : v }))
  const setRecord = (v) => {
    setSettings((s) => ({ ...s, recordSeconds: v }))
    toast(`Kayıt süresi ${v} saniye olarak ayarlandı.`, 'info')
  }

  const exportJson = () => {
    const d = new Date()
    const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    downloadFile(`sesnabzi-yedek-${stamp}.json`, JSON.stringify(buildBackup(), null, 2), 'application/json')
    toast('Yedek dosyası indirildi.', 'success')
  }

  const onFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = '' // aynı dosya tekrar seçilebilsin
    if (!file) return
    if (file.size > 10 * 1024 * 1024) {
      toast('Dosya çok büyük (en fazla 10 MB).', 'error')
      return
    }
    try {
      const data = parseBackup(await file.text())
      setPendingRestore({ data, fileName: file.name })
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Yedek okunamadı.', 'error')
    }
  }

  const confirmRestore = () => {
    replaceAll(pendingRestore.data)
    toast(`${pendingRestore.data.sessions.length} oturum geri yüklendi.`, 'success')
    setPendingRestore(null)
  }

  const closeWipe = () => {
    setWipeOpen(false)
    setWipeText('')
  }
  const wipeOk = wipeText.trim().toLocaleUpperCase('tr-TR') === CONFIRM_WORD
  const confirmWipe = () => {
    if (!wipeOk) return
    clearAll()
    closeWipe()
    toast('Tüm veriler silindi.', 'success')
  }

  const usagePct = Math.min(100, (usageKb / QUOTA_KB) * 100)

  return (
    <Page>
      <PageHeader eyebrow="Tercihler" icon={Settings} title="Ayarlar ve Profil">
        Profil bilgileriniz sonuçların yorumlanmasına yardımcı olur. Hiçbir alan zorunlu değildir ve tüm veriler yalnızca bu tarayıcıda saklanır.
      </PageHeader>

      <div className="space-y-6">
        <Reveal>
          <Card>
            <CardTitle icon={UserRound} sub="Bilgileriniz sunucuya gönderilmez">
              Profil
            </CardTitle>
            <ProfileForm key={JSON.stringify(profile)} profile={profile} onSave={saveProfile} />
          </Card>
        </Reveal>

        <Reveal>
          <Card>
            <CardTitle icon={Palette} sub="Görünüm ve test tercihleri">
              Görünüm
            </CardTitle>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              <SettingRow icon={themeValue === 'dark' ? Moon : themeValue === 'light' ? Sun : Monitor} title="Tema" desc="Sistem seçeneği işletim sisteminizin açık/koyu tercihini izler.">
                <Segmented options={THEME_OPTIONS} value={themeValue} onChange={setTheme} label="Tema" />
              </SettingRow>
              <SettingRow icon={Sparkles} title="Hareketi azalt" desc="Sayfa geçişleri, gösterge ibresi ve beliren bölüm animasyonlarını kapatır. İşletim sisteminizde hareket azaltma açıksa zaten uygulanır.">
                <Segmented
                  options={MOTION_OPTIONS}
                  value={settings.reduceMotion ? 'on' : 'off'}
                  onChange={(v) => setSettings((st) => ({ ...st, reduceMotion: v === 'on' }))}
                  label="Hareketi azalt"
                />
              </SettingRow>
              <SettingRow icon={Timer} title="Ses kayıt süresi" desc="Ses testinde 'aaa' sesinin kaydedileceği süre. 5 saniye önerilir; daha uzun kayıt daha kararlı ölçüm sağlar.">
                <Segmented options={RECORD_OPTIONS} value={settings.recordSeconds} onChange={setRecord} label="Kayıt süresi" />
              </SettingRow>
            </div>
          </Card>
        </Reveal>

        <Reveal>
          <Card>
            <CardTitle icon={ShieldCheck} sub="Verileriniz cihazınızdan çıkmaz">
              Veri ve gizlilik
            </CardTitle>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                <p className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                  <HardDrive className="size-4" aria-hidden /> Kullanılan alan
                </p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
                  {usageKb.toLocaleString('tr-TR', { maximumFractionDigits: 1 })} <span className="text-sm font-semibold text-slate-500">KB</span>
                </p>
                <Progress value={usagePct} className="mt-2" />
                <p className="mt-1.5 text-xs text-slate-500">Tarayıcı kotası yaklaşık 5 MB (%{usagePct.toLocaleString('tr-TR', { maximumFractionDigits: 1 })} dolu)</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                <p className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                  <Database className="size-4" aria-hidden /> Kayıtlı oturum
                </p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">{sessions.length}</p>
                <p className="mt-1.5 text-xs text-slate-500">{sessions.filter((s) => s.demo).length ? `${sessions.filter((s) => s.demo).length} tanesi örnek veri` : 'Tümü sizin ölçümleriniz'}</p>
              </div>
            </div>

            <div className="mt-5 space-y-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              <p>
                SesNabzı bir sunucu kullanmaz. Ses analizi dahil tüm hesaplamalar tarayıcınızda yapılır ve sonuçlar yalnızca bu tarayıcının <strong>LocalStorage</strong> alanında saklanır.
                Ses kayıtlarının kendisi saklanmaz; yalnızca çıkarılan sayısal özellikler kaydedilir. Tarayıcı verilerini temizlerseniz veya başka bir cihaz kullanırsanız
                kayıtlarınız görünmez; bu yüzden düzenli yedek almanızı öneririz.
              </p>
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800">
                <p className="flex items-center gap-2 border-b border-slate-200 px-4 py-2.5 text-xs font-bold tracking-wide text-slate-500 uppercase dark:border-slate-800">
                  <KeyRound className="size-3.5" aria-hidden /> Kullanılan anahtarlar
                </p>
                <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                  {Object.entries(STORAGE_KEYS).map(([k, key]) => (
                    <li key={key} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                      <code className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-brand-700 dark:bg-slate-800 dark:text-brand-300">{key}</code>
                      <span className="text-xs text-slate-500">{KEY_INFO[k] ?? ''}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <details className="mt-5 rounded-2xl border border-slate-200 text-sm leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-300">
              <summary className="cursor-pointer px-4 py-3 font-semibold text-slate-800 dark:text-slate-100">Aydınlatma metni: hangi veri, nerede, ne kadar süre? (KVKK)</summary>
              <div className="space-y-2 border-t border-slate-200 px-4 py-3 dark:border-slate-800">
                <p>
                  <strong>Hangi veriler:</strong> isteğe bağlı ad ve doğum yılı, kullandığınız el, belirti anketi yanıtları, ses kaydından çıkarılan sayısal ölçümler (ses kaydının kendisi
                  değil), spiral ve parmak vurma ölçümleri, notlarınız. Belirti yanıtları ve ses ölçümleri 6698 sayılı KVKK kapsamında <strong>özel nitelikli (sağlık) veri</strong> sayılabilir.
                  Ad ve doğum yılı zorunlu değildir; boş bırakabilirsiniz.
                </p>
                <p>
                  <strong>Nerede:</strong> yalnızca bu tarayıcının LocalStorage alanında, <strong>şifrelenmeden</strong>. Hiçbir sunucuya, analitik aracına ya da üçüncü tarafa gönderilmez;
                  sitenin güvenlik politikası (CSP) başka adreslere bağlantıyı da engeller. Proje sahibi verilerinize erişemez.
                </p>
                <p>
                  <strong>Ne kadar süre:</strong> siz silene kadar. Süre sınırı yoktur; tarayıcı verilerini temizlemek de kayıtları siler.
                </p>
                <p>
                  <strong>Riskler:</strong> cihazı başkalarıyla ortak kullanıyorsanız aynı tarayıcı profilini açan herkes sonuçlarınızı görebilir. Tarayıcı eklentileri sayfa verisini okuyabilir.
                  Ortak bir cihazda testten sonra verilerinizi silin ya da gizli pencere kullanın (gizli pencere kapatılınca kayıtlar silinir).
                </p>
                <p>
                  <strong>Silme:</strong> aşağıdaki &quot;Tüm verileri sil&quot; düğmesi bu sitenin bütün anahtarlarını (yukarıdaki liste) tarayıcıdan kaldırır. Tek bir sonucu Geçmiş sayfasından
                  silebilirsiniz. İndirdiğiniz JSON yedekleri ve yazdırdığınız raporlar cihazınızda ayrı dosyalardır; onları kendiniz silmelisiniz.
                </p>
              </div>
            </details>

            <div className="mt-6 flex flex-wrap gap-3">
              <Button variant="secondary" icon={Download} onClick={exportJson}>
                JSON yedeği indir
              </Button>
              <Button variant="secondary" icon={Upload} onClick={() => fileRef.current?.click()}>
                Yedekten geri yükle
              </Button>
              <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={onFile} aria-hidden tabIndex={-1} />
              <Button variant="danger" icon={Trash2} onClick={() => setWipeOpen(true)} className="sm:ml-auto">
                Tüm verileri sil
              </Button>
            </div>
          </Card>
        </Reveal>

        <Disclaimer />
      </div>

      <Modal
        open={!!pendingRestore}
        onClose={() => setPendingRestore(null)}
        title="Yedekten geri yükle"
        footer={
          <>
            <Button variant="ghost" onClick={() => setPendingRestore(null)}>
              Vazgeç
            </Button>
            <Button icon={Upload} onClick={confirmRestore}>
              Geri yükle
            </Button>
          </>
        }
      >
        {pendingRestore && (
          <div className="space-y-3">
            <p>
              <strong className="break-all">{pendingRestore.fileName}</strong> dosyası okundu:
            </p>
            <ul className="list-inside list-disc space-y-1">
              <li>{pendingRestore.data.sessions.length} test oturumu</li>
              <li>Profil: {pendingRestore.data.profile ? 'var' : 'yok (mevcut profil korunur)'}</li>
              <li>Ayarlar: {pendingRestore.data.settings ? 'var' : 'yok (mevcut ayarlar korunur)'}</li>
            </ul>
            <p className="flex gap-2 rounded-xl bg-amber-50 p-3 text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
              Mevcut {sessions.length} oturumunuz bu yedektekilerle değiştirilecek. Gerekirse önce mevcut verilerin yedeğini alın.
            </p>
          </div>
        )}
      </Modal>

      <Modal
        open={wipeOpen}
        onClose={closeWipe}
        title="Tüm verileri sil"
        footer={
          <>
            <Button variant="ghost" onClick={closeWipe}>
              Vazgeç
            </Button>
            <Button variant="danger" icon={Trash2} onClick={confirmWipe} disabled={!wipeOk}>
              Kalıcı olarak sil
            </Button>
          </>
        }
      >
        <form
          onSubmit={(e) => {
            e.preventDefault()
            confirmWipe()
          }}
          className="space-y-3"
        >
          <p>
            {sessions.length} test oturumu, profil bilgileriniz ve ayarlarınız bu tarayıcıdan <strong>kalıcı olarak</strong> silinecek. Bu işlem geri alınamaz.
          </p>
          <label htmlFor="wipe-confirm" className="label">
            Onaylamak için <span className="font-mono text-rose-600">{CONFIRM_WORD}</span> yazın
          </label>
          <input id="wipe-confirm" className="input" value={wipeText} onChange={(e) => setWipeText(e.target.value)} autoComplete="off" data-autofocus placeholder={CONFIRM_WORD} />
        </form>
      </Modal>
    </Page>
  )
}
