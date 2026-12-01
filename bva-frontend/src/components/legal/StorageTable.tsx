import { STORAGE_ITEMS } from '../../config/legal'
import { legal } from '../../content/es'

const { table } = legal.cookies
const CELL = 'border-b border-line px-3 py-3 align-top'

/**
 * Tabla de lo que el sitio guarda en el navegador. En celular cada fila se apila como tarjeta
 * para no obligar a desplazarse de lado.
 */
export default function StorageTable() {
  return (
    <div className="overflow-hidden rounded-lg border border-line">
      <table className="w-full border-collapse text-left text-[0.875rem] leading-snug max-[720px]:block">
        <caption className="bg-mist px-3 py-3 text-left font-semibold max-[720px]:block">
          {table.caption}
        </caption>
        <thead className="max-[720px]:sr-only">
          <tr>
            {[table.name, table.kind, table.purpose, table.duration, table.owner].map((label) => (
              <th key={label} scope="col" className={`${CELL} font-semibold text-muted`}>
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="max-[720px]:block">
          {STORAGE_ITEMS.map((item) => (
            <tr key={item.name} className="max-[720px]:block max-[720px]:border-b max-[720px]:border-line max-[720px]:py-2">
              <th scope="row" className={`${CELL} font-mono text-[0.8rem] font-semibold break-all max-[720px]:block max-[720px]:border-0 max-[720px]:py-1`}>
                {item.name}
              </th>
              <td className={`${CELL} max-[720px]:block max-[720px]:border-0 max-[720px]:py-1`}>
                <span className="hidden font-semibold max-[720px]:inline">{table.kind}: </span>
                {item.kind}
              </td>
              <td className={`${CELL} max-[720px]:block max-[720px]:border-0 max-[720px]:py-1`}>{item.purpose}</td>
              <td className={`${CELL} max-[720px]:block max-[720px]:border-0 max-[720px]:py-1`}>
                <span className="hidden font-semibold max-[720px]:inline">{table.duration}: </span>
                {item.duration}
              </td>
              <td className={`${CELL} max-[720px]:block max-[720px]:border-0 max-[720px]:py-1`}>
                <span className="hidden font-semibold max-[720px]:inline">{table.owner}: </span>
                {item.owner}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
