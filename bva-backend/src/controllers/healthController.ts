import type { Request, Response } from 'express'
import { AuditLog } from '../models/security.js'
import { logger } from '../utils/logger.js'

const TIMEOUT_MS = 3000

/** Comprueba la base con un tiempo límite: una conexión colgada también cuenta como caída. */
async function databaseResponds(): Promise<void> {
  const sequelize = AuditLog.sequelize
  if (!sequelize) throw new Error('La base de datos no está inicializada')
  let timer: NodeJS.Timeout | undefined
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error('La base de datos no respondió a tiempo')), TIMEOUT_MS)
  })
  try {
    await Promise.race([sequelize.authenticate(), timeout])
  } finally {
    clearTimeout(timer)
  }
}

/**
 * GET /api/health/ready — ¿puede atender peticiones? 200 si la base responde, 503 si no.
 * (`/health` solo dice que el proceso está vivo.) No revela detalles del error al cliente.
 */
export async function ready(_req: Request, res: Response): Promise<void> {
  try {
    await databaseResponds()
    res.json({ status: 'ok', database: 'ok' })
  } catch (error) {
    logger.error('la base de datos no está disponible', { error })
    res.status(503).json({ status: 'unavailable', database: 'error' })
  }
}
