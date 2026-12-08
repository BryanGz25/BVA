// Sirve dist/ como Cloudflare Pages: primero las reglas de _redirects, luego los archivos (un «.html»
// redirige a la dirección sin extensión y cada carpeta se sirve con «/») y, si nada coincide, 404.html
// con estado 404. Aplica las cabeceras de `/*` en _headers (CSP incluida) para notar a tiempo lo que el
// navegador bloquearía, y reenvía /api/ a la API (BVA_API, por omisión http://localhost:4000).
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

type Rule = { from: string; to: string; status: number }
type Served = { file: string; status: number } | { redirect: string }

/** Reglas de dist/_redirects: origen exacto o «/prefijo/*», destino y estado. */
const readRules = (): Rule[] => {
  const file = path.join(dist, '_redirects')
  if (!existsSync(file)) return []
  return readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => {
      const [from = '', to = '', status = '302'] = line.split(/\s+/)
      return { from, to, status: Number(status) }
    })
}
const RULES = readRules()
const matches = (rule: Rule, pathname: string) =>
  rule.from.endsWith('/*') ? pathname.startsWith(rule.from.slice(0, -1)) : pathname === rule.from

const fileAt = (rel: string) => {
  const file = path.join(dist, path.normalize(rel))
  return file.startsWith(dist) && existsSync(file) && statSync(file).isFile() ? file : null
}

/** Un archivo como lo resuelve Cloudflare Pages, o la redirección que haría. */
const asset = (pathname: string): Served | null => {
  if (pathname.endsWith('/index.html')) return { redirect: pathname.slice(0, -'index.html'.length) }
  if (pathname.endsWith('.html')) return { redirect: pathname.slice(0, -'.html'.length) }
  if (pathname.endsWith('/')) {
    const index = fileAt(`${pathname}index.html`)
    return index ? { file: index, status: 200 } : null
  }
  const exact = fileAt(pathname) ?? fileAt(`${pathname}.html`)
  if (exact) return { file: exact, status: 200 }
  return fileAt(`${pathname}/index.html`) ? { redirect: `${pathname}/` } : null
}

/** Las reglas van antes que los archivos (como en Cloudflare); una reescritura 200 no vuelve a pasar por ellas. */
const serve = (pathname: string): Served => {
  const rule = RULES.find((r) => matches(r, pathname))
  if (rule && rule.status !== 200) return { redirect: rule.to }
  const found = asset(rule ? rule.to : pathname)
  if (found) return found
  const notFound = fileAt('404.html')
  return notFound ? { file: notFound, status: 404 } : { file: path.join(dist, 'index.html'), status: 200 }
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
  const served = serve(decodeURIComponent((req.url ?? '/').split(/[?#]/)[0] ?? '/'))
  if ('redirect' in served) {
    res.writeHead(308, { ...HEADERS, Location: served.redirect })
    res.end()
    return
  }
  res.writeHead(served.status, { ...HEADERS, 'Content-Type': TYPES[path.extname(served.file)] ?? 'application/octet-stream' })
  createReadStream(served.file).pipe(res)
}).listen(PORT, () => console.log(`[bva] dist/ en http://localhost:${PORT}`))
