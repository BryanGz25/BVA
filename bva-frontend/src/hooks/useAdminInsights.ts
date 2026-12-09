import { useResource } from './useResource'
import { fetchMetrics } from '../services/adminInsightsService'

/** Métricas del negocio para el inicio del panel de BVA. */
export const useAdminMetrics = () => useResource(fetchMetrics)
