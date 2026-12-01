import { useSyncExternalStore } from 'react'
import { onPanelChange, readPanel } from '../services/sessionHint'

/** Panel con sesión abierta en esta pestaña ("admin", "client" o null); se actualiza solo. */
export function useSessionPanel() {
  return useSyncExternalStore(onPanelChange, readPanel, () => null)
}
