import { memo, type CSSProperties } from 'react'
import { platform } from '../../../content/es'
import { DEMO_CARD, DEMO_CARD_LINE, DEMO_COLUMN_TITLE } from './demoStyles'

const { demo } = platform

// La tarjeta en vivo ocupa lo mismo que una columna. El desplazamiento depende de --col.
const LIVE_HIDDEN =
  '[transform:translateX(calc(var(--col)_*_(100%_+_1em)))_translateY(0.8em)_scale(0.92)] opacity-0'
const LIVE_VISIBLE = '[transform:translateX(calc(var(--col)_*_(100%_+_1em)))] opacity-100'
const LIVE_CARD =
  'absolute bottom-[1em] left-[1em] w-[calc((100%_-_4em)/3)] border-blue [box-shadow:0_0.8em_2em_-0.8em_rgba(47,91,255,0.8)] [transition:transform_900ms_var(--ease-brand),opacity_400ms_var(--ease-brand),border-color_400ms_var(--ease-brand)]'

type LiveCardProps = { column: number | null; done: boolean }

/** Tarjeta en vivo: entra en "Nuevos" y se desliza de columna en columna hasta cerrarse. */
function LiveCard({ column, done }: LiveCardProps) {
  const visible = column !== null
  const style = { '--col': visible ? column : 0 } as CSSProperties
  return (
    <span className={`${DEMO_CARD} ${LIVE_CARD} ${visible ? LIVE_VISIBLE : LIVE_HIDDEN}`} style={style}>
      <span className={`${DEMO_CARD_LINE} ${done ? 'w-full' : 'w-2/5'}`} />
      <strong>{demo.liveCard.name}</strong>
      <span className={done ? 'font-semibold text-blue-soft' : 'text-muted-on-dark'}>
        {done ? demo.liveCard.done : demo.liveCard.detail}
      </span>
    </span>
  )
}

/** Tablero de ventas tipo kanban. */
function DemoBoardBase({ column, done }: LiveCardProps) {
  return (
    <div className="relative grid grid-cols-3 gap-[1em] rounded-[0.8em] border border-line-dark bg-[rgba(24,24,27,0.6)] px-[1em] pt-[1em] pb-[5.6em]">
      {demo.columns.map((item) => (
        <div key={item.title} className="flex flex-col gap-[0.6em]">
          <span className={DEMO_COLUMN_TITLE}>{item.title}</span>
          {item.cards.map((card) => (
            <span key={card} className={DEMO_CARD}>
              <span className={`${DEMO_CARD_LINE} w-2/5`} />
              {card}
            </span>
          ))}
        </div>
      ))}
      <LiveCard column={column} done={done} />
    </div>
  )
}

const DemoBoard = memo(DemoBoardBase)
export default DemoBoard
