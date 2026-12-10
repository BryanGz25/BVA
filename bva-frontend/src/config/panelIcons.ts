import {
  Activity, Bot, Building2, CalendarDays, ClipboardList, CreditCard, FileCheck2, FileText, FolderOpen, Gauge, Headset,
  House, Inbox, KeyRound, LayoutDashboard, LifeBuoy, Lock, Mail, Megaphone, MessageCircle, NotebookPen, Package,
  Palette, PartyPopper, PiggyBank, Puzzle, Receipt, ScrollText, Settings, Share2, ShieldCheck, ShoppingBag, Truck, UserCog,
  UserMinus, Users, Wallet, type LucideIcon,
} from 'lucide-react'

/**
 * Ícono de cada sección de los paneles (súper admin y empresa), por su identificador. Es solo una
 * ayuda visual: el nombre de la sección siempre va al lado. Una sección sin ícono se muestra igual.
 */
export const PANEL_ICONS: Partial<Record<string, LucideIcon>> = {
  // Súper administrador.
  overview: LayoutDashboard,
  tenants: Building2,
  requests: Inbox,
  support: Headset,
  mail: Mail,
  clients: ClipboardList,
  deletions: UserMinus,
  subscriptions: Receipt,
  payments: CreditCard,
  income: PiggyBank,
  finance: Wallet,
  invoices: FileText,
  agentSales: ShoppingBag,
  agentRuns: Bot,
  campaigns: Megaphone,
  notes: NotebookPen,
  consents: FileCheck2,
  legal: ScrollText,
  audit: Activity,
  security: ShieldCheck,
  team: UserCog,
  system: Gauge,
  settings: Settings,
  decor: PartyPopper,
  // Panel de la empresa.
  inicio: House,
  solicitudes: Inbox,
  whatsapp: MessageCircle,
  clientes: Users,
  agenda: CalendarDays,
  reservas: KeyRound,
  ventas: Package,
  cobros: Wallet,
  logistica: Truck,
  redes: Share2,
  plan: Receipt,
  archivos: FolderOpen,
  modulos: Puzzle,
  agentes: Bot,
  soporte: LifeBuoy,
  equipo: Users,
  marca: Palette,
  perfil: UserCog,
  privacidad: Lock,
}
