import { memo } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { MAIN_LINKS } from '../../config/navigation'

const LINK =
  'inline-flex min-h-11 items-center text-[0.95rem] font-medium text-muted-on-dark no-underline transition-colors duration-[160ms] ease-brand hover:text-white max-[860px]:w-full max-[860px]:text-[1.125rem] max-[860px]:text-white'

const isAnchor = (to: string) => to.includes('#')

type NavLinksProps = { onNavigate?: () => void }

/** Enlaces de navegación principal. Los de ancla (/#proceso) usan Link; los de página, NavLink. */
function NavLinksBase({ onNavigate }: NavLinksProps) {
  return (
    <ul className="m-0 flex list-none gap-6 p-0 max-[860px]:flex-col max-[860px]:gap-0">
      {MAIN_LINKS.map((item) => (
        <li key={item.to}>
          {isAnchor(item.to) ? (
            <Link to={item.to} className={LINK} onClick={onNavigate}>
              {item.label}
            </Link>
          ) : (
            <NavLink
              to={item.to}
              className={({ isActive }) => `${LINK} ${isActive ? 'text-white' : ''}`}
              end={item.to === '/'}
              onClick={onNavigate}
            >
              {item.label}
            </NavLink>
          )}
        </li>
      ))}
    </ul>
  )
}

const NavLinks = memo(NavLinksBase)
export default NavLinks
