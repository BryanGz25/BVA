import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useIdleSession } from './useIdleSession'
import { HttpError } from '../services/httpClient'
import { ACTIVITY_KEY, reportUnauthorized, writeActivity } from '../utils/sessionStore'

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

  const setup = (ping = vi.fn().mockResolvedValue(undefined)) => {
    const onExpire = vi.fn()
    const hook = renderHook(() => useIdleSession({ enabled: true, ping, onExpire }))
    return { ...hook, ping, onExpire }
  }
  const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))
  const activity = () => act(async () => void window.dispatchEvent(new Event('keydown')))

  it('expira una sola vez aunque el reloj siga corriendo', async () => {
    const { onExpire } = setup()
    await advance(7 * MIN)
    expect(onExpire).toHaveBeenCalledTimes(1)
  })

  it('un fallo de red al renovar no cierra la sesión', async () => {
    const { onExpire, ping } = setup(vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await advance(2 * MIN)
    await activity()
    expect(ping).toHaveBeenCalled()
    expect(onExpire).not.toHaveBeenCalled()
  })

  it('un 401 al renovar o en cualquier petición cierra la sesión', async () => {
    const { onExpire } = setup(vi.fn().mockRejectedValue(new HttpError('no', 401)))
    await advance(2 * MIN)
    await activity()
    expect(onExpire).toHaveBeenCalledTimes(1)
    act(() => void reportUnauthorized(new HttpError('no', 401)))
    expect(onExpire).toHaveBeenCalledTimes(1)
  })

  it('la actividad de otra pestaña mantiene la sesión', async () => {
    const { onExpire, result } = setup()
    await advance(4.5 * MIN)
    expect(result.current.phase.phase).toBe('warning')
    act(() => {
      writeActivity(Date.now())
      window.dispatchEvent(new StorageEvent('storage', { key: ACTIVITY_KEY, newValue: String(Date.now()) }))
    })
    expect(result.current.phase.phase).toBe('active')
    await advance(2 * MIN)
    expect(onExpire).not.toHaveBeenCalled()
  })
})
