import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useIdleSession } from './useIdleSession'
import { HttpError } from '../services/httpClient'
import { ACTIVITY_KEY, reportUnauthorized, writeActivity } from '../utils/sessionStore'
import { flush, renderHook } from '../test/hook'

const MIN = 60_000

describe('sesión por inactividad', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal('BroadcastChannel', undefined)
    window.localStorage.clear()
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  const setup = async (ping: () => Promise<void> = vi.fn().mockResolvedValue(undefined)) => {
    const onExpire = vi.fn()
    const hook = renderHook(() => useIdleSession({ enabled: () => true, ping, onExpire }))
    await flush()
    return { ...hook, ping, onExpire }
  }
  const advance = async (ms: number) => {
    await vi.advanceTimersByTimeAsync(ms)
    await flush()
  }
  const activity = async () => {
    window.dispatchEvent(new Event('keydown'))
    await flush()
  }

  it('expira una sola vez aunque el reloj siga corriendo', async () => {
    const { onExpire } = await setup()
    await advance(7 * MIN)
    expect(onExpire).toHaveBeenCalledTimes(1)
  })

  it('un fallo de red al renovar no cierra la sesión', async () => {
    const ping = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))
    const { onExpire } = await setup(ping)
    await advance(2 * MIN)
    await activity()
    expect(ping).toHaveBeenCalled()
    expect(onExpire).not.toHaveBeenCalled()
  })

  it('un 401 al renovar o en cualquier petición cierra la sesión', async () => {
    const { onExpire } = await setup(vi.fn().mockRejectedValue(new HttpError('no', 401)))
    await advance(2 * MIN)
    await activity()
    expect(onExpire).toHaveBeenCalledTimes(1)
    reportUnauthorized(new HttpError('no', 401))
    expect(onExpire).toHaveBeenCalledTimes(1)
  })

  it('la actividad de otra pestaña mantiene la sesión', async () => {
    const { onExpire, phase } = await setup()
    await advance(4.5 * MIN)
    expect(phase().phase).toBe('warning')
    writeActivity(Date.now())
    window.dispatchEvent(new StorageEvent('storage', { key: ACTIVITY_KEY, newValue: String(Date.now()) }))
    await advance(1000)
    expect(phase().phase).toBe('active')
    await advance(2 * MIN)
    expect(onExpire).not.toHaveBeenCalled()
  })
})
