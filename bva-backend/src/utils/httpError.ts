/** Error con código HTTP. El mensaje se muestra al cliente, así que no debe tener detalles internos. */
export class HttpError extends Error {
  readonly status: number
  readonly headers?: Record<string, string>
  /** Código estable para que la web reaccione (p. ej. ofrecer ejecuciones extra). */
  readonly code?: string

  constructor(status: number, message: string, { headers, code }: { headers?: Record<string, string>; code?: string } = {}) {
    super(message)
    this.name = 'HttpError'
    this.status = status
    this.headers = headers
    this.code = code
  }
}
