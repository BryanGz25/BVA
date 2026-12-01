import { memo } from 'react'
import { layout } from '../../content/es'

type MenuToggleProps = { open: boolean; onToggle: () => void }

// Tres trazos: el central y dos pseudo-elementos que se giran para formar la X al abrir.
const BAR =
  'relative block h-0.5 w-[18px] rounded-[2px] bg-current transition-[translate,rotate,background-color] duration-[160ms] ease-brand before:absolute before:-top-1.5 before:block before:h-0.5 before:w-[18px] before:rounded-[2px] before:bg-current before:content-[""] before:transition-[translate,rotate] before:duration-[160ms] before:ease-brand after:absolute after:top-1.5 after:block after:h-0.5 after:w-[18px] after:rounded-[2px] after:bg-current after:content-[""] after:transition-[translate,rotate] after:duration-[160ms] after:ease-brand'
const BAR_OPEN =
  'bg-transparent before:translate-y-1.5 before:rotate-45 after:-translate-y-1.5 after:-rotate-45'

/** Botón hamburguesa (solo visible en pantallas angostas). */
function MenuToggleBase({ open, onToggle }: MenuToggleProps) {
  return (
    <button
      type="button"
      className="hidden size-11 cursor-pointer items-center justify-center rounded-md border border-line-dark bg-transparent text-white max-[860px]:inline-flex"
      aria-expanded={open}
      aria-controls="menu-principal"
      onClick={onToggle}
    >
      <span className={`${BAR} ${open ? BAR_OPEN : ''}`} aria-hidden="true" />
      <span className="sr-only">{open ? layout.closeMenu : layout.openMenu}</span>
    </button>
  )
}

const MenuToggle = memo(MenuToggleBase)
export default MenuToggle
