/** Error con código HTTP. El mensaje se muestra al cliente, así que no debe tener detalles internos. */
export class HttpError extends Error {
  readonly status: number
  readonly headers?: Record<string, string>

  constructor(status: number, message: string, { headers }: { headers?: Record<string, string> } = {}) {
    super(message)
    this.name = 'HttpError'
    this.status = status
    this.headers = headers
  }
}
