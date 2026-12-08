import { signal } from '@angular/core'
import { failureMessage } from '../utils/account'

export type SubmitStatus = 'idle' | 'sending' | 'ok' | 'error'
export type SubmitState = { status: SubmitStatus; message: string }

/** Estado de un envío: validar, enviar y mostrar el resultado. Se usa en los formularios de cuenta. */
export function useSubmit() {
  const state = signal<SubmitState>({ status: 'idle', message: '' })

  const fail = (message: string) => state.set({ status: 'error', message })
  const clear = () => state.set({ status: 'idle', message: '' })
  /** Ejecuta la acción; devuelve true si salió bien. */
  const run = async (action: () => Promise<unknown>, okMessage = ''): Promise<boolean> => {
    state.set({ status: 'sending', message: '' })
    try {
      await action()
      state.set({ status: 'ok', message: okMessage })
      return true
    } catch (error) {
      state.set({ status: 'error', message: failureMessage(error) })
      return false
    }
  }

  return { state: state.asReadonly(), run, fail, clear }
}
