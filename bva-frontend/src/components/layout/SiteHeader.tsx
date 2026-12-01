import BrandLink from '../brand/BrandLink'
import Button from '../ui/Button'
import NavLinks from './NavLinks'
import MenuToggle from './MenuToggle'
import { PATHS } from '../../routing/paths'
import { useSiteHeader } from '../../hooks/useSiteHeader'
import { useSessionHint } from '../../hooks/useSessionHint'
import { layout } from '../../content/es'

/**
 * Encabezado fijo. Transparente sobre la portada (fondo oscuro) y sólido al desplazarse,
 * al abrir el menú o en cualquier otra página. Con la sesión abierta ofrece volver al panel.
 */
export default function SiteHeader() {
  const { open, solid, close, toggle } = useSiteHeader()
  const session = useSessionHint()

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 h-header border-b border-transparent text-white transition-[background-color,border-color] duration-[240ms] ease-brand ${solid ? 'border-line-dark bg-[rgba(10,10,11,0.92)] backdrop-blur-[10px]' : ''}`}
    >
      <div className="page-container flex h-full items-center justify-between gap-6">
        <BrandLink onClick={close} />
        <MenuToggle open={open} onToggle={toggle} />
        <nav
          id="menu-principal"
          aria-label={layout.mainNav}
          className={`flex items-center gap-8 max-[860px]:absolute max-[860px]:top-header max-[860px]:left-0 max-[860px]:right-0 max-[860px]:flex-col max-[860px]:items-stretch max-[860px]:gap-4 max-[860px]:border-b max-[860px]:border-line-dark max-[860px]:bg-ink max-[860px]:px-gutter max-[860px]:pt-6 max-[860px]:pb-8 max-[860px]:animate-[fade-in_200ms_ease-out_both] ${open ? 'max-[860px]:flex' : 'max-[860px]:hidden'}`}
        >
          <NavLinks onNavigate={close} />
          <Button
            to={session ? (session === 'admin' ? PATHS.admin : PATHS.panel) : PATHS.login}
            onClick={close}
            variant="secondary"
            onDark
            className="min-h-11"
          >
            {session ? layout.goPanel : layout.login}
          </Button>
          <Button to={PATHS.contact} onClick={close} className="min-h-11">
            {layout.contact}
          </Button>
        </nav>
      </div>
    </header>
  )
}
