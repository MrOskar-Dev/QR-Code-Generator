import { createServer } from 'node:http'
import { execFile } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { handleArt, checkConnection } from './netlify/functions/art.mjs'

let host, origin
const html = new URL('./QR-Studio.html', import.meta.url)
let busy = false
let checking
export const server = createServer(async (req, res) => {
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Frame-Options','DENY')
  if (req.headers.host !== host || (req.method === 'POST' && req.headers.origin !== origin))
    return res.writeHead(403).end()
  if (req.url === '/' && req.method === 'GET')
    return res.writeHead(200, {'Content-Type':'text/html; charset=utf-8'}).end(readFileSync(html))
  if (req.url !== '/.netlify/functions/art') return res.writeHead(404).end()
  if (req.method === 'GET') {
    checking ??= checkConnection(process.env).finally(() => { checking = null })
    const status = await checking
    console.log(status.message)
    return res.writeHead(200, {'Content-Type':'application/json'}).end(JSON.stringify({...status,local:true}))
  }
  if (busy) return res.writeHead(429).end()
  busy = true
  try {
    let body = ''
    req.setEncoding('utf8')
    for await (const chunk of req) {
      body += chunk
      if (body.length > 2800000) return res.writeHead(413).end()
    }
    const request = new Request(origin + req.url, {
      method: req.method, body: body || undefined, headers: req.headers
    })
    const response = await handleArt(request, process.env)
    res.writeHead(response.status, {'Content-Type':'application/json'}).end(await response.text())
  } catch { res.writeHead(400).end() }
  finally { busy = false }
})
server.once('error', error => {
  if (error.code !== 'EADDRINUSE') throw error
  server.listen(0, '127.0.0.1')
})
server.on('listening', () => {
  host = '127.0.0.1:' + server.address().port
  origin = 'http://' + host
  console.log('QR Studio: ' + origin + '  (leave this window open)')
  if (process.argv.includes('--open') && process.platform === 'win32')
    execFile('explorer.exe', [origin + '/#art'], {env:{SystemRoot:process.env.SystemRoot,PATH:process.env.PATH}}, () => {})
})
server.listen(4178, '127.0.0.1')
