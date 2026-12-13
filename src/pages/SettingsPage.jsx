import { AlertTriangle, Database, Download, HardDrive, KeyRound, Monitor, Moon, Palette, RotateCcw, Save, Settings, ShieldCheck, Sun, Timer, Trash2, Upload, UserRound } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { Page } from '../components/layout/Layout'
import { Badge, Button, Card, CardTitle, Disclaimer, Modal, PageHeader, Progress, Reveal, Segmented } from '../components/ui/ui'
import { cx } from '../lib/cx'
import { useAppData } from '../context/AppDataContext'
import { useToast } from '../context/ToastContext'
import { STORAGE_KEYS, buildBackup, downloadFile, parseBackup, storageUsageKb } from '../lib/storage'

const CURRENT_YEAR = new Date().getFullYear()

const SEX_OPTIONS = [
  { value: '', label: 'Seçiniz' },
  { value: 'kadın', label: 'Kadın' },
  { value: 'erkek', label: 'Erkek' },
  { value: 'belirtmek istemiyorum', label: 'Belirtmek istemiyorum' },
]

const HAND_OPTIONS = [
  { value: 'sağ', label: 'Sağ el' },
  { value: 'sol', label: 'Sol el' },
]

const THEME_OPTIONS = [
  { value: 'system', label: 'Sistem' },
  { value: 'light', label: 'Açık' },
  { value: 'dark', label: 'Koyu' },
]

const RECORD_OPTIONS = [3, 5, 7, 10].map((s) => ({ value: s, label: `${s} sn` }))

/** LocalStorage anahtarlarının kullanıcıya açıklaması. */
const KEY_INFO = {
  sessions: 'Test oturumları ve sonuçları',
  profile: 'Profil bilgileriniz',
  settings: 'Tema ve kayıt ayarları',
  onboarding: 'Tanıtım ekranının görülme durumu',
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
    sex: profile.sex ?? '',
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
    form.sex !== (profile.sex ?? '') ||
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
      sex: form.sex,
      hand: form.hand,
      notes: form.notes.trim(),
    })
  }

  const reset = () => {
    setForm({
      name: profile.name ?? '',
      birthYear: profile.birthYear === '' || profile.birthYear == null ? '' : String(profile.birthYear),
      sex: profile.sex ?? '',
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
        <div>
          <label htmlFor={`${uid}-sex`} className="label">
            Cinsiyet
          </label>
          <select id={`${uid}-sex`} className="input" value={form.sex} onChange={set('sex')}>
            {SEX_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-xs text-slate-500">Ses perdesi cinsiyete göre farklılık gösterdiğinden yorumlamada yardımcı olur.</p>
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
          <span className={cx('text-xs', form.notes.length > 500 ? 'text-rose-600' : 'text-slate-400')}>{form.notes.length}/500</span>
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
        <Icon className="mt-0.5 size-5 shrink-0 text-slate-400" aria-hidden />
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
  const [usageKb, setUsageKb] = useState(0)
  const [pendingRestore, setPendingRestore] = useState(null) // { data, fileName }
  const [wipeOpen, setWipeOpen] = useState(false)
  const [wipeText, setWipeText] = useState('')

  // Kullanım, sağlayıcı LocalStorage'a yazdıktan sonra okunmalı: bu yüzden bir sonraki döngüye ertelenir
  useEffect(() => {
    const t = setTimeout(() => setUsageKb(storageUsageKb()), 0)
    return () => clearTimeout(t)
  }, [sessions, profile, settings])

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
                <Segmented options={THEME_OPTIONS} value={themeValue} onChange={setTheme} />
              </SettingRow>
              <SettingRow icon={Timer} title="Ses kayıt süresi" desc="Ses testinde 'aaa' sesinin kaydedileceği süre. 5 saniye önerilir; daha uzun kayıt daha kararlı ölçüm sağlar.">
                <Segmented options={RECORD_OPTIONS} value={settings.recordSeconds} onChange={setRecord} />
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
          <input id="wipe-confirm" className="input" value={wipeText} onChange={(e) => setWipeText(e.target.value)} autoComplete="off" autoFocus placeholder={CONFIRM_WORD} />
        </form>
      </Modal>
    </Page>
  )
}
