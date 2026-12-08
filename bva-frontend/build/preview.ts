// Sirve dist/ como lo haría el hosting: archivos, el index.html de cada ruta y, si no existe, index.csr.html,
// con las cabeceras de `/*` en _headers (CSP incluida) para notar a tiempo lo que el navegador bloquearía.
// Como el nginx de producción, reenvía /api/ a la API (BVA_API, por omisión http://localhost:4000).
//   node build/preview.ts   →   http://localhost:4173
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs'
import { createServer, request } from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist')
const PORT = Number(process.env.PORT ?? 4173)
const API = new URL(process.env.BVA_API ?? 'http://localhost:4000')
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon',
}

/** Cabeceras del bloque `/*` de _headers; sin HSTS ni el paso a https, que en local no aplican. */
const readHeaders = (): Record<string, string> => {
  const file = path.join(dist, '_headers')
  if (!existsSync(file)) return {}
  const headers: Record<string, string> = {}
  let inAll = false
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (!line.trim() || line.startsWith('#')) continue
    if (!/^\s/.test(line)) {
      inAll = line.trim() === '/*'
      continue
    }
    const at = line.indexOf(':')
    if (!inAll || at < 0) continue
    const name = line.slice(0, at).trim()
    if (name === 'Strict-Transport-Security') continue
    headers[name] = line.slice(at + 1).trim().replace(/;\s*upgrade-insecure-requests/, '')
  }
  return headers
}
const HEADERS = readHeaders()

const resolve = (url: string) => {
  const clean = path.normalize(decodeURIComponent(url.split(/[?#]/)[0] ?? '/')).replace(/^[\\/]+/, '')
  const file = path.join(dist, clean)
  if (!file.startsWith(dist)) return path.join(dist, 'index.csr.html')
  if (existsSync(file) && statSync(file).isFile()) return file
  const page = path.join(file, 'index.html')
  return existsSync(page) ? page : path.join(dist, 'index.csr.html')
}

createServer((req, res) => {
  if (req.url?.startsWith('/api/')) {
    const upstream = request(
      { hostname: API.hostname, port: API.port, path: req.url, method: req.method, headers: { ...req.headers, 'x-forwarded-proto': 'http' } },
      (reply) => {
        res.writeHead(reply.statusCode ?? 502, reply.headers)
        reply.pipe(res)
      },
    )
    upstream.on('error', () => {
      res.writeHead(502, { 'Content-Type': 'application/json' })
      res.end('{"error":"La API no responde."}')
    })
    req.pipe(upstream)
    return
  }
  const file = resolve(req.url ?? '/')
  res.writeHead(200, { ...HEADERS, 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream' })
  createReadStream(file).pipe(res)
}).listen(PORT, () => console.log(`[bva] dist/ en http://localhost:${PORT}`))
