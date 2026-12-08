import { Directive, ElementRef, computed, inject, input } from '@angular/core'
import { useInView } from '../../hooks/useInView'

/**
 * Muestra su elemento con un revelado corto cuando entra en pantalla (solo opacity y transform).
 * Se aplica como atributo: <li bvaReveal [revealDelay]="120" class="...">.
 */
@Directive({
  selector: '[bvaReveal]',
  host: { '[class]': 'stateClass()', '[style.transition-delay]': 'delayStyle()' },
})
export class Reveal {
  readonly revealDelay = input(0)
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef)
  private readonly inView = useInView(() => this.element.nativeElement, {
    rootMargin: '0px 0px -10% 0px',
    once: true,
  })
  protected readonly delayStyle = computed(() => (this.revealDelay() ? `${this.revealDelay()}ms` : null))
  protected readonly stateClass = computed(
    () =>
      `reveal-transition ${this.inView() ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0 motion-reduce:translate-y-0'}`,
  )
}
