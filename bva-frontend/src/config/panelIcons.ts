import {
  LucideActivity, LucideBot, LucideBuilding2, LucideCalendarDays, LucideClipboardList, LucideCreditCard, LucideFileCheck2,
  LucideFileText, LucideFolderOpen, LucideGauge, LucideHeadset, LucideHouse, LucideInbox, LucideKeyRound, LucideLayoutDashboard,
  LucideLifeBuoy, LucideLock, LucideMail, LucideMegaphone, LucideMessageCircle, LucideNotebookPen, LucidePackage, LucidePalette,
  LucidePartyPopper, LucidePiggyBank, LucidePuzzle, LucideReceipt, LucideScrollText, LucideSettings, LucideShare2, LucideShieldCheck,
  LucideShoppingBag, LucideTruck, LucideUserCog, LucideUserMinus, LucideUsers, LucideWallet, type LucideIcon,
} from '@lucide/angular'

/**
 * Ícono de cada sección de los paneles (súper admin y empresa), por su identificador. Es solo una
 * ayuda visual: el nombre de la sección siempre va al lado. Una sección sin ícono se muestra igual.
 */
export const PANEL_ICONS: Partial<Record<string, LucideIcon>> = {
  // Súper administrador.
  overview: LucideLayoutDashboard,
  tenants: LucideBuilding2,
  requests: LucideInbox,
  support: LucideHeadset,
  mail: LucideMail,
  clients: LucideClipboardList,
  deletions: LucideUserMinus,
  subscriptions: LucideReceipt,
  payments: LucideCreditCard,
  income: LucidePiggyBank,
  finance: LucideWallet,
  invoices: LucideFileText,
  agentSales: LucideShoppingBag,
  agentRuns: LucideBot,
  campaigns: LucideMegaphone,
  notes: LucideNotebookPen,
  consents: LucideFileCheck2,
  legal: LucideScrollText,
  audit: LucideActivity,
  security: LucideShieldCheck,
  team: LucideUserCog,
  system: LucideGauge,
  settings: LucideSettings,
  decor: LucidePartyPopper,
  // Panel de la empresa.
  inicio: LucideHouse,
  solicitudes: LucideInbox,
  whatsapp: LucideMessageCircle,
  clientes: LucideUsers,
  agenda: LucideCalendarDays,
  reservas: LucideKeyRound,
  ventas: LucidePackage,
  cobros: LucideWallet,
  logistica: LucideTruck,
  redes: LucideShare2,
  plan: LucideReceipt,
  archivos: LucideFolderOpen,
  modulos: LucidePuzzle,
  agentes: LucideBot,
  soporte: LucideLifeBuoy,
  equipo: LucideUsers,
  marca: LucidePalette,
  perfil: LucideUserCog,
  privacidad: LucideLock,
}
