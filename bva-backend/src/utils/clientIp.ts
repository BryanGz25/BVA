import type { Request } from 'express'

/** IP del cliente (con `trust proxy` bien configurado ya es la real, no la del proxy). */
export function clientIp(req: Request): string {
  const raw = req.ip ?? req.socket.remoteAddress ?? 'desconocida'
  return raw.replace(/^::ffff:/, '').slice(0, 45)
}
