import { readFileSync, writeFileSync } from 'node:fs'

const read = path => readFileSync('dist/' + path, 'utf8')
const html = read('index.html')
  .replace(/src="\/([^"]+\.png)"/g, (_, path) => 'src="data:image/png;base64,' + readFileSync('dist/'+path).toString('base64') + '"')
  .replace(/href="\/([^"]+\.svg)"/, (_, path) => 'href="data:image/svg+xml;base64,' + Buffer.from(read(path)).toString('base64') + '"')
  .replace(/<link rel="stylesheet"[^>]*href="\/([^"]+)"[^>]*>/, (_, path) => '<style>' + read(path) + '</style>')
  .replace(/<script type="module"[^>]*src="\/([^"]+)"[^>]*><\/script>/, (_, path) => '<script type="module">' + read(path) + '</script>')
if (/ (src|href)="\//.test(html)) throw Error('Unexpected external asset')
writeFileSync('QR-Studio.html', html)
