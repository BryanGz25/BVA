// Después de `ng build` (que ya prerenderizó las páginas públicas en HTML):
// - pone en cada página su canónica, Open Graph y el JSON-LD de la empresa con los datos del .env;
// - genera robots.txt y sitemap.xml;
// - amplía la CSP de _headers con la API, la analítica y el hash de los scripts en línea de Angular,
//   y deja la misma CSP para nginx (_csp.nginx).
//   node build/postbuild.ts
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { GENERATED_ENV } from '../src/config/env.generated'
import { PRIVATE_PATHS, PUBLIC_PAGES } from '../src/config/routes'
import { LEGAL_ENV } from '../src/config/legal'
import {
  DEFAULT_DESCRIPTION,
  OG_IMAGE_PATH,
  absoluteUrl,
  pageUrl,
  applyHtmlMeta,
  buildRobots,
  buildSitemap,
  fullTitle,
  inlineJson,
  organizationJsonLd,
  websiteJsonLd,
} from '../src/utils/seo'
import { cspSources, inlineScripts, withCspSources, withScriptHashes } from './csp'

type Env = Record<string, string | undefined>

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outDir = path.join(root, 'dist')
const env: Env = { ...GENERATED_ENV.vars }
const site = (env.VITE_SITE_URL ?? '').trim().replace(/\/+$/, '')

/** URL canónica e imagen: absolutas si hay URL del sitio, relativas si no. */
const pageMeta = (page: { path: string; title: string | null; description: string }) => ({
  title: fullTitle(page.title),
  description: page.description || DEFAULT_DESCRIPTION,
  url: site ? pageUrl(site, page.path) : page.path,
  image: site ? absoluteUrl(site, OG_IMAGE_PATH) : OG_IMAGE_PATH,
})

/** Datos estructurados de la empresa con lo configurado en el .env. */
const businessTag = () =>
  `<script type="application/ld+json" id="ld-empresa">${inlineJson(
    organizationJsonLd({
      url: site,
      email: env.VITE_CONTACT_EMAIL || 'bvabusinessolutions@gmail.com',
      phone: (env.VITE_CONTACT_WHATSAPP ?? '').replace(/\D/g, ''),
      legalName: env[LEGAL_ENV.company.name] ?? '',
      taxId: env[LEGAL_ENV.idNumber.name] ?? '',
      address: env[LEGAL_ENV.address.name] ?? '',
    }),
  )}</script><script type="application/ld+json" id="ld-sitio">${inlineJson(websiteJsonLd(site))}</script>`

const withBusiness = (html: string) =>
  html.includes('id="ld-empresa"') ? html : html.replace('</head>', `${businessTag()}</head>`)

async function emit(file: string, content: string) {
  const target = path.join(outDir, file)
  await mkdir(path.dirname(target), { recursive: true })
  await writeFile(target, content, 'utf8')
}

const shell = path.join(outDir, 'index.csr.html')
if (!existsSync(shell)) {
  console.error(`[bva] No se encontró ${shell}: ejecute primero «ng build».`)
  process.exit(1)
}

const htmlFiles: string[] = []
// Cada página pública ya viene prerenderizada: solo se completan sus etiquetas.
for (const page of PUBLIC_PAGES) {
  const file = path.join(page.path, 'index.html')
  const full = path.join(outDir, file)
  const html = existsSync(full) ? await readFile(full, 'utf8') : await readFile(shell, 'utf8')
  await emit(file, applyHtmlMeta(withBusiness(html), pageMeta(page)))
  htmlFiles.push(file)
}
// La plantilla para las rutas que se dibujan en el navegador (panel, admin, ingreso…). 404.html es la
// misma: Cloudflare Pages la sirve con estado 404 en las rutas sin archivo ni regla, y Angular muestra
// «Esta página no existe» (sin ella serviría la portada prerenderizada y la hidratación fallaría).
const shellHtml = applyHtmlMeta(withBusiness(await readFile(shell, 'utf8')), pageMeta(PUBLIC_PAGES[0]!))
await emit('index.csr.html', shellHtml)
await emit('404.html', shellHtml)
htmlFiles.push('index.csr.html', '404.html')
await rm(path.join(outDir, 'prerendered-routes.json'), { force: true })

await emit('robots.txt', buildRobots(site, PRIVATE_PATHS))
if (site) await emit('sitemap.xml', buildSitemap(site, PUBLIC_PAGES, new Date().toISOString().slice(0, 10)))

// Hash de cada script en línea de todas las páginas (los de Angular para la hidratación).
// Todos los HTML servidos (también rutas prerenderizadas fuera de PUBLIC_PAGES, como /registro).
const allHtml = (await readdir(outDir, { recursive: true })).filter((file) => file.endsWith('.html'))
const hashes = new Set<string>()
for (const file of new Set([...htmlFiles, ...allHtml])) {
  for (const code of inlineScripts(await readFile(path.join(outDir, file), 'utf8'))) {
    hashes.add(createHash('sha256').update(code, 'utf8').digest('base64'))
  }
}

const headersFile = path.join(outDir, '_headers')
if (existsSync(headersFile)) {
  const headers = withScriptHashes(withCspSources(await readFile(headersFile, 'utf8'), cspSources(env)), [...hashes])
  await writeFile(headersFile, headers, 'utf8')
  const csp = /Content-Security-Policy:\s*(.+)/.exec(headers)?.[1]?.trim()
  if (csp) await emit('_csp.nginx', `add_header Content-Security-Policy "${csp}" always;\n`)
}
console.log(`[bva] ${PUBLIC_PAGES.length} páginas con su SEO, ${hashes.size} scripts en línea permitidos por hash, robots.txt${site ? ' y sitemap.xml' : ''} listos.`)
