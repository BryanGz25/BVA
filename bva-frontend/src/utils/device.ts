/** Datos del navegador sobre el equipo y la conexión (no todos los navegadores los dan). */
export type DeviceHints = {
  connection?: { saveData?: boolean }
  /** Memoria aproximada en GB. */
  deviceMemory?: number
}

/** Memoria a partir de la cual no vale la pena descargar y dibujar escenas 3D decorativas. */
export const LOW_MEMORY_GB = 2

/** La persona pidió ahorrar datos o el equipo tiene poca memoria: se omite lo decorativo. */
export function shouldSaveResources(hints: DeviceHints = navigator as DeviceHints): boolean {
  if (hints.connection?.saveData) return true
  return typeof hints.deviceMemory === 'number' && hints.deviceMemory <= LOW_MEMORY_GB
}
