import { deleteJson, getBlob, getJson, postJson } from './httpClient'
import { API_URL } from './apiBase'

/** Archivo guardado por la empresa (PDF, PNG, JPG o XML de hasta 2 MB). */
export type TenantFile = {
  id: string
  name: string
  mimeType: string
  sizeBytes: number
  uploadedBy: string | null
  createdAt: string
}

const options = { credentials: 'include' as const }
const base = `${API_URL}/files`
const one = (id: string) => `${base}/${encodeURIComponent(id)}`

export const fetchFiles = (page: number, signal: AbortSignal) =>
  getJson<{ items: TenantFile[]; pages: number }>(`${base}?page=${page}&limit=20`, { ...options, signal })

/** El contenido viaja en base64 dentro de JSON (la API reconoce el tipo por el contenido). */
export const uploadFile = (name: string, contentBase64: string) =>
  postJson(base, { name, contentBase64 }, { ...options, timeoutMs: 60000 })

export const downloadFile = (id: string) => getBlob(`${one(id)}/download`, options)

export const deleteFile = (id: string) => deleteJson(one(id), options)
