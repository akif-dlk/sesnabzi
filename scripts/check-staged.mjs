// Commit'e girecek içeriği (git index'i) çalışma ağacından bağımsız denetler.
//
// Tur 4'te ortaya çıktı: kanca `npm run check`'i diskteki dosyalarda çalıştırıyordu.
// İş bitip sonradan `git add -p` ile bölündüğünde kanca hep bitmiş hâli gördü ve
// tur 3'ün 7 commit'inin 6'sı tek başına check'ten geçmiyordu. Bu betik index'i
// geçici bir klasöre çıkarır (git checkout-index), node_modules'ü bağlar ve
// kontrolleri orada çalıştırır. Böylece denetlenen şey tam olarak commit'in kendisidir.
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim()
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sesnabzi-staged-'))
const nm = path.join(dir, 'node_modules')

function cleanup() {
  // Önce bağlantıyı kopar; aksi hâlde silme işlemi gerçek node_modules'e inebilir.
  try { fs.unlinkSync(nm) } catch { /* yoksa sorun değil */ }
  fs.rmSync(dir, { recursive: true, force: true })
}

let status = 1
try {
  execFileSync('git', ['checkout-index', '-a', `--prefix=${dir}${path.sep}`], { cwd: root, stdio: 'inherit' })
  fs.symlinkSync(path.join(root, 'node_modules'), nm, 'junction')
  console.log(`check-staged: index ${dir} klasörüne çıkarıldı, kontroller orada çalışıyor…`)
  const r = spawnSync('npm', ['run', 'check', '--silent'], { cwd: dir, stdio: 'inherit', shell: true })
  status = r.status ?? 1
} finally {
  cleanup()
}
process.exit(status)
