import { useCallback, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PATHS } from '../routing/paths'
import { MODULE_PRICES, MONTHLY_CAP, MODULAR_BASE_PRICE } from '../config/pricing'
import { pricing } from '../content/es'
import {
  applyBilling,
  benefitsFor,
  blankQuote,
  formatColones,
  type Billing,
} from '../utils/pricing'

/**
 * Tabla de planes de /servicios: forma de pago elegida, precio de cada plan con esa forma de pago
 * y enlace a la vista previa con el plan ya seleccionado.
 */
export function usePricingTable() {
  const [billing, setBilling] = useState<Billing>('anual')
  const navigate = useNavigate()

  const blankPlans = useMemo(
    () => pricing.blankPlans.map((plan) => ({ ...plan, quote: blankQuote(plan.id, billing) })),
    [billing],
  )

  const modular = useMemo(() => {
    const base = applyBilling(MODULAR_BASE_PRICE, billing)
    const minModule = Math.min(...Object.values(MODULE_PRICES))
    return {
      quote: { ...base, yearlySavings: MODULAR_BASE_PRICE * 12 - base.perYear },
      features: pricing.section.modularFeatures(
        formatColones(minModule),
        formatColones(MONTHLY_CAP),
      ),
      cap: formatColones(MONTHLY_CAP),
    }
  }, [billing])

  const tryPlan = useCallback(
    (plan: string) => navigate(PATHS.blankPreview, { state: { plan } }),
    [navigate],
  )

  return {
    billing,
    setBilling,
    blankPlans,
    modular,
    benefits: benefitsFor('blanca', billing),
    tryPlan,
  }
}
