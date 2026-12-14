import { ChangeDetectionStrategy, Component } from '@angular/core'
import { RouterLink } from '@angular/router'
import { LucideMail } from '@lucide/angular'
import { WhatsappIcon } from '../ui/whatsapp-icon'
import { FacebookIcon } from '../ui/facebook-icon'
import { BrandLink } from '../brand/brand-link'
import { FOOTER_GROUPS, LEGAL_LINKS } from '../../config/navigation'
import { SITE, hasWhatsapp, whatsappUrl } from '../../config/site'
import { footer, layout } from '../../content/es'

const LINK =
  'inline-flex min-h-8 items-center text-muted-on-dark transition-colors hover:text-white focus-visible:text-white max-[860px]:min-h-10'
const PILL =
  'inline-flex min-h-10 max-w-full items-center gap-2 rounded-full border border-line-dark bg-ink-soft px-4 text-sm font-medium text-white transition-colors hover:border-blue-soft'

@Component({
  selector: 'bva-site-footer',
  imports: [RouterLink, LucideMail, WhatsappIcon, FacebookIcon, BrandLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <footer class="relative border-t border-line-dark bg-ink pt-12 pb-6 text-white max-[860px]:pb-[calc(6rem+env(safe-area-inset-bottom))]">
      <span
        aria-hidden="true"
        class="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,var(--color-blue-soft),transparent)] opacity-60"
      ></span>
      <div class="page-container grid grid-cols-12 items-start gap-x-grid gap-y-8">
        <div class="col-span-6 flex flex-col gap-4 max-[860px]:col-span-full">
          <bva-brand-link [size]="36" [showFullName]="true" />
          <p class="max-w-[38ch] text-[0.95rem] leading-relaxed text-muted-on-dark">{{ text.lead }}</p>
          <nav [attr.aria-label]="text.contactNav" class="flex flex-wrap gap-2">
            <a [href]="'mailto:' + site.email" [class]="pill">
              <svg lucideMail aria-hidden="true" class="size-4 shrink-0 text-blue-soft"></svg>
              <span class="min-w-0 py-2 wrap-anywhere">{{ site.email }}</span>
            </a>
            @if (hasWhatsapp) {
              <a [href]="whatsapp" target="_blank" rel="noopener noreferrer" [class]="pill">
                <bva-whatsapp-icon className="size-4 text-[#4ade80]" />
                {{ text.whatsapp }}
              </a>
            }
            <a [href]="site.facebook" target="_blank" rel="noopener noreferrer" [attr.aria-label]="text.facebookLabel" [class]="pill">
              <bva-facebook-icon className="size-4 text-blue-soft" />
              {{ text.facebook }}
            </a>
          </nav>
        </div>

        @for (group of groups; track group.title) {
          <nav [attr.aria-label]="group.title" class="col-span-3 max-[860px]:col-span-6">
            <h2 class="mb-1 text-xs font-bold tracking-[0.18em] text-blue-soft uppercase">{{ group.title }}</h2>
            <ul class="m-0 flex list-none flex-col p-0">
              @for (item of group.links; track item.to) {
                <li>
                  <a [routerLink]="item.to" [class]="link + ' text-[0.9rem]'">{{ item.label }}</a>
                </li>
              }
            </ul>
          </nav>
        }
      </div>

      <div class="page-container mt-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-line-dark pt-4 text-[0.8rem] text-muted-on-dark">
        <p>© {{ year }} {{ site.name }} · {{ site.country }}</p>
        <nav [attr.aria-label]="layoutText.legalNav">
          <ul class="m-0 flex list-none flex-wrap gap-x-5 p-0">
            @for (item of legal; track item.to) {
              <li>
                <a [routerLink]="item.to" [class]="link + ' text-[0.8rem]'">{{ item.label }}</a>
              </li>
            }
          </ul>
        </nav>
      </div>
    </footer>
  `,
})
export class SiteFooter {
  protected readonly year = new Date().getFullYear()
  protected readonly site = SITE
  protected readonly hasWhatsapp = hasWhatsapp
  protected readonly whatsapp = whatsappUrl()
  protected readonly text = footer
  protected readonly layoutText = layout
  protected readonly groups = FOOTER_GROUPS
  protected readonly legal = LEGAL_LINKS
  protected readonly link = LINK
  protected readonly pill = PILL
}
