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
