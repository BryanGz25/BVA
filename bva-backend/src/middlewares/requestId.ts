import { randomUUID } from 'node:crypto'
import type { RequestHandler } from 'express'
import { logger, requestContext } from '../utils/logger.js'

/** Un id que llega de un proxy de confianza se reutiliza solo si es corto y sin caracteres raros. */
const VALID_ID = /^[A-Za-z0-9_-]{8,64}$/

/**
 * Asigna un id a cada petición (o reutiliza el `X-Request-Id` que trae, si es válido), lo devuelve
 * en la respuesta y lo deja en el contexto del logger: todo lo que se registre durante la
 * petición lleva ese id. Al terminar escribe una línea de acceso (sin la query, que puede traer datos).
 */
export const requestId: RequestHandler = (req, res, next) => {
  const incoming = req.get('x-request-id')
  const id = incoming && VALID_ID.test(incoming) ? incoming : randomUUID()
  req.requestId = id
  res.set('X-Request-Id', id)
  const startedAt = process.hrtime.bigint()
  res.on('finish', () => {
    requestContext.run({ requestId: id }, () => {
      logger.info('petición', {
        method: req.method,
        path: req.originalUrl.split('?')[0],
        status: res.statusCode,
        ms: Number((process.hrtime.bigint() - startedAt) / 1_000_000n),
      })
    })
  })
  requestContext.run({ requestId: id }, () => next())
}
