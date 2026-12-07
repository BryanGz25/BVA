import { afterEach, describe, expect, it, vi } from 'vitest'
import { LEGAL } from '../config/legal'
import { legalParagraphs } from '../utils/legalText'

/** Cada prueba carga el servicio de cero: guarda las versiones en memoria durante la visita. */
async function load(published: Record<string, { version: string } | undefined>) {
  vi.resetModules()
  const fetchMock = vi.fn((url: string) => {
    const key = String(url).split('/public/legal/')[1]
    const doc = published[key]
    return Promise.resolve(
      doc
        ? new Response(JSON.stringify({ document: key, title: 'Texto', body: 'Uno', publishedAt: '2026-12-15T12:00:00Z', ...doc }), { status: 200 })
        : new Response(JSON.stringify({ error: 'Documento no publicado' }), { status: 404 }),
    )
  })
  vi.stubGlobal('fetch', fetchMock)
  // HttpError del mismo módulo recargado que usa el servicio (instanceof).
  return { service: await import('./legalService'), fetchMock, HttpError: (await import('./httpClient')).HttpError }
}

afterEach(() => vi.unstubAllGlobals())

describe('versiones legales vigentes', () => {
  it('sin nada publicado rige el texto fijo del sitio', async () => {
    const { service } = await load({})
    expect(await service.currentLegalVersions()).toEqual({ termsVersion: LEGAL.termsVersion, privacyVersion: LEGAL.privacyVersion })
  })

  it('con versiones publicadas, rigen esas, y se consulta una sola vez por visita', async () => {
    const { service, fetchMock } = await load({ terminos: { version: '2026-12-15' }, privacidad: { version: '2026-12-16' } })
    expect(await service.currentLegalVersions()).toEqual({ termsVersion: '2026-12-15', privacyVersion: '2026-12-16' })
    await service.currentLegalVersions()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('si la API avisa que cambiaron, la próxima vez vuelve a preguntar', async () => {
    const { service, fetchMock, HttpError } = await load({})
    await service.currentLegalVersions()
    service.forgetLegalVersions(new HttpError('x', 409, 'cambiaron', 'legal_outdated'))
    await service.currentLegalVersions()
    expect(fetchMock).toHaveBeenCalledTimes(4)
    // Otro error no borra lo guardado.
    service.forgetLegalVersions(new HttpError('x', 500))
    await service.currentLegalVersions()
    expect(fetchMock).toHaveBeenCalledTimes(4)
  })

  it('sin API (sitio estático) también rige el texto fijo', async () => {
    vi.resetModules()
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('sin red')))
    const service = await import('./legalService')
    expect(await service.fetchPublishedLegal('terminos')).toBeNull()
    expect((await service.currentLegalVersions()).termsVersion).toBe(LEGAL.termsVersion)
  })

  it('el texto publicado se divide en párrafos por línea en blanco', () => {
    expect(legalParagraphs('Uno\r\n\r\nDos\nsigue\n\n\n  Tres  ')).toEqual(['Uno', 'Dos\nsigue', 'Tres'])
    expect(legalParagraphs('')).toEqual([])
  })
})
