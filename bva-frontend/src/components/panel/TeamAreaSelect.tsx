import SelectInput from '../ui/SelectInput'
import { account } from '../../content/es'
import { USER_AREAS, type UserArea } from '../../services/tenantPanelService'

const { team: text } = account
const OPTIONS: { value: UserArea | ''; label: string }[] = [
  { value: '', label: text.noArea },
  ...USER_AREAS.map((value) => ({ value, label: text.areas[value] })),
]

/** Área del colaborador, con la explicación de para qué sirve. */
export default function TeamAreaSelect({ id, value, onChange }: { id: string; value: UserArea | ''; onChange: (area: UserArea | '') => void }) {
  return (
    <div className="flex flex-col gap-2">
      <SelectInput id={id} label={text.area} value={value} options={OPTIONS} onChange={onChange} />
      <p className="text-[0.85rem] text-muted">{text.areaHelp}</p>
    </div>
  )
}
