import { Link } from 'react-router-dom'
import { PATHS } from '../../routing/paths'
import { login } from '../../content/es'

export type AuthTab = 'login' | 'register'

const { tabs: text } = login
const TABS: readonly { id: AuthTab; to: string; label: string }[] = [
  { id: 'login', to: PATHS.login, label: text.login },
  { id: 'register', to: PATHS.register, label: text.register },
]

/**
 * Pestañas «Ingresar / Crear cuenta». Cada una es su propia página; la pastilla negra entra
 * deslizándose desde la pestaña anterior (`starting:`), así el cambio se siente continuo.
 */
export default function AuthTabs({ active }: { active: AuthTab }) {
  const pill = active === 'register' ? 'translate-x-full starting:translate-x-0' : 'translate-x-0 starting:translate-x-full'
  return (
    <nav aria-label={text.nav} className="relative grid grid-cols-2 rounded-full bg-mist p-1">
      <span
        aria-hidden="true"
        className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-ink shadow-[0_6px_18px_-6px_rgba(10,10,11,0.5)] transition-transform duration-[520ms] ease-brand ${pill}`}
      />
      {TABS.map((tab) => {
        const current = tab.id === active
        return (
          <Link
            key={tab.id}
            to={tab.to}
            aria-current={current ? 'page' : undefined}
            className={`relative z-10 grid min-h-11 place-items-center rounded-full text-[0.9rem] font-semibold transition-colors duration-[520ms] ${current ? 'text-white' : 'text-muted hover:text-ink'}`}
          >
            {tab.label}
          </Link>
        )
      })}
    </nav>
  )
}
