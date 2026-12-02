import { useCallback, useState } from 'react'
import { failureMessage } from '../utils/account'

export type SubmitStatus = 'idle' | 'sending' | 'ok' | 'error'
export type SubmitState = { status: SubmitStatus; message: string }

/** Estado de un envío: validar, enviar y mostrar el resultado. Se usa en los formularios de cuenta. */
export function useSubmit() {
  const [state, setState] = useState<SubmitState>({ status: 'idle', message: '' })

  const fail = useCallback((message: string) => setState({ status: 'error', message }), [])
  const clear = useCallback(() => setState({ status: 'idle', message: '' }), [])
  /** Ejecuta la acción; devuelve true si salió bien. */
  const run = useCallback(async (action: () => Promise<unknown>, okMessage = ''): Promise<boolean> => {
    setState({ status: 'sending', message: '' })
    try {
      await action()
      setState({ status: 'ok', message: okMessage })
      return true
    } catch (error) {
      setState({ status: 'error', message: failureMessage(error) })
      return false
    }
  }, [])

  return { state, run, fail, clear }
}
