import { computed, signal } from '@angular/core'
import type { DemoTenant, ModuleKey } from '../config/adminDemo'
import { suggestedFor } from '../utils/modularPlan'
import { tenantQuote, validateNewCompany, type NewCompanyErrors, type NewCompanyInput } from '../utils/adminBilling'

const EMPTY: NewCompanyInput = { name: '', email: '', business: 'restaurante', kind: 'blanca', plan: 'negocio', modules: [], billing: 'anual' }

/**
 * Formulario "Agregar empresa": valores, errores y precio estimado al instante. Al cambiar el
 * rubro, en modular se proponen sus módulos sugeridos.
 */
export function useNewCompanyForm(existing: () => readonly DemoTenant[], onCreate: (input: NewCompanyInput) => void) {
  const values = signal<NewCompanyInput>(EMPTY)
  const errors = signal<NewCompanyErrors>({})

  const set = <K extends keyof NewCompanyInput>(key: K, value: NewCompanyInput[K]) => {
    values.update((v) => {
      const next = { ...v, [key]: value }
      if ((key === 'business' || key === 'kind') && next.kind === 'modular' && (key === 'business' || v.modules.length === 0)) {
        next.modules = [...suggestedFor(next.business)] as ModuleKey[]
      }
      return next
    })
    errors.update((e) => ({ ...e, [key]: undefined }))
  }

  const toggleModule = (key: ModuleKey) => {
    values.update((v) => ({ ...v, modules: v.modules.includes(key) ? v.modules.filter((m) => m !== key) : [...v.modules, key] }))
    errors.update((e) => ({ ...e, modules: undefined }))
  }

  const quote = computed(() => tenantQuote(values()))

  const submit = (event?: Event) => {
    event?.preventDefault()
    const found = validateNewCompany(values(), existing())
    errors.set(found)
    if (Object.keys(found).length > 0) return
    onCreate(values())
    values.set(EMPTY)
  }

  return { values, errors, set, toggleModule, quote, submit }
}
