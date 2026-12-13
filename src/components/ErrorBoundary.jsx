import { Component } from 'react'

/**
 * Beklenmeyen bir çalışma zamanı hatasında tüm uygulamanın beyaz ekrana düşmesini önler.
 * Bağlam (Context) kullanmaz; böylece sağlayıcıların kendisi hata verse bile çalışır.
 * `resetKey` değişince (ör. sayfa değişimi) hata durumu temizlenir.
 */
export default class ErrorBoundary extends Component {
  state = { error: null, key: this.props.resetKey }

  static getDerivedStateFromError(error) {
    return { error }
  }

  static getDerivedStateFromProps(props, state) {
    return props.resetKey !== state.key ? { error: null, key: props.resetKey } : null
  }

  componentDidCatch(error, info) {
    console.error('Uygulama hatası:', error, info?.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div role="alert" className="mx-auto my-16 max-w-lg rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-sm dark:border-rose-500/30 dark:bg-slate-900">
        <p className="text-4xl" aria-hidden>
          ⚠️
        </p>
        <h1 className="mt-3 text-xl font-bold text-slate-900 dark:text-white">Bir şeyler ters gitti</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Bu sayfa beklenmeyen bir hatayla karşılaştı. Kayıtlı verileriniz silinmedi. Sayfayı yenileyebilir ya da ana sayfaya dönebilirsiniz.
        </p>
        <p className="mt-3 rounded-xl bg-slate-100 px-3 py-2 font-mono text-xs break-words text-slate-600 dark:bg-slate-800 dark:text-slate-300">{String(this.state.error?.message ?? this.state.error)}</p>
        <div className="mt-6 flex justify-center gap-3">
          <button type="button" className="rounded-2xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700" onClick={() => window.location.reload()}>
            Sayfayı yenile
          </button>
          <a href="/" className="rounded-2xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
            Ana sayfa
          </a>
        </div>
      </div>
    )
  }
}
