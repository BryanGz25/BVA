import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'

/**
 * Isotipo de BVA: una B formada por una base y dos botones de play.
 * `tone="dark"` para fondos claros, `tone="light"` para fondos oscuros.
 * Con `title` es una imagen accesible; sin él es decorativo.
 */
@Component({
  selector: 'bva-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <svg
      [attr.width]="size()"
      [attr.height]="size()"
      viewBox="0 0 64 64"
      [attr.class]="className()"
      [attr.role]="title() ? 'img' : null"
      [attr.aria-label]="title() ?? null"
      [attr.aria-hidden]="title() ? null : true"
    >
      <rect x="12" y="10" width="9" height="44" rx="3" [attr.fill]="base()" />
      <path d="M21 10 L44 21 L21 32 Z" [attr.fill]="base()" [attr.stroke]="base()" stroke-width="3" stroke-linejoin="round" />
      <path d="M21 32 L49 43 L21 54 Z" fill="#2F5BFF" stroke="#2F5BFF" stroke-width="3" stroke-linejoin="round" />
    </svg>
  `,
})
export class Logo {
  readonly size = input(32)
  readonly tone = input<'dark' | 'light'>('dark')
  /** Con `title` es una imagen accesible; sin él es decorativo. */
  readonly title = input<string>()
  readonly className = input<string>()
  protected readonly base = computed(() => (this.tone() === 'light' ? '#FFFFFF' : '#0A0A0B'))
}
