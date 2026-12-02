import { getJson } from './httpClient'
import { API_URL } from './apiBase'
export const fetchConsentSummary = (signal: AbortSignal) =>
  getJson<{
    items: { document: string; accepted: boolean; total: number }[]
  }>(`${API_URL}/admin/consents/summary`, { credentials: 'include', signal })
