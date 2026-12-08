// Después de `ng build`: quita todos los console.* y ofusca el código de la app en dist/.
// Three.js (su propio chunk, ya minificado y público) no se toca: ofuscarlo solo lo haría más lento.
// Ojo: ofuscar dificulta leer el código, no lo protege. Lo sensible vive solo en el backend.
//   node build/obfuscate.ts
import { readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { minify } from 'terser'
import JavaScriptObfuscator from 'javascript-obfuscator'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outDir = path.join(root, 'dist')
const CONSOLE = ['log', 'info', 'debug', 'warn', 'error', 'trace', 'table', 'dir', 'group', 'groupCollapsed', 'groupEnd', 'time', 'timeEnd', 'assert'].map((name) => `console.${name}`)
const isThree = (code: string) => code.includes('WebGLRenderer')

const OBFUSCATION = {
  target: 'browser',
  compact: true,
  identifierNamesGenerator: 'mangled-shuffled',
  renameGlobals: false,
  // Las cadenas van a un arreglo en base64. Las rutas («/…», «?…», «http…») siempre: ninguna ruta de
  // la API queda legible ni se encuentra buscando "/api/" en el código del navegador. Del resto (clases
  // de Tailwind, sobre todo) solo una parte, para no inflar la descarga inicial.
  stringArray: true,
  stringArrayThreshold: 0.2,
  forceTransformStrings: ['^/', '^[?]', '^https?:', '^wss?:'],
  stringArrayEncoding: ['base64'],
  stringArrayIndexShift: true,
  stringArrayWrappersCount: 1,
  stringArrayWrappersType: 'variable',
  stringArrayRotate: true,
  stringArrayShuffle: true,
  splitStrings: false,
  // Sin aplanar el flujo ni código muerto: el sitio debe seguir rápido en celulares.
  controlFlowFlattening: false,
  deadCodeInjection: false,
  selfDefending: false,
  debugProtection: false,
  sourceMap: false,
  transformObjectKeys: false,
  unicodeEscapeSequence: false,
} as const

const PREPARE = {
  target: 'browser',
  compact: true,
  renameGlobals: false,
  stringArray: false,
  splitStrings: false,
  controlFlowFlattening: false,
  deadCodeInjection: false,
  selfDefending: false,
  sourceMap: false,
} as const

let done = 0
let before = 0
let after = 0
for (const file of (await readdir(outDir)).filter((f) => f.endsWith('.js'))) {
  const target = path.join(outDir, file)
  const source = await readFile(target, 'utf8')
  if (isThree(source)) continue
  const cleaned = await minify(source, {
    module: true,
    // En producción la consola queda en silencio: ni mensajes de depuración ni errores con detalles.
    compress: { pure_funcs: CONSOLE, drop_debugger: true, passes: 1 },
    mangle: true,
    format: { comments: false },
  })
  // Primera pasada: convierte las plantillas `${API_URL}/ruta` en concatenaciones de cadenas sueltas;
  // así la segunda pasada también esconde esas rutas.
  const flat = JavaScriptObfuscator.obfuscate(cleaned.code ?? source, PREPARE).getObfuscatedCode()
  const result = JavaScriptObfuscator.obfuscate(flat, OBFUSCATION).getObfuscatedCode()
  await writeFile(target, result, 'utf8')
  before += source.length
  after += result.length
  done += 1
}
console.log(`[bva] ${done} archivos ofuscados (${Math.round(before / 1024)} kB → ${Math.round(after / 1024)} kB).`)
