import type { ErrorRequestHandler, RequestHandler } from 'express'
import { HttpError } from '../utils/httpError.js'
import { logger } from '../utils/logger.js'
import { ValidationError } from '../utils/validationError.js'

/** 404 para rutas que no existen. */
export const notFound: RequestHandler = (_req, _res, next) => next(new HttpError(404, 'Recurso no encontrado'))

/**
 * Último middleware: responde JSON y nunca filtra detalles internos (SQL, rutas, stack).
 * Los errores inesperados se registran en el servidor y el cliente solo ve un mensaje genérico.
 * Express reconoce un manejador de errores porque recibe 4 argumentos.
 */
export const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
  if (error instanceof HttpError) {
    if (error.headers) res.set(error.headers)
    res.status(error.status).json({ error: error.message, ...(error.code ? { code: error.code } : {}) })
    return
  }
  // Reglas del modelo (política de contraseña, rol…): el mensaje ya está escrito para la persona.
  if (error instanceof ValidationError) {
    res.status(400).json({ error: error.message })
    return
  }
  // Un dato que el modelo rechazó y nadie tradujo: 400 genérico, sin el texto crudo de Sequelize.
  if ((error as { name?: string } | null)?.name === 'SequelizeValidationError') {
    res.status(400).json({ error: 'Revise los datos del formulario' })
    return
  }
  const type = (error as { type?: string } | null)?.type
  if (type === 'entity.parse.failed') {
    res.status(400).json({ error: 'El cuerpo de la petición no es JSON válido' })
    return
  }
  if (type === 'entity.too.large') {
    res.status(413).json({ error: 'La petición es demasiado grande' })
    return
  }
  // Errores inesperados: se registran en el servidor (sin datos del cliente) y se responde algo genérico.
  logger.error('error inesperado', { error: error instanceof Error ? error : String(error) })
  res.status(500).json({ error: 'Error interno del servidor' })
}
