// Derleme sonrası denetim: giriş sayfası (/) grafik kütüphanesini (recharts, ~146 kB gzip) indirmemeli ve
// toplam JavaScript'i bir bütçenin altında kalmalı.
// Tur 4: React recharts'la aynı parçaya düştüğü için index.html grafik parçasını modulepreload ediyordu.
// Tur 5 (bulgu 12): yalnızca index.html'e bakmak yetmiyordu; giriş betiği + tembel Home sayfası parçasının
// statik import kapanışı dolaşılıyor (Home grafik parçasını statik import etse eski denetim görmezdi).
import { readFileSync, readdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

const BUDGET_KB = 180 // giriş sayfası JS, gzip
const dir = 'dist/assets'
const files = readdirSync(dir)
const html = readFileSync('dist/index.html', 'utf8')
const entry = html.match(/<script type="module"[^>]*src="\/assets\/([^"]+)"/)?.[1]
const preloads = [...html.matchAll(/rel="modulepreload"[^>]*href="\/assets\/([^"]+)"/g)].map((m) => m[1])
const charts = files.find((f) => /^charts-.*\.js$/.test(f))
const home = files.find((f) => /^Home-.*\.js$/.test(f))

let hata = 0
const fail = (msg) => {
  console.error(`✗ ${msg}`)
  hata++
}
if (!entry) fail('dist/index.html içinde giriş betiği bulunamadı')
if (!home) fail('Home sayfası parçası (Home-*.js) bulunamadı')

/** Statik importlar: `import"./x.js"`, `from"./x.js"`. Dinamik `import("./x.js")` sayılmaz. */
const staticImports = (src) =>
  [...src.matchAll(/(?:^|[;\s}])(?:import|from)\s*["']\.\/([^"']+\.js)["']/g)].map((m) => m[1]).filter((f) => files.includes(f))

const closure = new Set()
const walk = (f) => {
  if (closure.has(f)) return
  closure.add(f)
  staticImports(readFileSync(`${dir}/${f}`, 'utf8')).forEach(walk)
}
;[entry, home, ...preloads].filter(Boolean).forEach(walk)

if (charts && closure.has(charts)) fail(`Giriş sayfası grafik parçasını statik olarak yüklüyor: ${charts}`)
if (charts && preloads.includes(charts)) fail(`index.html grafik parçasını önceden yüklüyor: ${charts}`)

const gz = [...closure].map((f) => [f, gzipSync(readFileSync(`${dir}/${f}`)).length / 1024])
const total = gz.reduce((s, [, k]) => s + k, 0)
if (total > BUDGET_KB) fail(`Giriş sayfası JS'i ${total.toFixed(1)} kB gzip; bütçe ${BUDGET_KB} kB`)

if (!hata) {
  console.log(`✔ Giriş sayfası grafik parçasını yüklemiyor; JS ${total.toFixed(1)} kB gzip (bütçe ${BUDGET_KB} kB)`)
  gz.sort((a, b) => b[1] - a[1]).forEach(([f, k]) => console.log(`    ${k.toFixed(1).padStart(6)} kB  ${f}`))
}
process.exit(hata ? 1 : 0)
