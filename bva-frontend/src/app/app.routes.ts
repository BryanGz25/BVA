import { Routes } from '@angular/router'
import { PATHS } from '../routing/paths'
import { loadWithRetry } from '../routing/load-with-retry'

/** Angular escribe las rutas sin la barra inicial. */
const seg = (path: string) => path.replace(/^\//, '')

// Cada página se descarga solo cuando se visita: la portada no carga el código de las demás.
const page = (path: string, load: () => Promise<unknown>) => ({
  path: seg(path),
  loadComponent: () => loadWithRetry(load) as Promise<never>,
})

export const routes: Routes = [
  // Página de una empresa cliente: va sin el encabezado ni el pie de BVA.
  page(PATHS.tenantSite, () => import('../pages/tenant-site-page').then((m) => m.TenantSitePage)),
  {
    path: '',
    loadComponent: () => import('../components/layout/public-layout').then((m) => m.PublicLayout),
    children: [
      page(PATHS.home, () => import('../pages/home-page').then((m) => m.HomePage)),
      page(PATHS.services, () => import('../pages/services-page').then((m) => m.ServicesPage)),
      page(PATHS.blankPreview, () => import('../pages/blank-preview-page').then((m) => m.BlankPreviewPage)),
      page(PATHS.modularPlan, () => import('../pages/modular-plan-page').then((m) => m.ModularPlanPage)),
      page(PATHS.customIdea, () => import('../pages/custom-idea-page').then((m) => m.CustomIdeaPage)),
      page(PATHS.gallery, () => import('../pages/gallery-page').then((m) => m.GalleryPage)),
      page(PATHS.agents, () => import('../pages/agents-page').then((m) => m.AgentsPage)),
      page(PATHS.agentDemo, () => import('../pages/agent-demo-page').then((m) => m.AgentDemoPage)),
      page(PATHS.platform, () => import('../pages/platform-page').then((m) => m.PlatformPage)),
      page(PATHS.contact, () => import('../pages/contact-page').then((m) => m.ContactPage)),
      page(PATHS.login, () => import('../pages/login-page').then((m) => m.LoginPage)),
      page(PATHS.register, () => import('../pages/register-page').then((m) => m.RegisterPage)),
      page(PATHS.forgotPassword, () => import('../pages/forgot-password-page').then((m) => m.ForgotPasswordPage)),
      page(PATHS.resetPassword, () => import('../pages/reset-password-page').then((m) => m.ResetPasswordPage)),
      // /admin y sus secciones (/admin/empresas, /admin/pagos…) usan la misma ruta: el panel no se vuelve a montar al cambiar.
      {
        matcher: (segments) => (segments[0]?.path === seg(PATHS.admin) ? { consumed: segments } : null),
        loadComponent: () => loadWithRetry(() => import('../pages/admin-page').then((m) => m.AdminPage)) as Promise<never>,
      },
      // Dirección anterior del panel de la empresa: redirige a /panel.
      { path: seg(PATHS.client), redirectTo: seg(PATHS.panel), pathMatch: 'full' },
      page(PATHS.panel, () => import('../pages/panel-page').then((m) => m.PanelPage)),
      page(PATHS.privacy, () => import('../pages/privacy-page').then((m) => m.PrivacyPage)),
      page(PATHS.terms, () => import('../pages/terms-page').then((m) => m.TermsPage)),
      page(PATHS.cookies, () => import('../pages/cookies-page').then((m) => m.CookiesPage)),
      page(PATHS.tracking, () => import('../pages/tracking-page').then((m) => m.TrackingPage)),
      page('**', () => import('../pages/not-found-page').then((m) => m.NotFoundPage)),
    ],
  },
]
