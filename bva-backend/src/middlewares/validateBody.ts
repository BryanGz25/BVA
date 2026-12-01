import type { RequestHandler, Response } from 'express'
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
}

/**
 * Valida el cuerpo antes del controlador. Las reglas corren en el orden en que se escriben (así el
 * primer error es siempre el mismo) y solo los campos declarados llegan a `validated(res)`.
 */
export const validateBody =
  <S extends Schema>(schema: S, { check, skip }: Options<S> = {}): RequestHandler =>
  (req, res, next) => {
    const body = bodyOf(req)
    if (skip?.(body)) return next()
    const values = {} as Record<string, unknown>
    for (const [key, rule] of Object.entries(schema)) values[key] = rule(body[key], body)
    check?.(values as Validated<S>)
    res.locals.body = values
    return next()
  }

/** Lo que dejó `validateBody` con ese mismo esquema. */
export const validated = <S extends Schema>(res: Response) => res.locals.body as Validated<S>

/** Regla para un campo opcional: si no vino, queda undefined. */
export const optional =
  <T>(rule: FieldRule<T>): FieldRule<T | undefined> =>
  (value, body) =>
    value === undefined ? undefined : rule(value, body)
