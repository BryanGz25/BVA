import type { SiteLayout } from '../../utils/siteModel'

/** Clases de cada estilo de diseño de las páginas de los clientes. */
export type SiteStyle = {
  /** Tarjetas de productos, opiniones y habitaciones. */
  card: string
  /** Botón principal con el color de la marca. */
  button: string
  /** Botón principal sobre fondo oscuro. */
  buttonOnDark: string
  /** Botón secundario (contorno). */
  ghost: string
  /** Títulos de sección. */
  title: string
  /** Texto pequeño sobre el título. */
  eyebrow: string
  /** Fondo de las secciones alternas. */
  alt: string
  /** Relleno de cada sección. */
  section: string
}

const SECTION = 'px-5 py-12 @2xl:px-10 @2xl:py-16'

export const SITE_STYLES: Readonly<Record<SiteLayout, SiteStyle>> = Object.freeze({
  clasico: {
    card: 'rounded-md border border-line bg-white shadow-[0_8px_24px_-18px_rgba(10,10,11,0.35)]',
    button: 'rounded-md bg-(--pv-accent) text-(--pv-on-accent)',
    buttonOnDark: 'rounded-md bg-(--pv-accent) text-(--pv-on-accent)',
    ghost: 'rounded-md border border-(--pv-accent) text-ink',
    title: 'font-(family-name:--pv-font) text-[1.6rem] leading-tight font-bold text-ink',
    eyebrow: 'text-[0.7rem] font-bold tracking-[0.14em] text-(--pv-accent) uppercase',
    alt: 'bg-mist',
    section: SECTION,
  },
  moderno: {
    card: 'rounded-2xl bg-mist',
    button: 'rounded-full bg-(--pv-accent) text-(--pv-on-accent)',
    buttonOnDark: 'rounded-full bg-(--pv-accent) text-(--pv-on-accent)',
    ghost: 'rounded-full bg-white text-ink shadow-sm',
    title:
      'font-(family-name:--pv-font) text-[1.75rem] leading-tight font-extrabold tracking-[-0.02em] text-ink',
    eyebrow: 'w-fit rounded-full bg-mist px-3 py-1 text-[0.7rem] font-bold text-(--pv-accent)',
    alt: 'bg-[linear-gradient(180deg,#fff,var(--color-mist))]',
    section: SECTION,
  },
  editorial: {
    card: 'rounded-none border-t-2 border-ink bg-transparent',
    button: 'rounded-none border-b-2 border-ink bg-transparent px-0 text-ink',
    buttonOnDark: 'rounded-none bg-white text-ink',
    ghost: 'rounded-none border border-ink text-ink',
    title:
      'font-(family-name:--pv-font) text-[2rem] leading-[1.05] font-bold tracking-[-0.01em] text-ink @2xl:text-[2.6rem]',
    eyebrow: 'text-[0.7rem] font-semibold tracking-[0.3em] text-muted uppercase',
    alt: 'bg-[#faf9f6]',
    section: 'px-5 py-14 @2xl:px-14 @2xl:py-20',
  },
})
