import { useCallback, useMemo, useState, type FormEvent } from 'react'
import type { DemoTenant, ModuleKey } from '../config/adminDemo'
import { suggestedFor } from '../utils/modularPlan'
import {
  tenantQuote,
  validateNewCompany,
  type NewCompanyErrors,
  type NewCompanyInput,
} from '../utils/adminBilling'

const EMPTY: NewCompanyInput = {
  name: '',
  email: '',
  business: 'restaurante',
  kind: 'blanca',
  plan: 'negocio',
  modules: [],
  billing: 'anual',
}

/**
 * Formulario "Agregar empresa": valores, errores y precio estimado al instante. Al cambiar el
 * rubro, en modular se proponen sus módulos sugeridos.
 */
export function useNewCompanyForm(
  existing: readonly DemoTenant[],
  onCreate: (input: NewCompanyInput) => void,
) {
  const [values, setValues] = useState<NewCompanyInput>(EMPTY)
  const [errors, setErrors] = useState<NewCompanyErrors>({})

  const set = useCallback(<K extends keyof NewCompanyInput>(key: K, value: NewCompanyInput[K]) => {
    setValues((v) => {
      const next = { ...v, [key]: value }
      if (
        (key === 'business' || key === 'kind') &&
        next.kind === 'modular' &&
        (key === 'business' || v.modules.length === 0)
      ) {
        next.modules = [...suggestedFor(next.business)] as ModuleKey[]
      }
      return next
    })
    setErrors((e) => ({ ...e, [key]: undefined }))
  }, [])

  const toggleModule = useCallback((key: ModuleKey) => {
    setValues((v) => ({
      ...v,
      modules: v.modules.includes(key) ? v.modules.filter((m) => m !== key) : [...v.modules, key],
    }))
    setErrors((e) => ({ ...e, modules: undefined }))
  }, [])

  const quote = useMemo(() => tenantQuote(values), [values])

  const submit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      const found = validateNewCompany(values, existing)
      setErrors(found)
      if (Object.keys(found).length > 0) return
      onCreate(values)
      setValues(EMPTY)
    },
    [values, existing, onCreate],
  )

  return { values, errors, set, toggleModule, quote, submit }
}
