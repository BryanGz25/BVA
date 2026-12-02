import { auditActions } from '../content/es'

export const auditActionLabel = (code: string): string =>
  Object.hasOwn(auditActions, code) ? auditActions[code] : code
