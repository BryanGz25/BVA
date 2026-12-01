import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { SESSION_CHANGE_EVENT, readSession, type SessionKind } from '../utils/sessionStore'

/** Si parece haber una sesión abierta en este navegador (para mostrar «Ir al panel»). */
export function useSessionHint(): SessionKind | null {
  const { pathname } = useLocation()
  const [kind, setKind] = useState(() => readSession())

  useEffect(() => {
    const refresh = () => setKind(readSession())
    refresh()
    window.addEventListener(SESSION_CHANGE_EVENT, refresh)
    window.addEventListener('storage', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      window.removeEventListener(SESSION_CHANGE_EVENT, refresh)
      window.removeEventListener('storage', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [pathname])

  return kind
}
