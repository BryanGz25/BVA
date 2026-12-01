import { useCallback, useEffect, useRef, useState } from 'react'

/** Lee una marca de localStorage sin romper si el almacenamiento no está disponible. */
export function readFlag(key: string): boolean {
  try {
    return window.localStorage.getItem(key) === '1'
  } catch {
    return false
  }
}

/**
 * Aviso que se muestra hasta que la persona lo cierra (y se recuerda en este navegador).
 * Sin almacenamiento disponible, se cierra solo durante la visita.
 */
export function useDismissible(key: string) {
  const [dismissed, setDismissed] = useState(() => readFlag(key))
  const dismiss = useCallback(() => {
    setDismissed(true)
    try {
      window.localStorage.setItem(key, '1')
    } catch {
      // Sin almacenamiento: queda cerrado solo en esta visita.
    }
  }, [key])
  return { visible: !dismissed, dismiss }
}

/** Acción que pide confirmación: el primer toque pregunta, el segundo ejecuta. */
export function useConfirm(action: () => void) {
  const [asking, setAsking] = useState(false)
  const ask = useCallback(() => setAsking(true), [])
  const cancel = useCallback(() => setAsking(false), [])
  const confirm = useCallback(() => {
    setAsking(false)
    action()
  }, [action])
  return { asking, ask, cancel, confirm }
}

/** Qué muestra la vista del plan modular: el panel de administración o la página pública. */
export type PlanView = 'panel' | 'pagina'
export function usePlanView() {
  const [view, setView] = useState<PlanView>('panel')
  return { view, setView }
}

/** Un solo elemento abierto a la vez (por ejemplo, el editor de una sección). */
export function useOpenOne<T extends string>() {
  const [open, setOpen] = useState<T | null>(null)
  const toggle = useCallback((id: T) => setOpen((current) => (current === id ? null : id)), [])
  const close = useCallback(() => setOpen(null), [])
  return { open, toggle, close }
}

/** Tamaño de la vista previa en celular: compacta deja más lugar al asistente; amplia, a la página. */
export function usePreviewSize() {
  const [large, setLarge] = useState(false)
  const toggle = useCallback(() => setLarge((v) => !v), [])
  return { large, toggle }
}

/**
 * Diferencia con el valor anterior (por ejemplo, la mensualidad al encender un módulo).
 * `id` cambia en cada diferencia nueva para reiniciar la animación del aviso.
 */
export function useValueDelta(value: number) {
  const previous = useRef(value)
  const [change, setChange] = useState({ delta: 0, id: 0 })
  useEffect(() => {
    const delta = value - previous.current
    previous.current = value
    if (delta !== 0) setChange((c) => ({ delta, id: c.id + 1 }))
  }, [value])
  return change
}
