import { signal } from '@angular/core'
import { runPlatformClients, type ClientRun } from '../services/platformClientsService'
import { HttpError } from '../services/httpClient'
import { adminLive } from '../content/es'

export function usePlatformClients() {
  let lock = false
  const busy = signal(false)
  const run = signal<ClientRun | null>(null)
  const error = signal('')
  const days = signal('30')
  const execute = async () => {
    if (lock) return
    lock = true
    busy.set(true)
    error.set('')
    run.set(null)
    try {
      run.set(await runPlatformClients(Number(days())))
    } catch (reason) {
      error.set(
        reason instanceof HttpError && reason.status === 503
          ? adminLive.clients.unconfigured
          : (reason instanceof HttpError && reason.detail) || adminLive.clients.failed,
      )
    } finally {
      lock = false
      busy.set(false)
    }
  }
  return { busy, run, error, days, setDays: (v: string) => days.set(v), execute }
}
