import { blankPreview } from '../../content/es'
import type { Draft } from '../../utils/blankPreview'
import { SITE_STYLES, type SiteStyle } from './siteStyles'
import WhatsAppIcon from '../ui/WhatsAppIcon'

type PreviewContactProps = { draft: Draft; whatsappHref: string | null; style?: SiteStyle }

const { site } = blankPreview

/** Sección de contacto del sitio del cliente: horario, dirección y botón de WhatsApp. */
export default function PreviewContact({
  draft,
  whatsappHref,
  style = SITE_STYLES.clasico,
}: PreviewContactProps) {
  const rows: [string, string][] = [
    [site.hoursLabel, draft.hours],
    [site.addressLabel, draft.address],
  ]
  return (
    <div className={`grid gap-6 @2xl:grid-cols-2 ${style.alt} ${style.section}`}>
      <div className="flex flex-col gap-4">
        <p className={style.title}>{site.contactTitle}</p>
        <dl className="m-0 flex flex-col gap-3">
          {rows
            .filter(([, value]) => value.trim())
            .map(([label, value]) => (
              <div key={label} className="flex flex-col">
                <dt className="text-[0.75rem] font-semibold tracking-widest text-muted uppercase">
                  {label}
                </dt>
                <dd className="m-0 text-ink">{value}</dd>
              </div>
            ))}
        </dl>
      </div>
      <div className="flex flex-col items-start justify-center gap-3">
        {whatsappHref ? (
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center gap-2 rounded-md bg-[#25d366] px-5 font-semibold text-ink no-underline animate-[rise_420ms_var(--ease-brand)_both] hover:brightness-95"
          >
            <WhatsAppIcon />
            {site.writeUs}
          </a>
        ) : (
          <span className="rounded-md border border-dashed border-muted-on-dark px-4 py-3 text-[0.875rem] text-muted">
            {site.noWhatsapp}
          </span>
        )}
      </div>
    </div>
  )
}
