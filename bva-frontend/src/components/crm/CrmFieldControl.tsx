import Field from '../ui/Field'
import { FIELD_INPUT_CLASS } from '../ui/formClasses'
import { useCrmOptions } from '../../hooks/useCrmOptions'
import { crm } from '../../content/es'
import type { CrmField, CrmLine, CrmValues } from '../../utils/crm'
import CrmCustomerField from './CrmCustomerField'
import CrmLinesField from './CrmLinesField'

type Props = { id: string; field: CrmField; values: CrmValues; onChange: (name: string, value: string | CrmLine[]) => void }

const INPUT_TYPE: Partial<Record<CrmField['type'], string>> = {
  email: 'email', tel: 'tel', int: 'number', money: 'number', date: 'date', datetime: 'datetime-local',
}

/** Un campo de formulario según su tipo. */
export default function CrmFieldControl({ id, field, values, onChange }: Props) {
  const options = useCrmOptions(field)
  if (field.type === 'customer') return <CrmCustomerField id={id} label={field.label} values={values} onChange={onChange} />
  if (field.type === 'lines') {
    return <CrmLinesField id={id} label={field.label} lines={(values[field.name] as CrmLine[]) ?? []} onChange={(lines) => onChange(field.name, lines)} />
  }
  const raw = values[field.name]
  const value = typeof raw === 'string' ? raw : ''
  const common = { id, name: field.name, value, required: field.required, className: FIELD_INPUT_CLASS }
  const choices = field.type === 'boolean' ? [{ value: 'true', label: crm.yes }, { value: 'false', label: crm.no }] : options
  return (
    <Field id={id} label={field.label}>
      {field.type === 'select' || field.type === 'boolean' ? (
        <select {...common} onChange={(e) => onChange(field.name, e.target.value)}>
          <option value="">{field.required ? crm.choose : crm.none}</option>
          {choices.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      ) : field.type === 'textarea' ? (
        <textarea {...common} rows={3} onChange={(e) => onChange(field.name, e.target.value)} />
      ) : (
        <input
          {...common}
          type={INPUT_TYPE[field.type] ?? 'text'}
          step={field.type === 'money' ? '0.01' : field.type === 'int' ? '1' : undefined}
          onChange={(e) => onChange(field.name, e.target.value)}
        />
      )}
    </Field>
  )
}
