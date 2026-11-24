/**
 * Carga de página: esqueleto con la forma típica (título + tarjetas) para que el contenido no "salte".
 * `fullScreen` (arranque de la app) centra un indicador; `page` añade el contenedor y márgenes.
 */
export default function PageLoader({ fullScreen = false, page = false }: { fullScreen?: boolean; page?: boolean }) {
  if (fullScreen) {
    return (
      <div role="status" className="grid min-h-screen place-items-center bg-ink">
        <span className="size-9 animate-spin-slow rounded-full border-[3px] border-line-dark border-t-blue" aria-hidden="true" />
        <span className="sr-only">Cargando</span>
      </div>
    )
  }
  return (
    <div
      role="status"
      className={`flex min-h-[60vh] flex-col gap-4 py-24 animate-fade-in bg-white shadow-[0_0_0_100vmax_var(--color-white)] [clip-path:inset(0_-100vmax)] ${page ? 'page-container' : ''}`}
    >
      <span className="sr-only">Cargando</span>
      <div className="skeleton h-3.5 w-30" aria-hidden="true" />
      <div className="skeleton h-11 w-[min(60%,520px)]" aria-hidden="true" />
      <div className="skeleton h-5 w-[min(45%,420px)]" aria-hidden="true" />
      <div className="mt-6 grid grid-cols-3 gap-6 max-[760px]:grid-cols-1" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <div key={i} className="skeleton h-40" />
        ))}
      </div>
    </div>
  )
}
