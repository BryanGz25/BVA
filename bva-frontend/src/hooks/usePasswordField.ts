import { signal } from '@angular/core'

/** Mostrar u ocultar la contraseña y avisar si las mayúsculas están activadas. */
export function usePasswordField() {
  const visible = signal(false)
  const capsLock = signal(false)

  const toggle = () => visible.update((v) => !v)
  const onKey = (event: KeyboardEvent) => capsLock.set(event.getModifierState?.('CapsLock') ?? false)
  const onBlur = () => capsLock.set(false)

  return { visible: visible.asReadonly(), capsLock: capsLock.asReadonly(), toggle, onKey, onBlur }
}
