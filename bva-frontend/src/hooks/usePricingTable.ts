import { computed, signal } from '@angular/core'
import { PATHS } from '../routing/paths'
import { MODULE_PRICES, MONTHLY_CAP, MODULAR_BASE_PRICE } from '../config/pricing'
import { pricing } from '../content/es'
import { applyBilling, benefitsFor, blankQuote, formatColones, type Billing } from '../utils/pricing'
import { useNavigate } from './useRouter'

/**
 * Tabla de planes de /servicios: forma de pago elegida, precio de cada plan con esa forma de pago
 * y enlace a la vista previa con el plan ya seleccionado.
 */
export function usePricingTable() {
  const billing = signal<Billing>('anual')
  const navigate = useNavigate()

  const blankPlans = computed(() =>
    pricing.blankPlans.map((plan) => ({ ...plan, quote: blankQuote(plan.id, billing()) })),
  )

  const modular = computed(() => {
    const base = applyBilling(MODULAR_BASE_PRICE, billing())
    const minModule = Math.min(...Object.values(MODULE_PRICES))
    return {
      quote: { ...base, yearlySavings: MODULAR_BASE_PRICE * 12 - base.perYear },
      features: pricing.section.modularFeatures(formatColones(minModule), formatColones(MONTHLY_CAP)),
      cap: formatColones(MONTHLY_CAP),
    }
  })

  const tryPlan = (plan: string) => navigate(PATHS.blankPreview, { state: { plan } })

  return {
    billing: billing.asReadonly(),
    setBilling: (value: Billing) => billing.set(value),
    blankPlans,
    modular,
    benefits: computed(() => benefitsFor('blanca', billing())),
    tryPlan,
  }
}
