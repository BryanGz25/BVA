import { expect, it } from 'vitest'
import { useResource } from './useResource'
import { HttpError } from '../services/httpClient'
import { httpErrors } from '../content/es'
import { renderHook, waitFor } from '../test/hook'

it('conserva el mensaje del límite de peticiones al cargar un recurso', async () => {
  const fetcher = async () => {
    throw new HttpError('HTTP 429', 429)
  }
  const result = renderHook(() => useResource(fetcher))
  await waitFor(() => expect(result.loading()).toBe(false))
  expect(result.error()).toBe(httpErrors.tooMany)
})
