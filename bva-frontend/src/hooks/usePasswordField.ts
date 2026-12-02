import { useCallback, useState, type KeyboardEvent } from 'react'

/** Mostrar u ocultar la contraseña y avisar si las mayúsculas están activadas. */
export function usePasswordField() {
  const [visible, setVisible] = useState(false)
  const [capsLock, setCapsLock] = useState(false)

  const toggle = useCallback(() => setVisible((v) => !v), [])
  const onKey = useCallback((event: KeyboardEvent<HTMLInputElement>) => {
    setCapsLock(event.getModifierState?.('CapsLock') ?? false)
  }, [])
  const onBlur = useCallback(() => setCapsLock(false), [])

  return { visible, capsLock, toggle, onKey, onBlur }
}
