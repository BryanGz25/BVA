import Field from '../ui/Field'
import { FIELD_INPUT_CLASS } from '../ui/formClasses'
import { useCustomerLookup } from '../../hooks/useCrmOptions'
import { crm } from '../../content/es'
import type { CrmValues } from '../../utils/crm'

type Props = { id: string; label: string; values: CrmValues; onChange: (name: string, value: string) => void }

const { customerField: text } = crm
const NEW_FIELDS = [
  { name: 'customer.fullName', label: text.name, type: 'text' },
  { name: 'customer.email', label: text.email, type: 'email' },
  { name: 'customer.phone', label: text.phone, type: 'tel' },
]

const read = (values: CrmValues, key: string) => (typeof values[key] === 'string' ? (values[key] as string) : '')

/** Elegir un cliente existente (con búsqueda) o escribir los datos de uno nuevo. */
export default function CrmCustomerField({ id, label, values, onChange }: Props) {
  const { search, setSearch, customers } = useCustomerLookup()
  const selected = read(values, 'customerId')
  return (
    <fieldset className="m-0 grid gap-3 border-0 p-0 sm:col-span-2 sm:grid-cols-2">
      <Field id={`${id}-search`} label={text.search}>
        <input id={`${id}-search`} type="search" value={search} onChange={(e) => setSearch(e.target.value)} className={FIELD_INPUT_CLASS} />
      </Field>
      <Field id={id} label={label}>
        <select id={id} value={selected} onChange={(e) => onChange('customerId', e.target.value)} className={FIELD_INPUT_CLASS}>
          <option value="">{crm.choose}</option>
          <option value="new">{text.new}</option>
          {customers.map((c) => (
            <option key={c.id} value={String(c.id)}>
              {String(c.fullName)}
              {c.email ? ` · ${String(c.email)}` : ''}
            </option>
          ))}
        </select>
      </Field>
      {selected === 'new' &&
        NEW_FIELDS.map((field) => (
          <Field key={field.name} id={`${id}-${field.name}`} label={field.label}>
            <input
              id={`${id}-${field.name}`}
              type={field.type}
              value={read(values, field.name)}
              onChange={(e) => onChange(field.name, e.target.value)}
              className={FIELD_INPUT_CLASS}
            />
          </Field>
        ))}
    </fieldset>
  )
}
