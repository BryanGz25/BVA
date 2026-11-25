import type { Request, Response } from 'express'
import { config } from '../config/env.js'
import { Session, type SubjectKind } from '../models/security.js'
import type { Id } from '../models/shared.js'
import { setSessionCookie } from './cookies.js'
import { signSessionToken } from './jwt.js'
import { clientIp } from './clientIp.js'

type Subject = { kind: SubjectKind; id: Id; tenantId: Id | null; role: string }

/**
 * Emite o renueva la cookie. El vencimiento es "ahora + inactividad permitida", sin pasar de la
 * vida máxima de la sesión: token, cookie y sesión caducan en el mismo instante.
 */
export function issueCookie(res: Response, session: Session, subject: Subject): void {
  const expiresAt = new Date(Math.min(Date.now() + config.session.idleMs, session.expiresAt.getTime()))
  const token = signSessionToken(
    { subjectId: subject.id, sessionId: session.id, kind: subject.kind, tenantId: subject.tenantId, role: subject.role },
    expiresAt,
    config.jwt,
  )
  setSessionCookie(res, token, expiresAt)
}

/** Crea la sesión en el servidor y entrega su cookie. */
export async function startSession(req: Request, res: Response, subject: Subject): Promise<Session> {
  const session = await Session.start({
    kind: subject.kind,
    subjectId: subject.id,
    tenantId: subject.tenantId,
    ip: clientIp(req),
    userAgent: req.get('user-agent') ?? null,
  })
  issueCookie(res, session, subject)
  return session
}
