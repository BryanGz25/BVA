import { afterEach, expect, it, vi } from 'vitest'
import { getJson, HttpError } from './httpClient'
import { httpErrors } from '../content/es'

afterEach(() => vi.unstubAllGlobals())
it.each(['Too many requests', JSON.stringify({ error: 'Rate limit' })])('explica el límite 429 aunque la respuesta sea %s', async (body) => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body, { status: 429 })))
  await expect(getJson('/api/test')).rejects.toMatchObject({ status: 429, detail: httpErrors.tooMany })
})
it('conserva el detalle de otros errores', () => {
  expect(new HttpError('Error', 400, 'Revise los datos').detail).toBe('Revise los datos')
})

it('avisa al panel solamente ante 402 subscription_inactive', async () => {
  const { SUBSCRIPTION_INACTIVE_EVENT } = await import('./httpClient')
  const listener = vi.fn()
  window.addEventListener(SUBSCRIPTION_INACTIVE_EVENT, listener)
  try {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ code: 'subscription_inactive' }), { status: 402 })))
    await expect(getJson('/api/test')).rejects.toMatchObject({ status: 402, code: 'subscription_inactive' })
    expect(listener).toHaveBeenCalledTimes(1)
    new HttpError('Otro cobro', 402, null, 'agent_quota_exceeded')
    expect(listener).toHaveBeenCalledTimes(1)
  } finally {
    window.removeEventListener(SUBSCRIPTION_INACTIVE_EVENT, listener)
  }
})
