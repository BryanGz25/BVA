import { postJson } from './httpClient'
import { API_URL } from './apiBase'

/**
 * Cuenta una visita a una página pública. No manda cookies ni datos de la persona: solo la ruta.
 * Si falla no pasa nada: una visita sin contar no debe molestar a quien navega.
 */
export async function recordVisit(path: string): Promise<void> {
  try {
    await postJson(`${API_URL}/visits`, { path }, { timeoutMs: 4000 })
  } catch {
    // Sin conexión o servidor caído: se ignora.
  }
}
