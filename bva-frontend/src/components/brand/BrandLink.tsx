import { Link } from 'react-router-dom'
import { PATHS } from '../../routing/paths'
import { SITE } from '../../config/site'
import Logo from './Logo'

type BrandLinkProps = {
  size?: number
  tone?: 'light' | 'dark'
  showFullName?: boolean
  onClick?: () => void
}

/** Logo + nombre, enlazados al inicio. `tone="light"` sobre fondos oscuros. */
export default function BrandLink({ size = 30, tone = 'light', showFullName = false, onClick }: BrandLinkProps) {
  return (
    <Link to={PATHS.home} className="inline-flex min-h-11 items-center gap-2 no-underline" onClick={onClick}>
      <Logo size={size} tone={tone} />
      <span className="font-display text-xl font-extrabold tracking-[-0.04em]">
        {showFullName ? SITE.name : SITE.shortName}
      </span>
      {!showFullName && <span className="sr-only">Business Solutions, ir al inicio</span>}
    </Link>
  )
}
