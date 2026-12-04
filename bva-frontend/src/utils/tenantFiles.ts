/** Reglas de los archivos de la empresa: las mismas que aplica la API antes de guardar. */
export const FILE_MAX_BYTES = 2 * 1024 * 1024
export const FILE_EXTENSIONS = ['pdf', 'png', 'jpg', 'jpeg', 'xml'] as const
/** Para el selector de archivos del navegador. */
export const FILE_ACCEPT = '.pdf,.png,.jpg,.jpeg,.xml,application/pdf,image/png,image/jpeg,application/xml,text/xml'

export type FileProblem = 'empty' | 'tooBig' | 'type' | null

/** Revisión rápida antes de subir (la API vuelve a revisar el contenido real). */
export function fileProblem(name: string, size: number): FileProblem {
  if (size === 0) return 'empty'
  if (size > FILE_MAX_BYTES) return 'tooBig'
  const extension = name.toLowerCase().split('.').pop() ?? ''
  if (!name.includes('.') || !(FILE_EXTENSIONS as readonly string[]).includes(extension)) return 'type'
  return null
}

/** Tamaño legible: «850 KB», «1,5 MB». */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024).toLocaleString('es-CR')} KB`
  return `${(bytes / (1024 * 1024)).toLocaleString('es-CR', { maximumFractionDigits: 1 })} MB`
}

/** Tipo legible según el MIME que guardó la API. */
export function fileKind(mimeType: string): string {
  if (mimeType === 'application/pdf') return 'PDF'
  if (mimeType === 'image/png') return 'PNG'
  if (mimeType === 'image/jpeg') return 'JPG'
  if (mimeType.includes('xml')) return 'XML'
  return mimeType
}

/** Qué puede hacer cada rol con los archivos (el servidor aplica los mismos permisos). */
export const fileRights = (role: string) => ({
  upload: role !== 'viewer',
  download: role !== 'viewer',
  remove: role === 'owner' || role === 'admin',
})
