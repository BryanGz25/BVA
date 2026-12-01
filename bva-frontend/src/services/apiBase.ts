/** Base de la API de BVA. En desarrollo apunta al backend local; en producción, al mismo dominio. */
export const API_URL = (
  (import.meta.env.VITE_API_URL as string | undefined) ||
  (import.meta.env.DEV ? 'http://localhost:4000/api' : '/api')
).replace(/\/+$/, '')
