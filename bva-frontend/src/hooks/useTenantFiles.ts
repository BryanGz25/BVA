import { computed, signal } from '@angular/core'
import { useAction, useResource } from './useResource'
import { deleteFile, downloadFile, fetchFiles, uploadFile, type TenantFile } from '../services/filesService'
import { fileProblem, fileRights } from '../utils/tenantFiles'
import type { TenantRole } from '../services/tenantPanelService'
import { panel } from '../content/es'

const text = panel.files

/** Contenido del archivo en base64 (sin el prefijo «data:…;base64,»). */
function readBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).replace(/^data:[^,]*,/, ''))
    reader.onerror = () => reject(reader.error ?? new Error('lectura'))
    reader.readAsDataURL(file)
  })
}

/** Guarda un Blob en la computadora con su nombre. */
function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  // Revocar al instante puede cancelar la descarga en algunos navegadores.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Archivos de la empresa: lista, subida, descarga y borrado (con confirmación). */
export function useTenantFiles(role: () => TenantRole) {
  const rights = computed(() => fileRights(role()))
  const page = signal(1)
  const asking = signal<TenantFile | null>(null)
  const downloading = signal<string | null>(null)
  const resource = useResource((signal) => fetchFiles(page(), signal))
  const action = useAction(text.failed)

  const upload = async (file: File | undefined) => {
    if (!file || action.busy() || !rights().upload) return
    const problem = fileProblem(file.name, file.size)
    if (problem) return action.fail(text.problems[problem])
    const ok = await action.run(async () => uploadFile(file.name, await readBase64(file)), text.uploaded(file.name))
    if (ok) {
      page.set(1)
      resource.reload()
    }
  }

  const download = async (file: TenantFile) => {
    if (!rights().download || downloading()) return
    downloading.set(file.id)
    const ok = await action.run(async () => save(await downloadFile(file.id), file.name))
    if (!ok) action.fail(text.downloadFailed)
    downloading.set(null)
  }

  const confirmRemove = async () => {
    const target = asking()
    if (!target || action.busy()) return
    const ok = await action.run(() => deleteFile(target.id), text.removed(target.name))
    asking.set(null)
    if (ok) resource.reload()
  }

  return {
    ...resource,
    items: computed(() => resource.data()?.items ?? []),
    pages: computed(() => resource.data()?.pages ?? 1),
    rights,
    action,
    page: page.asReadonly(),
    setPage: (n: number) => page.set(n),
    asking: asking.asReadonly(),
    ask: (file: TenantFile) => asking.set(file),
    cancel: () => asking.set(null),
    confirmRemove,
    upload,
    download,
    downloading: downloading.asReadonly(),
  }
}
