import { useCallback, useState } from 'react'
import { crm } from '../content/es'
import { crmSend } from '../services/crmService'
import { HttpError } from '../services/httpClient'
import { initialValues, missingField, toPayload, type CrmField, type CrmLine, type CrmRow } from '../utils/crm'

type Options = {
  method: 'POST' | 'PATCH'
  path: string
  fields: CrmField[]
  /** Registro que se edita: se precargan sus valores y solo viaja lo que cambie. */
  row?: CrmRow
  extra?: Record<string, unknown>
  onDone: () => void
}

/** Valores, validación y envío de un formulario del panel. */
export function useCrmForm({ method, path, fields, row, extra, onDone }: Options) {
  const [initial] = useState(() => initialValues(fields, row))
  const [values, setValues] = useState(initial)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  const change = useCallback((name: string, value: string | CrmLine[]) => setValues((v) => ({ ...v, [name]: value })), [])

  const submit = useCallback(async () => {
    const missing = missingField(fields, values)
    if (missing) {
      setError(crm.required(missing))
      return
    }
    setSending(true)
    setError('')
    try {
      await crmSend(method, path, { ...toPayload(fields, values, row ? initial : undefined), ...extra })
      onDone()
    } catch (failure) {
      setError((failure instanceof HttpError && failure.detail) || crm.failed)
      setSending(false)
    }
  }, [extra, fields, initial, method, onDone, path, row, values])

  return { values, change, submit, sending, error }
}
