import { Link } from 'react-router-dom'
import BrandLink from '../brand/BrandLink'
import { FOOTER_LINKS, LEGAL_LINKS } from '../../config/navigation'
import { SITE, hasWhatsapp, whatsappLabel, whatsappUrl } from '../../config/site'
import { footer, layout } from '../../content/es'

const FOOTER_LINK =
  'inline-flex min-h-10 items-center wrap-anywhere text-white underline decoration-line-dark underline-offset-4 hover:decoration-blue-soft'
const COLUMN_TITLE = 'mb-2 text-xs font-bold tracking-[0.18em] uppercase text-blue-soft'
const LINK_LIST = 'm-0 flex list-none flex-col gap-1 p-0 leading-snug'

export default function SiteFooter() {
  const year = new Date().getFullYear()
  return (
    <footer className="border-t border-line-dark bg-ink pt-16 pb-8 text-white max-[520px]:pb-[calc(6rem+env(safe-area-inset-bottom))]">
      <div className="page-container grid grid-cols-12 items-start gap-x-grid gap-y-8">
        <div className="col-span-3 flex flex-col gap-2 max-[860px]:order-1 max-[860px]:col-span-full">
          <BrandLink size={40} showFullName />
          <p className="text-muted-on-dark">{SITE.tagline}</p>
        </div>

        <nav aria-label={layout.legalNav} className="col-span-3 max-[860px]:order-3 max-[860px]:col-span-6">
          <h2 className={COLUMN_TITLE}>{footer.columns.legal}</h2>
          <ul className={LINK_LIST}>
            {LEGAL_LINKS.map((item) => (
              <li key={item.to}>
                <Link to={item.to} className={FOOTER_LINK}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label={layout.siteNav} className="col-span-3 max-[860px]:order-3 max-[860px]:col-span-6">
          <h2 className={COLUMN_TITLE}>{footer.columns.site}</h2>
          <ul className={LINK_LIST}>
            {FOOTER_LINKS.map((item) => (
              <li key={item.to}>
                <Link to={item.to} className={FOOTER_LINK}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="col-span-3 max-[860px]:order-2 max-[860px]:col-span-full">
          <h2 className={COLUMN_TITLE}>{footer.columns.contact}</h2>
          <ul className={LINK_LIST}>
            <li>
              <a href={`mailto:${SITE.email}`} className={FOOTER_LINK}>
                {SITE.email}
              </a>
            </li>
            {hasWhatsapp && (
              <li>
                <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer" className={FOOTER_LINK}>
                  {layout.whatsappLink(whatsappLabel())}
                </a>
              </li>
            )}
          </ul>
        </div>
      </div>

      <div className="page-container mt-12 flex flex-wrap justify-between gap-x-6 gap-y-2 border-t border-line-dark pt-6 text-sm text-muted-on-dark">
        <p>{footer.cookies}</p>
        <p>
          © {year} {SITE.name}, {SITE.country}
        </p>
      </div>
    </footer>
  )
}
