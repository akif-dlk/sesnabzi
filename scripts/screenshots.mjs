/**
 * Uçtan uca duman testi ve ekran görüntüsü üretici.
 *
 * Yüklü Chrome/Edge'i görünmez (headless) modda açar, Chrome DevTools Protokolü (CDP) ile
 * tüm sayfaları gezer, konsol hatalarını raporlar ve docs/screenshots/ altına görüntü kaydeder.
 * Ek bağımlılık gerektirmez (Node 22+ yerleşik WebSocket kullanır).
 *
 * Kullanım:  npm run dev   (ayrı terminalde)
 *            npm run screenshots              -> http://localhost:5173
 *            node scripts/screenshots.mjs http://localhost:4173
 */
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const BASE = process.argv[2] ?? 'http://localhost:5173'
const OUT = new URL('../docs/screenshots/', import.meta.url)
const PORT = 9333
const BROWSERS = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean)

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/** Örnek oturumlar: geçmiş ve sonuç sayfalarını dolu göstermek için (uygulamadaki demo verisiyle aynı üretici). */
async function demoSessions() {
  const { buildDemoSessions } = await import('../src/components/history/demoData.js')
  const { createPredictor } = await import('../src/lib/model.js')
  const predictor = createPredictor(JSON.parse(readFileSync(new URL('../src/data/model.json', import.meta.url), 'utf8')))
  // Uygulama yeni oturumu listenin başına ekler: en yeni en üstte olacak şekilde ters çevrilir
  return buildDemoSessions(new Date(), predictor)
    .map((s, i) => ({ id: `demo-${i + 1}`, ...s }))
    .reverse()
}

async function main() {
  // Ön kontrol: sunucu kapalıysa her sayfa "boş" görünür; bunu açık bir mesajla bildir
  try {
    await fetch(BASE, { signal: AbortSignal.timeout(5000) })
  } catch {
    console.error(`Sunucuya ulaşılamadı: ${BASE}\nÖnce başka bir terminalde "npm run dev" çalıştırın.`)
    process.exit(2)
  }
  const exe = BROWSERS.find((p) => existsSync(p))
  if (!exe) throw new Error('Chrome veya Edge bulunamadı. CHROME_PATH ortam değişkenini ayarlayın.')
  const profile = mkdtempSync(join(tmpdir(), 'sesnabzi-cdp-'))
  const proc = spawn(exe, [
    '--headless=new',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${profile}`,
    '--hide-scrollbars',
    '--mute-audio',
    '--no-first-run',
    '--window-size=1440,900',
  ])

  let wsUrl
  for (let i = 0; i < 50 && !wsUrl; i++) {
    await sleep(200)
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()
      wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl
    } catch {
      /* tarayıcı henüz hazır değil */
    }
  }
  if (!wsUrl) throw new Error('Tarayıcıya bağlanılamadı.')

  const ws = new WebSocket(wsUrl)
  await new Promise((r) => ws.addEventListener('open', r, { once: true }))
  let id = 0
  const pending = new Map()
  const errors = []
  ws.addEventListener('message', (e) => {
    const msg = JSON.parse(e.data)
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id)
      pending.delete(msg.id)
      if (msg.error) reject(new Error(msg.error.message))
      else resolve(msg.result)
    } else if (msg.method === 'Runtime.exceptionThrown') {
      errors.push(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text)
    } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      errors.push(msg.params.args.map((a) => a.value ?? a.description).join(' '))
    }
  })
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      pending.set(++id, { resolve, reject })
      ws.send(JSON.stringify({ id, method, params }))
    })
  const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value

  await send('Page.enable')
  await send('Runtime.enable')

  const setViewport = (width, height, mobile = false) =>
    send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: mobile ? 2 : 1, mobile })

  async function visit(path, { theme = 'light', scroll = true } = {}) {
    errors.length = 0
    await send('Page.navigate', { url: BASE + path })
    await sleep(600)
    await evaluate(`localStorage.setItem('sesnabzi:settings', JSON.stringify({ theme: '${theme}', recordSeconds: 5 })); document.documentElement.classList.toggle('dark', ${theme === 'dark'}); true`)
    await sleep(900)
    if (scroll) {
      // Görünüme girince beliren (Reveal) bölümleri tetiklemek için sayfayı adım adım kaydır
      const h = await evaluate('document.documentElement.scrollHeight')
      for (let y = 0; y < h; y += 500) {
        await evaluate(`document.documentElement.scrollTop = ${y}; true`)
        await sleep(140)
      }
      await evaluate('document.documentElement.scrollTop = 0; true')
      await sleep(1600)
    }
    return [...errors]
  }

  let viewport = { width: 1440, height: 900, mobile: false }
  async function shot(name, { full = false } = {}) {
    if (full) {
      // captureBeyondViewport, grafiklerin (ResponsiveContainer) yakalama sırasında yeniden
      // boyutlanmasına yol açıyor; bunun yerine görünüm yüksekliği sayfa boyuna ayarlanır.
      const height = Math.min(await evaluate('document.documentElement.scrollHeight'), 9000)
      await setViewport(viewport.width, height, viewport.mobile)
      await sleep(1500)
    }
    // WebP (kalite 85): PNG'ye göre ~10 kat küçük, GitHub README'de sorunsuz görüntülenir
    const { data } = await send('Page.captureScreenshot', { format: 'webp', quality: 85 })
    writeFileSync(new URL(`${name}.webp`, OUT), Buffer.from(data, 'base64'))
    if (full) {
      await setViewport(viewport.width, viewport.height, viewport.mobile)
      await sleep(300)
    }
  }

  mkdirSync(OUT, { recursive: true })
  await setViewport(1440, 900)

  // Demo verisini yükle
  await send('Page.navigate', { url: BASE + '/' })
  await sleep(800)
  const sessions = await demoSessions()
  await evaluate(`localStorage.setItem('sesnabzi:sessions', ${JSON.stringify(JSON.stringify(sessions))}); true`)
  const fullId = sessions.find((s) => s.kind === 'full').id

  const pages = [
    ['/', 'ana-sayfa'],
    ['/testler', 'testler'],
    ['/tarama', 'tam-tarama'],
    ['/test/ses', 'ses-testi'],
    ['/test/spiral', 'spiral-testi'],
    ['/test/dokunma', 'parmak-vurma-testi'],
    ['/test/anket', 'belirti-anketi'],
    [`/sonuc/${fullId}`, 'sonuc-raporu'],
    ['/gecmis', 'gecmis-paneli'],
    ['/model', 'model-ve-veri'],
    ['/rehber', 'rehber'],
    ['/hakkinda', 'proje-ve-yapay-zeka'],
    ['/ayarlar', 'ayarlar'],
    ['/olmayan-sayfa', '404'],
  ]

  let failed = 0
  for (const [path, name] of pages) {
    const errs = await visit(path)
    const title = await evaluate('document.querySelector("main h1")?.textContent ?? null')
    // Vite derleme hatası katmanı ya da boş sayfa da hatadır (konsola hata düşmese bile)
    if (await evaluate('!!document.querySelector("vite-error-overlay")')) errs.push('Vite derleme hatası katmanı görüntülendi')
    if (!title) errs.push('Sayfada <h1> başlığı yok (sayfa çizilmemiş olabilir)')
    const overflow = await evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
    if (overflow > 1) errs.push(`Yatay taşma: ${overflow} px`)
    console.log(`${errs.length ? '✘' : '✔'} ${path.padEnd(22)} ${title ?? '(başlık yok)'}`)
    errs.forEach((e) => console.log('    hata:', String(e).split('\n')[0]))
    if (errs.length) failed++
    await shot(name)
    if (['/', '/model', `/sonuc/${fullId}`, '/gecmis', '/hakkinda'].includes(path)) await shot(`${name}-tam`, { full: true })
  }

  // Klavye/ekran okuyucu odağı (tur 5, bulgu 5): rota değişiminde h1'e, örnek ses yüklenince "Analiz Et"e
  const active = () => evaluate('(() => { const a = document.activeElement; return a.tagName + ":" + a.textContent.trim().slice(0, 40) })()')
  await visit('/testler', { scroll: false })
  await evaluate('document.querySelector(\'main a[href="/test/ses"]\').click(); true')
  await sleep(1500)
  const odakRota = await active()
  const button = (t) => `[...document.querySelectorAll('main button')].find((b) => b.textContent.includes('${t}'))`
  await evaluate(`${button('Örnek Ses')}.click(); true`)
  await sleep(1000)
  await evaluate(`${button('Temiz ses')}.click(); true`)
  await sleep(2000)
  const odakDugme = await active()
  const durum = await evaluate('document.querySelector("main [role=status]")?.textContent ?? ""')
  const odakOk = odakRota.startsWith('H1:Ses Analizi') && odakDugme.startsWith('BUTTON:Yapay Zeka ile Analiz Et') && durum.includes('Ses hazır')
  console.log(`${odakOk ? '✔' : '✘'} Odak: rota → ${odakRota}; örnek ses → ${odakDugme}; durum: "${durum}"`)
  if (!odakOk) failed++

  // Koyu tema ve mobil görünümler
  await visit('/', { theme: 'dark' })
  await shot('ana-sayfa-koyu')
  await visit(`/sonuc/${fullId}`, { theme: 'dark' })
  await shot('sonuc-raporu-koyu')
  viewport = { width: 390, height: 844, mobile: true }
  await setViewport(390, 844, true)
  await visit('/', { theme: 'light' })
  await shot('mobil-ana-sayfa')
  await visit('/gecmis', { theme: 'dark' })
  await shot('mobil-gecmis')

  // 390 px genişlikte her sayfada yatay taşma olmamalı
  for (const [path] of pages) {
    await visit(path === '/sonuc/demo-8' ? `/sonuc/${fullId}` : path, { theme: 'light' })
    const overflow = await evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
    if (overflow > 1) {
      console.log(`✘ mobil ${path}: ${overflow} px yatay taşma`)
      failed++
    }
  }
  if (!failed) console.log('✔ Mobil (390 px): hiçbir sayfada yatay taşma yok')

  ws.close()
  proc.kill()
  await sleep(500)
  try {
    rmSync(profile, { recursive: true, force: true })
  } catch {
    /* Windows dosya kilidi: geçici klasör sonra temizlenir */
  }
  console.log(failed ? `\n${failed} kontrol başarısız.` : '\nTüm sayfalar hatasız yüklendi. Görüntüler: docs/screenshots/')
  process.exit(failed ? 1 : 0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
