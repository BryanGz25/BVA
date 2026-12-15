import { ChangeDetectionStrategy, Component } from '@angular/core'

const WAVE = 'animate-santa-wave origin-bottom-right [transform-box:fill-box] motion-reduce:animate-none'

/**
 * Santa sentado en el trineo (dibujo propio): el saco de regalos detrás, una mano en las riendas y la
 * otra saludando. Usa los degradados `santa-coat` y `santa-gold` que define el <svg> del trineo.
 */
@Component({
  // Dentro de un <svg> el componente va sobre un <g>: un elemento propio (<bva-…>) no se dibuja.
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'g[bva-santa-figure]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- Saco con regalos y un bastón de caramelo. -->
    <svg:path d="M14 52C6 34 17 17 33 19C46 20 51 33 47 52Z" fill="#7A4E2D" />
    <svg:path d="M18 46C16 36 20 28 27 25" stroke="#9A6B43" stroke-width="2" stroke-linecap="round" fill="none" />
    <svg:path d="M31 21C28 17 31 14 34 17C36 14 40 17 36 21" stroke="#5C3A20" stroke-width="1.6" fill="none" />
    <svg:path d="M40 22V4C40 0 46 0 46 4" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" fill="none" />
    <svg:path d="M40 22V4C40 0 46 0 46 4" stroke="#D7262E" stroke-width="3" stroke-dasharray="2.2 2.2" stroke-linecap="round" fill="none" />
    <svg:rect x="17" y="17" width="12" height="10" rx="1.2" fill="#2F5BFF" transform="rotate(-14 23 22)" />
    <svg:path d="M23 17V27M17 22H29" stroke="#F4F4F5" stroke-width="1.6" transform="rotate(-14 23 22)" />
    <svg:rect x="29" y="11" width="10" height="11" rx="1.2" fill="#1F8A4C" transform="rotate(9 34 16)" />
    <svg:path d="M34 11V22M29 16H39" stroke="#F6C445" stroke-width="1.6" transform="rotate(9 34 16)" />
    <svg:path d="M34 11C31 7 28 9 31 11ZM34 11C37 7 40 9 37 11Z" fill="#F6C445" transform="rotate(9 34 16)" />
    <!-- Brazo que saluda (detrás del cuerpo). -->
    <svg:g [class]="wave">
      <svg:path d="M57 36C52 32 49 27 48 21" stroke="#B3161F" stroke-width="5.5" stroke-linecap="round" fill="none" />
      <svg:circle cx="48" cy="19.5" r="3.4" fill="#18181B" />
      <svg:path d="M45 22.5H51" stroke="#F4F4F5" stroke-width="2" stroke-linecap="round" />
    </svg:g>
    <!-- Cuerpo y cinturón. -->
    <svg:path d="M50 56C47 37 55 28 66 28C77 28 83 37 81 56Z" fill="url(#santa-coat)" />
    <svg:path d="M65 30V54" stroke="#F4F4F5" stroke-width="3" />
    <svg:rect x="50.5" y="44" width="30" height="4.4" fill="#18181B" />
    <svg:rect x="62" y="43.3" width="6" height="5.8" rx="0.8" fill="none" stroke="url(#santa-gold)" stroke-width="1.4" />
    <!-- Brazo de las riendas. -->
    <svg:path d="M75 36C83 38 89 42 94 44" stroke="#C81E28" stroke-width="6" stroke-linecap="round" fill="none" />
    <svg:circle cx="90" cy="42.6" r="3.3" fill="#F4F4F5" />
    <svg:circle cx="96" cy="45" r="3.1" fill="#18181B" />
    <!-- Cara, barba y bigote. -->
    <svg:circle cx="68.5" cy="20" r="7.2" fill="#F2C4A0" />
    <svg:path d="M60.5 21C60 30 64 37.5 69.5 37.5C75.5 37.5 78 30 75.8 21C73 25 64 25.5 60.5 21Z" fill="#F4F4F5" />
    <svg:path d="M62 29C63 32 65 34 67 35M71 35C73 33 74.5 31 75 28" stroke="#D4D4D8" stroke-width="0.9" stroke-linecap="round" fill="none" />
    <svg:path d="M66 23.2C67.5 21.6 70 21.6 71 23C72 21.6 74.6 21.6 76 23.4C74 25.4 71.6 25 71 24C70 25.2 67.4 25.4 66 23.2Z" fill="#FFFFFF" />
    <svg:circle cx="73.6" cy="20.2" r="1.8" fill="#F59E9E" opacity="0.75" />
    <svg:circle cx="74.6" cy="22.2" r="1.3" fill="#E58A7A" />
    <svg:path d="M69.2 17.4Q70.6 16.2 72 17.4" stroke="#111111" stroke-width="1" stroke-linecap="round" fill="none" />
    <svg:path d="M68.6 14.8Q70.6 13.6 72.6 14.6" stroke="#F4F4F5" stroke-width="1.1" stroke-linecap="round" fill="none" />
    <!-- Gorro con su borla. -->
    <svg:path d="M61 16C62 5 73 3 78 15Z" fill="url(#santa-coat)" />
    <svg:path d="M66 8C60 2 51 3 47 9" stroke="#C81E28" stroke-width="4.4" stroke-linecap="round" fill="none" />
    <svg:circle cx="46.5" cy="9.8" r="3.6" fill="#F4F4F5" />
    <svg:rect x="59" y="13.4" width="20" height="5" rx="2.5" fill="#F4F4F5" />
  `,
})
export class SantaFigure {
  protected readonly wave = WAVE
}
