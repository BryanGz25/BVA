// Genera src/config/env.generated.ts con las variables públicas VITE_* (las mismas que usaba Vite).
// Orden de prioridad: variables del proceso > .env.local > .env.<modo> > .env. Son públicas: nunca secretos.
//   node build/genEnv.ts dev|prod
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const mode = process.argv[2] === 'prod' ? 'prod' : 'dev'

/** Lee un archivo .env sencillo: CLAVE=valor, comillas opcionales, # para comentarios. */
const parseEnvFile = (file: string): Record<string, string> => {
  if (!existsSync(file)) return {}
  const out: Record<string, string> = {}
  for (const raw of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = raw.trim()
    if (!line || line.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq < 1) continue
    const key = line.slice(0, eq).trim()
    let value = line.slice(eq + 1).trim()
    if (/^(['"]).*\1$/.test(value)) value = value.slice(1, -1)
    else value = value.replace(/\s+#.*$/, '')
    out[key] = value
  }
  return out
}

const fromFiles = {
  ...parseEnvFile(path.join(root, '.env')),
  ...parseEnvFile(path.join(root, mode === 'prod' ? '.env.production' : '.env.development')),
  ...parseEnvFile(path.join(root, '.env.local')),
}
const vars: Record<string, string> = {}
for (const [key, value] of Object.entries({ ...fromFiles, ...process.env })) {
  if (key.startsWith('VITE_') && typeof value === 'string') vars[key] = value
}

const body = `// Archivo generado por build/genEnv.ts: no se edita ni se sube a Git.
export const GENERATED_ENV: { readonly dev: boolean; readonly vars: Readonly<Record<string, string>> } = ${JSON.stringify(
  { dev: mode === 'dev', vars },
  null,
  2,
)}
`
writeFileSync(path.join(root, 'src/config/env.generated.ts'), body)
