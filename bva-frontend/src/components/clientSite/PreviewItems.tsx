import { blankPreview, clientSite } from '../../content/es'
import type { Draft } from '../../utils/blankPreview'
import type { SiteLayout } from '../../utils/siteModel'
import type { SiteDemo } from '../../hooks/useSiteDemo'
import { SITE_STYLES } from './siteStyles'

type PreviewItemsProps = {
  draft: Draft
  layout?: SiteLayout
  /** Con el módulo de comercio la sección es una tienda con carrito. */
  shop?: SiteDemo
}

/** Productos o servicios del cliente con su precio; como tienda, cada uno se agrega al carrito. */
export default function PreviewItems({ draft, layout = 'clasico', shop }: PreviewItemsProps) {
  const style = SITE_STYLES[layout]
  return (
    <div className={`flex flex-col gap-6 bg-white ${style.section}`}>
      <div className="flex flex-col gap-2">
        {shop && <span className={style.eyebrow}>{clientSite.shop.title}</span>}
        <p className={style.title}>{draft.itemsTitle || '—'}</p>
        {shop && <p className="text-[0.9rem] text-muted">{clientSite.shop.lead}</p>}
      </div>
      <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 @lg:grid-cols-2 @3xl:grid-cols-3">
        {draft.items.map((item, index) => {
          const added = shop?.cart.includes(item.name)
          return (
            <li
              key={index}
              className={`flex flex-col gap-3 p-4 animate-[fade-in_300ms_ease-out_both] ${style.card}`}
            >
              <span aria-hidden="true" className="block h-1.5 w-10 rounded-full bg-(--pv-accent)" />
              <span className="font-semibold wrap-break-word text-ink">{item.name || '…'}</span>
              <div className="mt-auto flex items-center justify-between gap-3">
                <span className="text-[0.9rem] text-muted">{item.price}</span>
                {shop ? (
                  <button
                    type="button"
                    onClick={() => shop.addToCart(item.name)}
                    className={`min-h-8 cursor-pointer px-3 text-[0.75rem] font-semibold ${added ? 'text-success' : style.button}`}
                  >
                    {added ? clientSite.shop.added : clientSite.shop.add}
                  </button>
                ) : (
                  <span className={`px-3 py-1 text-[0.75rem] font-semibold ${style.ghost}`}>
                    {blankPreview.site.order}
                  </span>
                )}
              </div>
            </li>
          )
        })}
      </ul>
      {shop && shop.cart.length > 0 && (
        <span
          className={`self-end px-5 py-2.5 text-[0.85rem] font-semibold animate-[rise_320ms_var(--ease-brand)_both] ${style.button}`}
        >
          {clientSite.shop.checkout} · {clientSite.shop.cart(shop.cart.length)}
        </span>
      )}
    </div>
  )
}
