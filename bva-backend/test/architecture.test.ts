/**
 * Estructura MVC: los controladores no validan. Cuerpo, filtros (query) e ids de la URL se revisan
 * en middlewares (`validateBody`, `validateQuery`, `router.param`) con los esquemas de `validators/`;
 * el controlador solo lee lo ya validado. Las reglas de negocio (404, 403, 409…) sí se quedan.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const CONTROLLERS = join(import.meta.dirname, '..', 'src', 'controllers')

/** Lo que delata una validación de entrada dentro de un controlador. */
const FORBIDDEN: [RegExp, string][] = [
  [/HttpError\(400\b/, 'lanza 400 (validación de entrada)'],
  [/\bbodyOf\(|\breq\.body\b/, 'lee el cuerpo sin validar'],
  [/\breq\.query\b/, 'lee la query sin validar'],
  [/from '\.\.\/utils\/validate\.js'/, 'importa reglas de validación'],
  [/\b(listParams|refId|optionalRefId|moneyValue|dayValue|phoneValue|optionalEmail|pageParams|queryText|idParam)\(/, 'usa una regla de validación'],
]

test('los controladores no validan la entrada: eso va en middlewares y validators/', () => {
  const problems: string[] = []
  for (const file of readdirSync(CONTROLLERS).filter((f) => f.endsWith('.ts'))) {
    const source = readFileSync(join(CONTROLLERS, file), 'utf8')
    for (const [pattern, reason] of FORBIDDEN) {
      source.split('\n').forEach((line, i) => {
        if (pattern.test(line)) problems.push(`${file}:${i + 1} ${reason}`)
      })
    }
  }
  assert.deepEqual(problems, [], `\n${problems.join('\n')}`)
})
