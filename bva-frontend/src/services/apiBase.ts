import { ENV } from '../config/env'
/** Base de la API de BVA. En desarrollo apunta al backend local; en producción, al mismo dominio. */
export const API_URL = (
  ENV.vars['VITE_API_URL'] ||
  (ENV.dev ? 'http://localhost:4000/api' : '/api')
).replace(/\/+$/, '')
