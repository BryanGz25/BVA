import { planCompare as text } from '../../content/es'

const KINDS = ['blanca', 'modular', 'medida'] as const
const CELL = 'border-t border-line p-4 align-top'

/** Tabla comparativa; en pantallas angostas se desplaza dentro de su propio recuadro. */
export default function PlanCompareTable() {
  return (
    <div className="overflow-x-auto rounded-lg border border-line" role="region" aria-label={text.tableCaption} tabIndex={0}>
      <table className="w-full min-w-[640px] border-collapse text-left text-[0.9rem]">
        <caption className="sr-only">{text.tableCaption}</caption>
        <thead className="bg-mist">
          <tr>
            <th scope="col" className="p-4 font-semibold">{text.feature}</th>
            {KINDS.map((kind) => (
              <th key={kind} scope="col" className="p-4 font-semibold">{text.columns[kind]}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {text.rows.map((row) => (
            <tr key={row.label}>
              <th scope="row" className={`${CELL} font-semibold`}>{row.label}</th>
              {KINDS.map((kind) => (
                <td key={kind} className={`${CELL} text-muted`}>{row[kind]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
