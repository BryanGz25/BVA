import { Link } from 'react-router-dom'
import { Facebook, Mail } from 'lucide-react'
import WhatsAppIcon from '../ui/WhatsAppIcon'
import BrandLink from '../brand/BrandLink'
import { FOOTER_GROUPS, LEGAL_LINKS } from '../../config/navigation'
import { SITE, hasWhatsapp, whatsappUrl } from '../../config/site'
import { footer, layout } from '../../content/es'

const LINK =
  'inline-flex min-h-8 items-center text-muted-on-dark transition-colors hover:text-white focus-visible:text-white max-[860px]:min-h-10'
const GROUP_TITLE = 'mb-1 text-xs font-bold tracking-[0.18em] text-blue-soft uppercase'
const PILL =
  'inline-flex min-h-10 max-w-full items-center gap-2 rounded-full border border-line-dark bg-ink-soft px-4 text-sm font-medium text-white transition-colors hover:border-blue-soft'

export default function SiteFooter() {
  const year = new Date().getFullYear()
  return (
    <footer className="relative border-t border-line-dark bg-ink pt-12 pb-6 text-white max-[860px]:pb-[calc(6rem+env(safe-area-inset-bottom))]">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,var(--color-blue-soft),transparent)] opacity-60"
      />
      <div className="page-container grid grid-cols-12 items-start gap-x-grid gap-y-8">
        <div className="col-span-6 flex flex-col gap-4 max-[860px]:col-span-full">
          <BrandLink size={36} showFullName />
          <p className="max-w-[38ch] text-[0.95rem] leading-relaxed text-muted-on-dark">{footer.lead}</p>
          <nav aria-label={footer.contactNav} className="flex flex-wrap gap-2">
            <a href={`mailto:${SITE.email}`} className={PILL}>
              <Mail aria-hidden="true" className="size-4 shrink-0 text-blue-soft" />
              <span className="truncate">{SITE.email}</span>
            </a>
            {hasWhatsapp && (
              <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer" className={PILL}>
                <WhatsAppIcon className="size-4 text-[#4ade80]" />
                {footer.whatsapp}
              </a>
            )}
            <a href={SITE.facebook} target="_blank" rel="noopener noreferrer" aria-label={footer.facebookLabel} className={PILL}>
              <Facebook aria-hidden="true" className="size-4 shrink-0 text-blue-soft" />
              {footer.facebook}
            </a>
          </nav>
        </div>

        {FOOTER_GROUPS.map((group) => (
          <nav key={group.title} aria-label={group.title} className="col-span-3 max-[860px]:col-span-6">
            <h2 className={GROUP_TITLE}>{group.title}</h2>
            <ul className="m-0 flex list-none flex-col p-0">
              {group.links.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className={`${LINK} text-[0.9rem]`}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="page-container mt-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-line-dark pt-4 text-[0.8rem] text-muted-on-dark">
        <p>
          © {year} {SITE.name} · {SITE.country}
        </p>
        <nav aria-label={layout.legalNav}>
          <ul className="m-0 flex list-none flex-wrap gap-x-5 p-0">
            {LEGAL_LINKS.map((item) => (
              <li key={item.to}>
                <Link to={item.to} className={`${LINK} text-[0.8rem]`}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  )
}
