// Tema tercihini sayfa çizilmeden uygula (beyaz yanıp sönmeyi önler).
// Ayrı dosyada: Content-Security-Policy satır içi betiğe izin vermez.
try {
  const s = JSON.parse(localStorage.getItem('sesnabzi:settings') || '{}')
  const dark = s && s.theme ? s.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches
  if (dark) document.documentElement.classList.add('dark')
} catch {
  /* bozuk ayar: varsayılan tema */
}
