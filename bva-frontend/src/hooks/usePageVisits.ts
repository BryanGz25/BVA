import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { isPrivatePath } from '../routing/paths'
import { recordVisit } from '../services/visitService'

/** Cuenta cada página pública que se abre (las zonas con sesión no). En pruebas no hace nada. */
export function usePageVisits() {
  const { pathname } = useLocation()
  useEffect(() => {
    if (import.meta.env.MODE === 'test' || isPrivatePath(pathname)) return
    void recordVisit(pathname)
  }, [pathname])
}
