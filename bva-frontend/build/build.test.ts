import { describe, expect, it } from 'vitest'
import { cspSources, withCspSources } from './csp'
import { isStrictRelease, releaseProblems } from './envCheck'
import { applyHtmlMeta, buildRobots, buildSitemap, organizationJsonLd } from '../src/utils/seo'

const READY = {
  VITE_CONTACT_WHATSAPP: '506 7012 3456',
  VITE_SITE_URL: 'https://bva.example',
  VITE_LEGAL_COMPANY: 'Empresa de prueba S.A.',
  VITE_LEGAL_ID: '3-101-000000',
  VITE_LEGAL_ADDRESS: 'San José, Costa Rica',
  VITE_LEGAL_HOSTING: 'Proveedor de prueba',
}

describe('datos reales antes de publicar', () => {
  it('detecta lo que falta, el número de relleno y los corchetes', () => {
    expect(releaseProblems(READY)).toEqual([])
    expect(releaseProblems({})).toHaveLength(6)
    const fake = releaseProblems({ ...READY, VITE_CONTACT_WHATSAPP: '50688888888', VITE_LEGAL_ID: '[CÉDULA]' })
    expect(fake).toHaveLength(2)
  })

  it('solo detiene el build cuando va a producción', () => {
    expect(isStrictRelease('production', {}, {})).toBe(false)
    expect(isStrictRelease('production', { VITE_SITE_URL: 'http://localhost:4173' }, {})).toBe(false)
    expect(isStrictRelease('production', { VITE_SITE_URL: 'https://bva.example' }, {})).toBe(true)
    expect(isStrictRelease('production', {}, { BVA_STRICT_ENV: '1' })).toBe(true)
    expect(isStrictRelease('production', READY, { BVA_STRICT_ENV: '0' })).toBe(false)
    expect(isStrictRelease('development', READY, { BVA_STRICT_ENV: '1' })).toBe(false)
  })
})

describe('política de contenido', () => {
  const headers = "/*\n  Content-Security-Policy: default-src 'self'; script-src 'self'; connect-src 'self'; object-src 'none'\n"

  it('agrega el origen de la API y de la analítica', () => {
    const sources = cspSources({
      VITE_API_URL: 'https://api.bva.example/api',
      VITE_ANALYTICS_PROVIDER: 'plausible',
      VITE_ANALYTICS_ID: 'bva.example',
    })
    const out = withCspSources(headers, sources)
    expect(out).toContain("connect-src 'self' https://api.bva.example https://plausible.io;")
    expect(out).toContain("script-src 'self' https://plausible.io;")
  })

  it('con la API en el mismo sitio no cambia nada', () => {
    expect(withCspSources(headers, cspSources({ VITE_API_URL: '/api' }))).toBe(headers)
  })
})

describe('archivos para buscadores', () => {
  it('genera sitemap y robots con la URL del sitio', () => {
    const map = buildSitemap('https://bva.example/', [{ path: '/servicios', priority: 0.9 }], '2026-12-01')
    expect(map).toContain('<loc>https://bva.example/servicios/</loc>')
    expect(buildRobots('https://bva.example', ['/panel'])).toContain('Sitemap: https://bva.example/sitemap.xml')
    expect(buildRobots('', ['/panel'])).not.toContain('Sitemap')
  })

  it('pone las etiquetas de cada página en el HTML', () => {
    const html = '<title>x</title><meta name="description" content="x" /><meta property="og:title" content="x" /><link rel="canonical" href="/" />'
    const out = applyHtmlMeta(html, { title: 'A & "B" $1', description: 'D', url: 'https://bva.example/a', image: '/i.jpg' })
    expect(out).toContain('<title>A &amp; &quot;B&quot; $1</title>')
    expect(out).toContain('content="D"')
    expect(out).toContain('href="https://bva.example/a"')
  })

  it('no publica datos legales de relleno en los datos estructurados', () => {
    const data = organizationJsonLd({ url: '', email: 'a@bva.example', phone: '', legalName: '[RAZÓN SOCIAL]', taxId: '', address: '' })
    expect(JSON.stringify(data)).not.toContain('RAZÓN SOCIAL')
    expect(data.legalName).toBeUndefined()
    expect(data).not.toHaveProperty('telephone')
  })
})
