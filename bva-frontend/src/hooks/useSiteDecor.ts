import { useEffect, useState } from 'react'
import { cachedSiteDecor, fetchSiteDecor, rememberSiteDecor } from '../services/decorService'
import { resolveDecor, type Season } from '../utils/seasons'

/**
 * La festividad que se dibuja en la web de BVA: la que eligió el equipo en el panel (o la del
 * calendario). Usa al instante la última conocida y luego confirma con la API; si falla, se queda.
 */
export function useSiteDecor(): Season | null {
  const [mode, setMode] = useState(cachedSiteDecor)
  useEffect(() => {
    const controller = new AbortController()
    fetchSiteDecor(controller.signal)
      .then((fresh) => {
        setMode(fresh)
        rememberSiteDecor(fresh)
      })
      .catch(() => undefined)
    return () => controller.abort()
  }, [])
  return resolveDecor(mode)
}
