import qrcode from 'qrcode-generator'

/** Agrupa una clave base32 de a 4 caracteres para leerla y copiarla sin errores: ABCD EFGH IJKL… */
export const groupKey = (secret: string): string => (secret.match(/.{1,4}/g) ?? []).join(' ')

/** Deja solo lo que cabe en un código de 6 dígitos (la persona puede pegarlo con espacios o guiones). */
export const digitsOnly = (value: string): string => value.replace(/\D/g, '').slice(0, 6)

/** Un código de recuperación se escribe en mayúsculas y con guion: abcd2345 → ABCD-2345. */
export function tidyRecovery(value: string): string {
  const raw = value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)
  return raw.length > 4 ? `${raw.slice(0, 4)}-${raw.slice(4)}` : raw
}

/** Texto del archivo de códigos de recuperación (uno por línea). */
export const recoveryFile = (codes: readonly string[]): string => `${codes.join('\n')}\n`

/**
 * Código QR de la dirección `otpauth://` como un solo trazo SVG (un cuadro por módulo oscuro). Se dibuja
 * en el navegador: la clave nunca sale hacia un servicio externo de QR. `size` incluye el margen blanco.
 */
export function qrPath(text: string, margin = 4): { size: number; path: string } {
  if (!text) return { size: 0, path: '' }
  const qr = qrcode(0, 'M')
  qr.addData(text)
  qr.make()
  const count = qr.getModuleCount()
  let path = ''
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (qr.isDark(row, col)) path += `M${col + margin} ${row + margin}h1v1h-1z`
    }
  }
  return { size: count + margin * 2, path }
}
