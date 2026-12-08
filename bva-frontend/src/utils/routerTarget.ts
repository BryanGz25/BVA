/** Una ruta interna como la usa el enrutador: ruta, parámetros de consulta y ancla por separado. */
export type RouterTarget = { path: string; query: Record<string, string> | undefined; fragment: string | undefined }

/** Separa '/ruta?a=1#ancla' en sus partes (Angular las recibe por separado, no en un solo texto). */
export function splitTo(to: string): RouterTarget {
  const [beforeHash = '', fragment] = to.split('#')
  const [path = '', search] = beforeHash.split('?')
  const query = search ? Object.fromEntries(new URLSearchParams(search)) : undefined
  return { path: path || '/', query, fragment: fragment ? decodeURIComponent(fragment) : undefined }
}
