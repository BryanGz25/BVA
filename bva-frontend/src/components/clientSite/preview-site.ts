import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { PreviewZone } from './preview-zone'
import { PreviewHeader } from './preview-header'
import { PreviewHero } from './preview-hero'
import { PreviewItems } from './preview-items'
import { PreviewContact } from './preview-contact'
import { SiteAbout, SiteFaq, SiteGallery, SiteNews, SiteTestimonials } from './site-content-sections'
import { SiteBooking } from './site-booking'
import { SiteRooms } from './site-rooms'
import { SiteLead } from './site-lead'
import { SiteChat, SiteFooter, SitePromo } from './site-extras-ui'
import { WhatsappIcon } from '../ui/whatsapp-icon'
import { SITE_STYLES } from './siteStyles'
import type { SendLead } from '../../hooks/useSiteLead'
import { blankPreview, clientSite } from '../../content/es'
import { useSiteDemo } from '../../hooks/useSiteDemo'
import { whatsappLink, type PreviewZoneId } from '../../utils/blankPreview'
import { hasChat, navFor, sectionsFor, type SiteModel } from '../../utils/siteModel'

/**
 * Página pública completa de un cliente, con su diseño (clásico, moderno o editorial).
 * Las secciones salen de sectionsFor: en página blanca según el plan, en modular según los
 * módulos activos. Se adapta al ancho del marco (consultas de contenedor).
 * Para sumar una sección nueva se agrega su `@case` aquí (y su bloque en config/blocks.ts si es
 * de la página blanca).
 */
@Component({
  selector: 'bva-preview-site',
  imports: [
    PreviewZone, PreviewHeader, PreviewHero, PreviewItems, PreviewContact, SiteAbout, SiteFaq, SiteGallery,
    SiteNews, SiteTestimonials, SiteBooking, SiteRooms, SiteLead, SiteChat, SiteFooter, SitePromo, WhatsappIcon,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'relative block min-h-full @container bg-white font-body text-ink select-text' },
  template: `
    <bva-preview-zone as="header" zone="header" [active]="zone() === 'header'" [label]="stepLabel()" [editName]="guide.zones.header" [editable]="editable()" (edit)="edit('header')">
      <bva-preview-header [draft]="draft()" [logoUrl]="logoUrl()" [nav]="nav()" [cartCount]="shopOn() ? demo.cart().length : undefined" />
    </bva-preview-zone>
    @for (id of sections(); track id) {
      <div [attr.data-section]="id">
        @switch (id) {
          @case ('promo') { <bva-site-promo [extras]="site().extras" /> }
          @case ('hero') {
            <bva-preview-zone zone="hero" [active]="zone() === 'hero'" [label]="stepLabel()" [editName]="guide.zones.hero" [editable]="editable()" (edit)="edit('hero')">
              <bva-preview-hero [draft]="draft()" [coverUrl]="coverUrl()" [layout]="site().layout" />
            </bva-preview-zone>
          }
          @case ('items') {
            <bva-preview-zone zone="items" [active]="zone() === 'items'" [label]="stepLabel()" [editName]="guide.zones.items" [editable]="editable()" (edit)="edit('items')">
              <bva-preview-items [draft]="draft()" [layout]="site().layout" />
            </bva-preview-zone>
          }
          @case ('shop') {
            <bva-preview-zone zone="items" [active]="zone() === 'items'" [label]="stepLabel()" [editName]="guide.zones.items" [editable]="editable()" (edit)="edit('items')">
              <bva-preview-items [draft]="draft()" [layout]="site().layout" [shop]="demo" />
            </bva-preview-zone>
          }
          @case ('contact') {
            <bva-preview-zone zone="contact" [active]="zone() === 'contact'" [label]="stepLabel()" [editName]="guide.zones.contact" [editable]="editable()" (edit)="edit('contact')">
              <bva-preview-contact [draft]="draft()" [whatsappHref]="whatsappHref()" [style]="style()" />
            </bva-preview-zone>
          }
          @case ('about') { <bva-site-about [extras]="site().extras" [style]="style()" /> }
          @case ('testimonials') { <bva-site-testimonials [extras]="site().extras" [style]="style()" /> }
          @case ('gallery') { <bva-site-gallery [extras]="site().extras" [style]="style()" [template]="draft().template" /> }
          @case ('faq') { <bva-site-faq [extras]="site().extras" [style]="style()" /> }
          @case ('news') { <bva-site-news [extras]="site().extras" [style]="style()" /> }
          @case ('booking') { <bva-site-booking [style]="style()" [demo]="demo" [draft]="draft()" /> }
          @case ('rooms') { <bva-site-rooms [style]="style()" [demo]="demo" [extras]="site().extras" /> }
          @case ('lead') { <bva-site-lead [style]="style()" [demo]="demo" [businessName]="draft().name.trim() || '—'" [send]="sendLead()" /> }
        }
      </div>
    }
    <bva-site-footer [draft]="draft()" [demo]="demo" [withAi]="chat()" />
    @if (chat()) {
      <bva-site-chat [draft]="draft()" [demo]="demo" />
    } @else if (whatsappHref()) {
      <div class="pointer-events-none sticky bottom-3 z-10 flex justify-end px-3">
        <span aria-hidden="true" class="grid size-12 animate-[rise_420ms_var(--ease-brand)_both] place-items-center rounded-full bg-[#25d366] text-white shadow-lg">
          <bva-whatsapp-icon className="size-7" />
        </span>
      </div>
    }
  `,
})
export class PreviewSite {
  readonly site = input.required<SiteModel>()
  readonly logoUrl = input<string | null>(null)
  /** Foto propia de portada (solo en memoria). */
  readonly coverUrl = input<string | null>(null)
  /** Zona que se está editando; se resalta. */
  readonly zone = input<PreviewZoneId | null>(null)
  /** Nombre corto del paso actual, para la etiqueta de la zona. */
  readonly stepLabel = input('')
  /** Al tocar "Editar …" en una zona, el asistente salta al paso que la cambia. */
  readonly onEditZone = input<(zone: PreviewZoneId) => void>()
  /** Sitio real de una empresa: el formulario de contacto envía de verdad (si no, se simula). */
  readonly sendLead = input<SendLead>()

  protected readonly demo = useSiteDemo(clientSite.chat.greeting)
  protected readonly guide = blankPreview.guide
  protected readonly draft = computed(() => this.site().draft)
  protected readonly style = computed(() => SITE_STYLES[this.site().layout])
  protected readonly sections = computed(() => sectionsFor(this.site()))
  protected readonly nav = computed(() => navFor(this.sections()))
  protected readonly shopOn = computed(() => this.sections().includes('shop'))
  protected readonly chat = computed(() => hasChat(this.site()))
  protected readonly whatsappHref = computed(() => whatsappLink(this.draft().whatsapp, this.draft().name))
  protected readonly editable = computed(() => !!this.onEditZone())

  protected edit(zone: PreviewZoneId) {
    this.onEditZone()?.(zone)
  }
}
