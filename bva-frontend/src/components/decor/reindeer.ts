import { ChangeDetectionStrategy, Component, input } from '@angular/core'

const LEGS = 'animate-santa-gallop origin-top [transform-box:fill-box] motion-reduce:animate-none'
const BODY = 'animate-reindeer-bound origin-center [transform-box:fill-box] motion-reduce:animate-none'
const HEAD = 'animate-reindeer-nod origin-bottom-left [transform-box:fill-box] motion-reduce:animate-none'

/**
 * Un reno al galope (dibujo propio), para el trineo de Santa. `hind` y `fore` son los retrasos del
 * galope de las patas de atrás y de adelante; `bound` el del salto del cuerpo, que va en ola a lo
 * largo de la fila. La cabeza cabecea al ritmo del paso; `lead` (el de adelante) lleva la nariz roja que alumbra. Usa los degradados `reindeer-fur` y `reindeer-head`
 * que define el <svg> del trineo.
 */
@Component({
  // Dentro de un <svg> el componente va sobre un <g>: un elemento propio (<bva-…>) no se dibuja.
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'g[bva-reindeer]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg:g [class]="body" [style.animation-delay]="bound()">
    <svg:g [class]="legs" [style.animation-delay]="hind()">
      <svg:path d="M14 44L8 57L11 59M20 45L17 59" stroke="#4A2E17" stroke-width="3" stroke-linecap="round" fill="none" />
    </svg:g>
    <svg:g [class]="legs" [style.animation-delay]="fore()">
      <svg:path d="M42 43L50 54L53 53M37 45L41 59" stroke="#4A2E17" stroke-width="3" stroke-linecap="round" fill="none" />
    </svg:g>
    <svg:path d="M8 37L2 32L7 41Z" fill="#EFE0C8" />
    <svg:path d="M8 40C8 32 18 30 30 31C40 32 46 33 48 38C49 44 42 48 30 48C18 48 8 47 8 40Z" fill="url(#reindeer-fur)" />
    <svg:path d="M14 44C22 47 36 47 44 43" stroke="#E2C29B" stroke-width="2" stroke-opacity="0.6" fill="none" />
    <!-- Arnés con su cascabel. -->
    <svg:path d="M22 31V48" stroke="#B91C24" stroke-width="2.4" />
    <svg:path d="M22 39H34" stroke="#B91C24" stroke-width="1.6" />
    <svg:path d="M40 35C44 30 47 25 50 21L56 23C53 29 49 35 46 40Z" fill="url(#reindeer-fur)" />
    <svg:path d="M44 33C46 37 47 40 46 44" stroke="#B91C24" stroke-width="3" fill="none" />
    <svg:circle cx="46.5" cy="44.5" r="2" fill="#F6C445" stroke="#B7791F" stroke-width="0.5" />
    <svg:g [class]="head" [style.animation-delay]="bound()">
    <svg:path d="M53 15C52 9 49 5 45 3M50 9L46 9M52 12L49 12M57 15C58 9 61 5 65 3M60 8L64 9M58 11L61 12" stroke="#E9D6B0" stroke-width="1.6" stroke-linecap="round" fill="none" />
    <svg:path d="M51 17L45 13L50 20Z" fill="#7A4E2D" />
    <svg:ellipse cx="56" cy="20" rx="7.5" ry="5" transform="rotate(15 56 20)" fill="url(#reindeer-head)" />
    <svg:ellipse cx="62" cy="22.5" rx="3.4" ry="2.6" fill="#C9935F" />
    @if (lead()) {
      <svg:circle cx="64.8" cy="22" r="5" fill="#FF4D4D" opacity="0.45" class="animate-decor-twinkle motion-reduce:animate-none" />
      <svg:circle cx="64.8" cy="22" r="2" fill="#E5262E" />
      <svg:circle cx="64.2" cy="21.4" r="0.6" fill="#FFFFFF" opacity="0.8" />
    } @else {
      <svg:circle cx="64.6" cy="22" r="1.4" fill="#2B1A0E" />
    }
    <svg:circle cx="55.5" cy="18.5" r="0.9" fill="#111111" />
    </svg:g>
    </svg:g>
  `,
})
export class Reindeer {
  readonly hind = input('0s')
  readonly fore = input('-0.22s')
  readonly bound = input('0s')
  readonly lead = input(false)
  protected readonly legs = LEGS
  protected readonly body = BODY
  protected readonly head = HEAD
}
