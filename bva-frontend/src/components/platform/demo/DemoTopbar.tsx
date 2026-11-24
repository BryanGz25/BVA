import { memo } from 'react'
import Logo from '../../brand/Logo'
import { platform } from '../../../content/es'

const { demo } = platform

/** Barra superior: marca, buscador y botón "Nuevo" (se hunde cuando el cursor lo pulsa). */
function DemoTopbarBase({ pressed }: { pressed: boolean }) {
  return (
    <div className="flex items-center gap-[0.8em] border-b border-line-dark px-[1.4em] py-[0.9em]">
      <Logo size={18} tone="light" />
      <span className="font-display font-bold">{demo.product}</span>
      <span className="ml-[2em] flex-[0_1_26em] rounded-[0.6em] bg-ink-soft px-[1em] py-[0.45em] text-muted-on-dark max-[760px]:hidden">
        {demo.search}
      </span>
      <span
        className={`ml-auto rounded-[0.6em] bg-blue px-[1.1em] py-[0.5em] font-semibold transition-transform duration-[160ms] ease-brand ${pressed ? 'bg-blue-strong [transform:scale(0.9)]' : ''}`}
      >
        {demo.newButton}
      </span>
    </div>
  )
}

const DemoTopbar = memo(DemoTopbarBase)
export default DemoTopbar
