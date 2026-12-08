import { effect, signal, untracked } from '@angular/core'
import { readStorage, writeStorage } from '../utils/storage'

/** Lee una marca de localStorage («1» = sí) sin romper si el almacenamiento no está disponible. */
export const readFlag = (key: string): boolean => readStorage(key) === '1'

/**
 * Aviso que se muestra hasta que la persona lo cierra (y se recuerda en este navegador).
 * Sin almacenamiento disponible, se cierra solo durante la visita.
 */
export function useDismissible(key: string) {
  const dismissed = signal(readFlag(key))
  const dismiss = () => {
    dismissed.set(true)
    writeStorage(key, '1') // sin almacenamiento, queda cerrado solo en esta visita
  }
  return { visible: () => !dismissed(), dismiss }
}

/** Acción que pide confirmación: el primer toque pregunta, el segundo ejecuta. */
export function useConfirm(action: () => void) {
  const asking = signal(false)
  const ask = () => asking.set(true)
  const cancel = () => asking.set(false)
  const confirm = () => {
    asking.set(false)
    action()
  }
  return { asking: asking.asReadonly(), ask, cancel, confirm }
}

/** Qué muestra la vista del plan modular: el panel de administración o la página pública. */
export type PlanView = 'panel' | 'pagina'
export function usePlanView() {
  const view = signal<PlanView>('panel')
  return { view, setView: (next: PlanView) => view.set(next) }
}

/** Un solo elemento abierto a la vez (por ejemplo, el editor de una sección). */
export function useOpenOne<T extends string>() {
  const open = signal<T | null>(null)
  const toggle = (id: T) => open.update((current) => (current === id ? null : id))
  const close = () => open.set(null)
  return { open: open.asReadonly(), toggle, close }
}

/** Tamaño de la vista previa en celular: compacta deja más lugar al asistente; amplia, a la página. */
export function usePreviewSize() {
  const large = signal(false)
  const toggle = () => large.update((v) => !v)
  return { large: large.asReadonly(), toggle }
}

/**
 * Diferencia con el valor anterior (por ejemplo, la mensualidad al encender un módulo).
 * `id` cambia en cada diferencia nueva para reiniciar la animación del aviso.
 */
export function useValueDelta(value: () => number) {
  // El primer valor solo se toma como referencia: las entradas aún no existen al crearse el componente.
  let previous: number | null = null
  const change = signal({ delta: 0, id: 0 })
  effect(() => {
    const current = value()
    const delta = previous === null ? 0 : current - previous
    previous = current
    if (delta !== 0) untracked(() => change.update((c) => ({ delta, id: c.id + 1 })))
  })
  return change.asReadonly()
}
