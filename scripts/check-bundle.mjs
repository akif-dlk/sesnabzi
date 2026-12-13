// Derleme sonrası denetim: giriş sayfası grafik kütüphanesini (recharts, ~146 kB gzip) indirmemeli.
// Tur 4: React recharts'la aynı parçaya düştüğü için index.html grafik parçasını modulepreload ediyordu.
import { readFileSync, readdirSync } from 'node:fs'

const html = readFileSync('dist/index.html', 'utf8')
const entry = html.match(/<script type="module"[^>]*src="\/assets\/([^"]+)"/)?.[1]
const preloads = [...html.matchAll(/rel="modulepreload"[^>]*href="\/assets\/([^"]+)"/g)].map((m) => m[1])
const charts = readdirSync('dist/assets').find((f) => /^charts-.*\.js$/.test(f))
let hata = 0
if (!entry) {
  console.error('✗ dist/index.html içinde giriş betiği bulunamadı')
  hata++
}
if (charts && preloads.includes(charts)) {
  console.error(`✗ Giriş sayfası grafik parçasını önceden yüklüyor: ${charts}`)
  hata++
}
if (entry && charts && readFileSync(`dist/assets/${entry}`, 'utf8').includes(`./${charts}`)) {
  console.error(`✗ Giriş betiği grafik parçasını doğrudan içe aktarıyor: ${charts}`)
  hata++
}
if (!hata) console.log(`✔ Giriş sayfası grafik parçasını yüklemiyor (önceden yüklenen: ${preloads.join(', ')})`)
process.exit(hata ? 1 : 0)
