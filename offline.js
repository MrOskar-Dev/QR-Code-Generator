import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'

const read = path => readFileSync('dist/' + path, 'utf8')
const inlinePhotos = code => code.replace(/\/assets\/[\w-]+\.webp/g,
  path=>'data:image/webp;base64,'+readFileSync('dist'+path).toString('base64'))
const html = read('index.html')
  .replace(/<link rel="(?:manifest|apple-touch-icon)"[^>]*>/g,'')
  .replace(/src="\/([^"]+\.png)"/g, (_, path) => 'src="data:image/png;base64,' + readFileSync('dist/'+path).toString('base64') + '"')
  .replace(/href="\/([^"]+\.svg)"/, (_, path) => 'href="data:image/svg+xml;base64,' + Buffer.from(read(path)).toString('base64') + '"')
  .replace(/<link rel="stylesheet"[^>]*href="\/([^"]+)"[^>]*>/, (_, path) => '<style>' + read(path) + '</style>')
  .replace(/<script type="module"[^>]*src="\/([^"]+)"[^>]*><\/script>/, (_, path) => '<script type="module">' + inlinePhotos(read(path)) + '</script>')
if (/ (src|href)="\//.test(html)) throw Error('Unexpected external asset')
writeFileSync('QR-Studio.html', html)

const files = ['/index.html','/manifest.webmanifest','/qr-180.png','/qr-192.png','/qr-512.png','/qr-mask.png',
  ...readdirSync('dist/assets').map(name=>'/assets/'+name)]
const worker = readFileSync('worker.js','utf8')
const hash = createHash('sha256').update(worker)
for (const path of files) hash.update(path).update(readFileSync('dist'+path))
writeFileSync('dist/sw.js', 'const version="qr-studio-'+hash.digest('hex').slice(0,16)+'", files='+JSON.stringify(files)+';\n'+worker)
