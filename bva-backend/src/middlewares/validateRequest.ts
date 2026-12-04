/**
 * Validación de la entrada antes del controlador (estructura MVC: los controladores no validan).
 *
 * - `validateBody(schema)`: el cuerpo. El controlador lee `validated(res)`.
 * - `validateQuery(schema)`: la query (?q=&page=…). El controlador lee `validatedQuery(res)`.
 * - `validateIds(router)`: todo `:id`, `:stopId`… de la URL debe ser un número de base de datos.
 * - `validateParams(schema)`: otros parámetros de la URL. El controlador lee `validatedParams(res)`.
 *
 * Solo los campos declarados llegan al controlador: lo demás que mande el cliente (tenantId, id,
 * role…) se descarta, así no hay asignación masiva. Los esquemas viven en `src/validators/`.
 */
import type { RequestHandler, Response, Router } from 'express'
import { HttpError } from '../utils/httpError.js'
import { bodyOf, type Body } from '../utils/validate.js'

/** Revisa un campo y devuelve su valor limpio, o lanza HttpError con el mensaje para la persona. */
export type FieldRule<T = unknown> = (value: unknown, body: Body) => T
export type Schema = Record<string, FieldRule>
export type Validated<S extends Schema> = { [K in keyof S]: ReturnType<S[K]> }

type Options<S extends Schema> = {
  /** Reglas que miran varios campos a la vez; corren después de las de cada campo. */
  check?: (values: Validated<S>) => void
  /** Deja pasar sin validar (por ejemplo, el campo trampa de un bot). */
  skip?: (body: Body) => boolean
  /** Rechaza con este mensaje un cuerpo que traiga campos fuera del esquema (en vez de ignorarlos). */
  strict?: string
}

function run<S extends Schema>(schema: S, source: Body, check?: (values: Validated<S>) => void): Validated<S> {
  const values = {} as Record<string, unknown>
  for (const [key, rule] of Object.entries(schema)) values[key] = rule(source[key], source)
  check?.(values as Validated<S>)
  return values as Validated<S>
}

/**
 * Valida el cuerpo antes del controlador. Las reglas corren en el orden en que se escriben (así el
 * primer error es siempre el mismo) y solo los campos declarados llegan a `validated(res)`.
 */
export const validateBody =
  <S extends Schema>(schema: S, { check, skip, strict }: Options<S> = {}): RequestHandler =>
  (req, res, next) => {
    const body = bodyOf(req)
    if (skip?.(body)) {
      res.locals.skipped = true
      return next()
    }
    if (strict && Object.keys(body).some((key) => !(key in schema))) throw new HttpError(400, strict)
    res.locals.body = run(schema, body, check)
    return next()
  }

/** ¿`validateBody` dejó pasar el cuerpo sin validar por su opción `skip` (por ejemplo, un bot)? */
export const skippedBody = (res: Response) => res.locals.skipped === true

/** Lo que dejó `validateBody` con ese mismo esquema. */
export const validated = <S extends Schema>(res: Response) => res.locals.body as Validated<S>

/** Valida la query (?q=&page=…). Un valor repetido (?a=1&a=2) llega como lista y las reglas lo rechazan o ignoran. */
export const validateQuery =
  <S extends Schema>(schema: S, { check }: Pick<Options<S>, 'check'> = {}): RequestHandler =>
  (req, res, next) => {
    const query = req.query && typeof req.query === 'object' ? (req.query as Body) : {}
    res.locals.query = run(schema, query, check)
    return next()
  }

/** Lo que dejó `validateQuery` con ese mismo esquema. */
export const validatedQuery = <S extends Schema>(res: Response) => res.locals.query as Validated<S>

/** Valida parámetros de la URL que no son ids (por ejemplo `:documento`). El controlador lee `validatedParams(res)`. */
export const validateParams =
  <S extends Schema>(schema: S): RequestHandler =>
  (req, res, next) => {
    res.locals.params = run(schema, req.params as Body)
    return next()
  }

/** Lo que dejó `validateParams` con ese mismo esquema. */
export const validatedParams = <S extends Schema>(res: Response) => res.locals.params as Validated<S>

/** Regla para un campo opcional: si no vino, queda undefined. */
export const optional =
  <T>(rule: FieldRule<T>): FieldRule<T | undefined> =>
  (value, body) =>
    value === undefined ? undefined : rule(value, body)

/** Esquema de un cambio parcial (PATCH): cada campo es opcional; el que no vino queda undefined. */
export const partial = <S extends Schema>(schema: S) =>
  Object.fromEntries(Object.entries(schema).map(([key, rule]) => [key, optional(rule)])) as {
    [K in keyof S]: FieldRule<ReturnType<S[K]> | undefined>
  }

/** Quita los campos que no vinieron: lo que queda es exactamente lo que se cambia. */
type Defined<T> = { [K in keyof T as undefined extends T[K] ? never : K]: T[K] } & {
  [K in keyof T as undefined extends T[K] ? K : never]?: Exclude<T[K], undefined>
}
export const defined = <T extends Record<string, unknown>>(values: T) =>
  Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined)) as Defined<T>

const ID = /^[1-9]\d{0,17}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
/** Parámetros de la URL y la forma que deben tener: ids numéricos de la base de datos o UUID (sesiones). */
const PARAMS: [string, RegExp][] = [
  ...['id', 'stopId', 'tenantId', 'userId', 'orderId', 'subscriptionId', 'ruleId', 'noteId', 'fileId', 'paymentId'].map((name): [string, RegExp] => [name, ID]),
  ['sessionId', UUID],
]

/**
 * Exige que todo id de la URL sea un número de base de datos (nada de texto que llegue a la
 * consulta). Se aplica una vez por router, antes de las rutas.
 */
export function validateIds(router: Router): Router {
  for (const [name, shape] of PARAMS) {
    router.param(name, (_req, _res, next, value) => {
      if (typeof value !== 'string' || !shape.test(value)) return next(new HttpError(400, 'Identificador no válido'))
      return next()
    })
  }
  return router
}
