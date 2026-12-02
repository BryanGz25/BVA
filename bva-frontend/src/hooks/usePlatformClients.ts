import { useRef, useState } from 'react'
import { runPlatformClients, type ClientRun } from '../services/platformClientsService'
import { HttpError } from '../services/httpClient'
import { adminLive } from '../content/es'
export function usePlatformClients() {
  const lock = useRef(false)
  const [busy, setBusy] = useState(false)
  const [run, setRun] = useState<ClientRun | null>(null)
  const [error, setError] = useState('')
  const [days, setDays] = useState('30')
  const execute = async () => {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    setError('')
    setRun(null)
    try {
      setRun(await runPlatformClients(Number(days)))
    } catch (reason) {
      setError(
        reason instanceof HttpError && reason.status === 503
          ? adminLive.clients.unconfigured
          : (reason instanceof HttpError && reason.detail) || adminLive.clients.failed,
      )
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  return { busy, run, error, days, setDays, execute }
}
