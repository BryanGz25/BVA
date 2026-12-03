/** Fechas del panel de super administrador. */
export const formatDay = (iso: string) =>
  new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso))
