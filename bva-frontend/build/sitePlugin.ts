import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { HtmlTagDescriptor, Plugin, ResolvedConfig } from 'vite'
import { PRIVATE_PATHS, PUBLIC_PAGES } from '../src/config/routes'
import { LEGAL_ENV } from '../src/config/legal'
import {
  DEFAULT_DESCRIPTION,
  OG_IMAGE_PATH,
  absoluteUrl,
  applyHtmlMeta,
  buildRobots,
  buildSitemap,
  fullTitle,
  inlineJson,
  organizationJsonLd,
} from '../src/utils/seo'
import { cspSources, withCspSources } from './csp'
import { isStrictRelease, releaseProblems } from './envCheck'

type Env = Record<string, string | undefined>

const siteUrlOf = (env: Env) => (env.VITE_SITE_URL ?? '').trim().replace(/\/+$/, '')

/** URL canónica e imagen: absolutas si hay URL del sitio, relativas si no. */
const pageMeta = (env: Env, page: { path: string; title: string | null; description: string }) => {
  const site = siteUrlOf(env)
  return {
    title: fullTitle(page.title),
    description: page.description || DEFAULT_DESCRIPTION,
    url: site ? absoluteUrl(site, page.path) : page.path,
    image: site ? absoluteUrl(site, OG_IMAGE_PATH) : OG_IMAGE_PATH,
  }
}

/** Datos estructurados de la empresa con lo configurado en el .env. */
const businessTag = (env: Env): HtmlTagDescriptor => ({
  tag: 'script',
  attrs: { type: 'application/ld+json' },
  injectTo: 'head',
  children: inlineJson(
    organizationJsonLd({
      url: siteUrlOf(env),
      email: env.VITE_CONTACT_EMAIL || 'bvabusinessolutions@gmail.com',
      phone: (env.VITE_CONTACT_WHATSAPP ?? '').replace(/\D/g, ''),
      legalName: env[LEGAL_ENV.company.name] ?? '',
      taxId: env[LEGAL_ENV.idNumber.name] ?? '',
      address: env[LEGAL_ENV.address.name] ?? '',
    }),
  ),
})

/** Escribe un archivo dentro de dist/, creando la carpeta si hace falta. */
async function emit(outDir: string, file: string, content: string) {
  const target = path.join(outDir, file)
  await mkdir(path.dirname(target), { recursive: true })
  await writeFile(target, content, 'utf8')
}

/**
 * Plugin del sitio BVA:
 * 1. Revisa que estén los datos reales (WhatsApp, URL, datos legales). En un build de producción
 *    real (ver isStrictRelease) detiene el build; en los demás solo avisa.
 * 2. Pone en index.html las etiquetas de la portada y el JSON-LD de la empresa.
 * 3. Al terminar el build genera robots.txt, sitemap.xml, un index.html por ruta pública con su
 *    título, descripción y Open Graph (para WhatsApp, Facebook y buscadores) y amplía la CSP de
 *    _headers con la API y la analítica configuradas.
 */
export function bvaSitePlugin(): Plugin {
  let config: ResolvedConfig
  let env: Env = {}

  return {
    name: 'bva-site',

    configResolved(resolved) {
      config = resolved
      env = { ...resolved.env }
      if (resolved.command !== 'build' || resolved.mode === 'test') return
      const problems = releaseProblems(env)
      if (problems.length === 0) return
      const list = problems.map((p) => `  - ${p}`).join('\n')
      if (isStrictRelease(resolved.mode, env, process.env)) {
        throw new Error(`[bva] Faltan datos reales para publicar en producción:\n${list}\nComplete el .env (ver .env.example).`)
      }
      resolved.logger.warn(`\n[bva] Aviso: faltan datos reales (este build no debe publicarse así):\n${list}\n`)
    },

    transformIndexHtml(html) {
      const home = PUBLIC_PAGES[0]
      return { html: applyHtmlMeta(html, pageMeta(env, home)), tags: [businessTag(env)] }
    },

    async closeBundle() {
      if (config.command !== 'build' || config.build.ssr) return
      const outDir = path.resolve(config.root, config.build.outDir)
      const indexFile = path.join(outDir, 'index.html')
      if (!existsSync(indexFile)) return
      const site = siteUrlOf(env)
      const html = await readFile(indexFile, 'utf8')

      // HTML por ruta: /servicios/index.html con sus propias etiquetas (sin SSR del contenido).
      for (const page of PUBLIC_PAGES.slice(1)) {
        await emit(outDir, path.join(page.path, 'index.html'), applyHtmlMeta(html, pageMeta(env, page)))
      }

      await emit(outDir, 'robots.txt', buildRobots(site, PRIVATE_PATHS))
      if (site) {
        const today = new Date().toISOString().slice(0, 10)
        await emit(outDir, 'sitemap.xml', buildSitemap(site, PUBLIC_PAGES, today))
      }

      const headersFile = path.join(outDir, '_headers')
      if (existsSync(headersFile)) {
        const headers = await readFile(headersFile, 'utf8')
        await writeFile(headersFile, withCspSources(headers, cspSources(env)), 'utf8')
      }
    },
  }
}
