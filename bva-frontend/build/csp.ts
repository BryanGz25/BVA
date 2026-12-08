type Env = Readonly<Record<string, string | undefined>>

/** Origen (protocolo + dominio + puerto) de una URL absoluta; null si es relativa o inválida. */
export function originOf(url: string | undefined): string | null {
  if (!url || !/^https?:\/\//.test(url)) return null
  try {
    return new URL(url).origin
  } catch {
    return null
  }
}

/** Dominios extra que necesita la política de contenido según lo configurado en el .env. */
export function cspSources(env: Env): { connect: string[]; script: string[] } {
  const connect = [originOf(env.VITE_API_URL), originOf(env.VITE_TENANT_API_URL)].filter((o): o is string => !!o)
  const script: string[] = []
  const provider = (env.VITE_ANALYTICS_PROVIDER ?? '').toLowerCase()
  if (env.VITE_ANALYTICS_ID && provider === 'plausible') {
    script.push('https://plausible.io')
    connect.push('https://plausible.io')
  }
  if (env.VITE_ANALYTICS_ID && provider === 'ga4') {
    script.push('https://www.googletagmanager.com')
    connect.push('https://www.googletagmanager.com', 'https://*.google-analytics.com', 'https://*.analytics.google.com')
  }
  return { connect: [...new Set(connect)], script: [...new Set(script)] }
}

/** Agrega fuentes a una directiva de la CSP (p. ej. connect-src) sin repetir las que ya están. */
const extendDirective = (csp: string, directive: string, sources: readonly string[]) =>
  csp.replace(new RegExp(`(${directive}\\s+)([^;\\n]*)`), (_m, head: string, current: string) => {
    const present = current.split(/\s+/).filter(Boolean)
    const extra = sources.filter((s) => !present.includes(s))
    return `${head}${[...present, ...extra].join(' ')}`
  })

/** Devuelve el archivo _headers con la CSP ampliada con los dominios configurados. */
export function withCspSources(headers: string, sources: { connect: readonly string[]; script: readonly string[] }): string {
  return headers
    .split('\n')
    .map((line) => {
      if (!/^\s*Content-Security-Policy:/.test(line)) return line
      return extendDirective(extendDirective(line, 'connect-src', sources.connect), 'script-src', sources.script)
    })
    .join('\n')
}

/** Scripts en línea ejecutables de un HTML (los JSON de datos no cuentan para la CSP). */
export function inlineScripts(html: string): string[] {
  const found: string[] = []
  for (const match of html.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g)) {
    const attrs = match[1] ?? ''
    if (/\ssrc=/.test(attrs)) continue
    const type = /\stype="([^"]*)"/.exec(attrs)?.[1]
    if (type && !/^(text|application)\/javascript$|^module$/.test(type)) continue
    found.push(match[2] ?? '')
  }
  return found
}

/**
 * La hidratación de Angular pone un par de scripts en línea (el registro de eventos que se repiten al
 * hidratar). En vez de abrir la CSP con 'unsafe-inline', se permite solo ese código por su hash.
 */
export function withScriptHashes(headers: string, hashes: readonly string[]): string {
  return withCspSources(headers, { connect: [], script: hashes.map((h) => `'sha256-${h}'`) })
}
