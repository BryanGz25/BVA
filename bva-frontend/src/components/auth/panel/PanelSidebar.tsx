import PanelSegment from './PanelSegment'
import { passInitials, type PassView } from '../../../utils/authPass'
import { login } from '../../../content/es'

const { pass: text } = login

/** Barra lateral del panel en miniatura: marca del negocio (iniciales y color) y el menú. */
export default function PanelSidebar({ view, on }: { view: PassView; on: boolean }) {
  const initials = passInitials(view.title === text.placeholderName ? '' : view.title) || '··'
  return (
    <PanelSegment on={on} className="flex w-38 shrink-0 flex-col gap-4 rounded-md bg-black/30 p-3 max-[560px]:hidden">
      <div className="flex items-center gap-2">
        <span className="grid size-8 shrink-0 place-items-center rounded-sm bg-(--pass) font-display text-[0.75rem] font-bold text-white shadow-[0_0_18px_-2px_var(--pass)]">
          {initials}
        </span>
        <span key={view.title} className="truncate font-display text-[0.8rem] font-bold animate-[fade-in_240ms_ease-out_both]">
          {view.title}
        </span>
      </div>
      <ul className="m-0 flex list-none flex-col gap-1 p-0 text-[0.72rem]">
        {text.panel.nav.map((item, i) => (
          <li
            key={item}
            className={`flex items-center gap-2 rounded-sm px-2 py-1.5 ${i === 0 ? 'bg-(--pass)/20 text-white' : 'text-muted-on-dark'}`}
          >
            <span className={`size-1.5 rounded-full ${i === 0 ? 'bg-(--pass)' : 'bg-white/25'}`} />
            {item}
          </li>
        ))}
      </ul>
    </PanelSegment>
  )
}
