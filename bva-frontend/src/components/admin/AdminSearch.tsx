import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { INPUT } from './LiveUi'
import { useAdminSearch } from '../../hooks/useAdminTools'
import { adminUrl } from '../../routing/paths'
import { adminLive } from '../../content/es'

const { search: text, tenantStatus } = adminLive
type Hit = { key: string; title: string; detail: string; to: string }

/** Búsqueda general del panel (Ctrl K): salta a la empresa, la persona, el pago o la solicitud. */
export default function AdminSearch() {
  const s = useAdminSearch()
  const navigate = useNavigate()
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        input.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const r = s.results
  const groups: [string, Hit[]][] = r
    ? [
        [text.groups.tenants, r.tenants.map((t) => ({ key: `t${t.id}`, title: t.name, detail: `${t.slug} · ${tenantStatus[t.status as keyof typeof tenantStatus] ?? t.status}`, to: adminUrl('tenants', t.id) }))],
        [text.groups.users, r.users.map((u) => ({ key: `u${u.id}`, title: u.name, detail: `${u.email} · ${u.tenant}`, to: adminUrl('tenants', u.tenantId) }))],
        [text.groups.payments, r.payments.map((p) => ({ key: `p${p.id}`, title: p.reference ?? p.paidOn, detail: text.payment(p.tenant, `${p.currency} ${p.amount}`), to: adminUrl('payments') }))],
        [text.groups.requests, r.requests.map((q) => ({ key: `r${q.id}`, title: q.name, detail: q.email, to: adminUrl('requests') }))],
      ]
    : []
  const go = (to: string) => {
    s.clear()
    navigate(to)
  }
  const open = s.query.trim().length >= 2

  return (
    <div className="relative hidden w-full max-w-md md:block">
      <label className="sr-only" htmlFor="admin-search">{text.label}</label>
      <input
        ref={input}
        id="admin-search"
        type="search"
        autoComplete="off"
        value={s.query}
        placeholder={text.placeholder}
        onChange={(e) => s.setQuery(e.target.value)}
        onKeyDown={(e) => e.key === 'Escape' && s.clear()}
        className={`${INPUT} w-full pr-16`}
      />
      <kbd aria-hidden="true" className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 rounded border border-edge bg-subtle px-1.5 py-0.5 text-[0.65rem] font-semibold text-dim">
        {text.shortcut}
      </kbd>
      {open && (
        <div role="region" aria-label={text.label} aria-live="polite" className="absolute top-full right-0 left-0 z-40 mt-2 max-h-[70vh] overflow-y-auto rounded-xl border border-edge bg-surface p-2 shadow-2xl">
          {s.loading && !r && <p className="p-3 text-sm text-dim">{text.loading}</p>}
          {s.failed && <p className="p-3 text-sm text-error">{text.failed}</p>}
          {r && s.total === 0 && <p className="p-3 text-sm text-dim">{text.none(s.query.trim())}</p>}
          {groups.filter(([, hits]) => hits.length > 0).map(([title, hits]) => (
            <section key={title} aria-label={title} className="py-1">
              <h3 className="px-3 pt-2 pb-1 text-[0.7rem] font-semibold tracking-wide text-dim uppercase">{title}</h3>
              <ul className="m-0 list-none p-0">
                {hits.map((h) => (
                  <li key={h.key}>
                    <button type="button" onClick={() => go(h.to)} className="flex w-full cursor-pointer flex-col rounded-lg px-3 py-2 text-left transition-colors hover:bg-subtle focus-visible:bg-subtle">
                      <span className="truncate text-sm font-semibold">{h.title}</span>
                      <span className="truncate text-xs text-dim">{h.detail}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
