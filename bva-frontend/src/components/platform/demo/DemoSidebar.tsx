import { memo } from 'react'
import { platform } from '../../../content/es'

/** Menú lateral; el ítem activo sigue a la acción de la demo. */
function DemoSidebarBase({ active }: { active: number }) {
  return (
    <div className="flex flex-col gap-[0.3em] border-r border-line-dark px-[0.8em] py-[1.4em] max-[760px]:hidden">
      {platform.demo.menu.map((item, index) => (
        <span
          key={item}
          className={`rounded-[0.5em] px-[0.9em] py-[0.55em] transition-[background-color,color] duration-300 ease-brand ${index === active ? 'bg-blue font-semibold text-white' : 'text-muted-on-dark'}`}
        >
          {item}
        </span>
      ))}
    </div>
  )
}

const DemoSidebar = memo(DemoSidebarBase)
export default DemoSidebar
