import { ChangeDetectionStrategy, Component, ElementRef, computed, viewChild } from '@angular/core'
import { INPUT } from './live-ui'
import { useAdminSearch } from '../../hooks/useAdminTools'
import { useNavigate } from '../../hooks/useRouter'
import { adminUrl } from '../../routing/paths'
import { adminLive } from '../../content/es'

const { search: text, tenantStatus } = adminLive
type Hit = { key: string; title: string; detail: string; to: string }

/** Búsqueda general del panel (Ctrl K): salta a la empresa, la persona, el pago o la solicitud. */
@Component({
  selector: 'bva-admin-search',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'relative block w-full max-w-md', '(window:keydown)': 'shortcut($event)' },
  template: `
    <label class="sr-only" for="admin-search">{{ text.label }}</label>
    <input
      #field
      id="admin-search"
      type="search"
      autocomplete="off"
      [value]="s.query()"
      [placeholder]="text.placeholder"
      (input)="s.query.set($any($event.target).value)"
      (keydown.escape)="s.clear()"
      [class]="input + ' w-full pr-16'"
    />
    <kbd aria-hidden="true" class="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 rounded border border-edge bg-subtle px-1.5 py-0.5 text-[0.65rem] font-semibold text-dim">{{ text.shortcut }}</kbd>
    @if (s.query().trim().length >= 2) {
      <div role="region" [attr.aria-label]="text.label" aria-live="polite" class="absolute top-full right-0 left-0 z-40 mt-2 max-h-[70vh] overflow-y-auto rounded-xl border border-edge bg-surface p-2 shadow-2xl">
        @if (s.loading() && !s.results()) {
          <p class="p-3 text-sm text-dim">{{ text.loading }}</p>
        }
        @if (s.failed()) {
          <p class="p-3 text-sm text-error">{{ text.failed }}</p>
        }
        @if (s.results() && s.total() === 0) {
          <p class="p-3 text-sm text-dim">{{ text.none(s.query().trim()) }}</p>
        }
        @for (g of groups(); track g[0]) {
          <section [attr.aria-label]="g[0]" class="py-1">
            <h3 class="px-3 pt-2 pb-1 text-[0.7rem] font-semibold tracking-wide text-dim uppercase">{{ g[0] }}</h3>
            <ul class="m-0 list-none p-0">
              @for (h of g[1]; track h.key) {
                <li>
                  <button type="button" (click)="go(h.to)" class="flex w-full cursor-pointer flex-col rounded-lg px-3 py-2 text-left transition-colors hover:bg-subtle focus-visible:bg-subtle">
                    <span class="truncate text-sm font-semibold">{{ h.title }}</span>
                    <span class="truncate text-xs text-dim">{{ h.detail }}</span>
                  </button>
                </li>
              }
            </ul>
          </section>
        }
      </div>
    }
  `,
})
export class AdminSearch {
  protected readonly text = text
  protected readonly input = INPUT
  protected readonly s = useAdminSearch()
  private readonly navigate = useNavigate()
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field')
  private readonly status: Record<string, string> = tenantStatus
  protected readonly groups = computed((): [string, Hit[]][] => {
    const r = this.s.results()
    if (!r) return []
    const all: [string, Hit[]][] = [
      [text.groups.tenants, r.tenants.map((t) => ({ key: `t${t.id}`, title: t.name, detail: `${t.slug} · ${this.status[t.status] ?? t.status}`, to: adminUrl('tenants', t.id) }))],
      [text.groups.users, r.users.map((u) => ({ key: `u${u.id}`, title: u.name, detail: `${u.email} · ${u.tenant}`, to: adminUrl('tenants', u.tenantId) }))],
      [text.groups.payments, r.payments.map((p) => ({ key: `p${p.id}`, title: p.reference ?? p.paidOn, detail: text.payment(p.tenant, `${p.currency} ${p.amount}`), to: adminUrl('payments') }))],
      [text.groups.requests, r.requests.map((q) => ({ key: `r${q.id}`, title: q.name, detail: q.email, to: adminUrl('requests') }))],
    ]
    return all.filter(([, hits]) => hits.length > 0)
  })
  protected shortcut(event: KeyboardEvent) {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault()
      this.field().nativeElement.focus()
    }
  }
  protected go(to: string) {
    this.s.clear()
    void this.navigate(to)
  }
}
