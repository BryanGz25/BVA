import { Route, Routes } from 'react-router-dom'
import PublicLayout from '../components/layout/PublicLayout'
import { PATHS } from './paths'
import { lazyWithRetry } from './lazyWithRetry'

// Cada página se descarga solo cuando se visita: la portada no carga el código de las demás.
const HomePage = lazyWithRetry(() => import('../pages/HomePage'))
const ServicesPage = lazyWithRetry(() => import('../pages/ServicesPage'))
const BlankPreviewPage = lazyWithRetry(() => import('../pages/BlankPreviewPage'))
const ModularPlanPage = lazyWithRetry(() => import('../pages/ModularPlanPage'))
const CustomIdeaPage = lazyWithRetry(() => import('../pages/CustomIdeaPage'))
const GalleryPage = lazyWithRetry(() => import('../pages/GalleryPage'))
const AgentsPage = lazyWithRetry(() => import('../pages/AgentsPage'))
const PlatformPage =lazyWithRetry(() => import('../pages/PlatformPage'))
const ContactPage = lazyWithRetry(() => import('../pages/ContactPage'))
const LoginPage = lazyWithRetry(() => import('../pages/LoginPage'))
const RegisterPage = lazyWithRetry(() => import('../pages/RegisterPage'))
const ForgotPasswordPage = lazyWithRetry(() => import('../pages/ForgotPasswordPage'))
const ResetPasswordPage = lazyWithRetry(() => import('../pages/ResetPasswordPage'))
const AdminPage = lazyWithRetry(() => import('../pages/AdminPage'))
const ClientPage = lazyWithRetry(() => import('../pages/ClientPage'))
const PanelPage = lazyWithRetry(() => import('../pages/PanelPage'))
const PrivacyPage = lazyWithRetry(() => import('../pages/PrivacyPage'))
const TermsPage = lazyWithRetry(() => import('../pages/TermsPage'))
const CookiesPage = lazyWithRetry(() => import('../pages/CookiesPage'))
const TrackingPage = lazyWithRetry(() => import('../pages/TrackingPage'))
const TenantSitePage = lazyWithRetry(() => import('../pages/TenantSitePage'))
const NotFoundPage = lazyWithRetry(() => import('../pages/NotFoundPage'))

export default function AppRouter() {
  return (
    <Routes>
      {/* Página de una empresa cliente: va sin el encabezado ni el pie de BVA. */}
      <Route path={PATHS.tenantSite} element={<TenantSitePage />} />
      <Route element={<PublicLayout />}>
        <Route path={PATHS.home} element={<HomePage />} />
        <Route path={PATHS.services} element={<ServicesPage />} />
        <Route path={PATHS.blankPreview} element={<BlankPreviewPage />} />
        <Route path={PATHS.modularPlan} element={<ModularPlanPage />} />
        <Route path={PATHS.customIdea} element={<CustomIdeaPage />} />
        <Route path={PATHS.gallery} element={<GalleryPage />} />
        <Route path={PATHS.agents} element={<AgentsPage />} />
        <Route path={PATHS.platform} element={<PlatformPage />} />
        <Route path={PATHS.contact} element={<ContactPage />} />
        <Route path={PATHS.login} element={<LoginPage />} />
        <Route path={PATHS.register} element={<RegisterPage />} />
        <Route path={PATHS.forgotPassword} element={<ForgotPasswordPage />} />
        <Route path={PATHS.resetPassword} element={<ResetPasswordPage />} />
        <Route path={PATHS.admin} element={<AdminPage />} />
        <Route path={PATHS.client} element={<ClientPage />} />
        <Route path={PATHS.panel} element={<PanelPage />} />
        <Route path={PATHS.privacy} element={<PrivacyPage />} />
        <Route path={PATHS.terms} element={<TermsPage />} />
        <Route path={PATHS.cookies} element={<CookiesPage />} />
        <Route path={PATHS.tracking} element={<TrackingPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
