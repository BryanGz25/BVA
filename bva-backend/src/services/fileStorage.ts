import { randomUUID } from 'node:crypto'
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { config } from '../config/env.js'
import type { Id } from '../models/shared.js'
import { HttpError } from '../utils/httpError.js'

/** Tamaño máximo de un archivo y cupo total por empresa. */
export const FILE_MAX_BYTES = 2 * 1024 * 1024
export const TENANT_MAX_FILES = 500
export const TENANT_MAX_BYTES = 100 * 1024 * 1024

export type FileKind = { mime: string; extensions: readonly string[] }

const startsWith = (data: Buffer, bytes: number[]) => bytes.every((byte, i) => data[i] === byte)

function isXml(data: Buffer): boolean {
  if (data.includes(0)) return false
  return data.subarray(0, 200).toString('utf8').replace(/^\uFEFF/, '').trimStart().startsWith('<?xml')
}

/** El tipo sale del contenido, nunca de lo que diga el navegador. */
export function detectKind(data: Buffer): FileKind {
  if (data.subarray(0, 5).toString('latin1') === '%PDF-') return { mime: 'application/pdf', extensions: ['pdf'] }
  if (startsWith(data, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { mime: 'image/png', extensions: ['png'] }
  if (startsWith(data, [0xff, 0xd8, 0xff])) return { mime: 'image/jpeg', extensions: ['jpg', 'jpeg'] }
  if (isXml(data)) return { mime: 'application/xml', extensions: ['xml'] }
  throw new HttpError(415, 'Tipo de archivo no permitido: use PDF, PNG, JPG o XML')
}

export function decodeContent(value: unknown): Buffer {
  if (typeof value !== 'string' || !value) throw new HttpError(400, 'Archivo: es obligatorio')
  if (value.length > Math.ceil(FILE_MAX_BYTES / 3) * 4) throw new HttpError(413, 'El archivo pasa de 2 MB')
  if (value.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(value)) throw new HttpError(400, 'Archivo: contenido no válido')
  const data = Buffer.from(value, 'base64')
  if (data.length > FILE_MAX_BYTES) throw new HttpError(413, 'El archivo pasa de 2 MB')
  return data
}

/** Nombre para mostrar y descargar: sin rutas ni caracteres de control, con la extensión real. */
export function safeName(name: string, kind: FileKind): string {
  const clean = name.replace(/[\\/:*?"<>|\u0000-\u001f\u007f\u202a-\u202e]/g, '_').replace(/^\.+/, '').trim() || 'archivo'
  const extension = clean.split('.').pop()?.toLowerCase() ?? ''
  if (clean.includes('.') && kind.extensions.includes(extension)) return clean
  const suffix = `.${kind.extensions[0]}`
  return `${clean.slice(0, 150 - suffix.length)}${suffix}`
}

export const newStoredName = (kind: FileKind) => `${randomUUID()}.${kind.extensions[0]}`

const folderOf = (tenantId: Id) => join(config.files.dir, String(Number(tenantId)))
const pathOf = (tenantId: Id, storedName: string) => {
  if (!/^[0-9a-f-]{36}\.[a-z]{3,4}$/.test(storedName)) throw new HttpError(404, 'Archivo no encontrado')
  return join(folderOf(tenantId), storedName)
}

export async function saveContent(tenantId: Id, storedName: string, data: Buffer): Promise<void> {
  await mkdir(folderOf(tenantId), { recursive: true })
  await writeFile(pathOf(tenantId, storedName), data, { flag: 'wx', mode: 0o600 })
}

export async function readContent(tenantId: Id, storedName: string): Promise<Buffer> {
  try {
    return await readFile(pathOf(tenantId, storedName))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') throw new HttpError(404, 'Archivo no encontrado')
    throw error
  }
}

export async function removeContent(tenantId: Id, storedName: string): Promise<void> {
  try {
    await unlink(pathOf(tenantId, storedName))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
  }
}
