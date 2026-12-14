import { ElementRef, afterRenderEffect, inject } from '@angular/core'

/**
 * Pone en cada celda de la tabla el nombre de su columna (`data-label`). En pantallas angostas la
 * tabla se muestra como tarjetas y ese nombre va antes de cada dato. Se vuelve a aplicar cuando
 * cambian los encabezados o las filas visibles. Se llama en un contexto de inyección.
 */
export function useCellLabels(head: () => readonly string[], rows: () => unknown) {
  const host = inject<ElementRef<HTMLElement>>(ElementRef)
  afterRenderEffect(() => {
    rows()
    const labels = head()
    for (const row of host.nativeElement.querySelectorAll('tbody > tr')) {
      row.querySelectorAll(':scope > td').forEach((cell, i) => cell.setAttribute('data-label', labels[i] ?? ''))
    }
  })
}
