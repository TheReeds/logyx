'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard,
  Package,
  Store,
  DollarSign,
  FileText,
  Star,
  Truck,
  Radar,
  CornerDownLeft,
  LogOut,
  MessageSquare,
  type LucideIcon,
} from 'lucide-react'
import type { OrganizationType } from '@logyx/shared/types/domain'

interface NavItem {
  href: string
  label: string
  icon: LucideIcon
}

const ALL_NAV_ITEMS: Record<string, NavItem> = {
  dashboard: { href: '/dashboard', label: 'Inicio', icon: LayoutDashboard },
  shipments: { href: '/shipments', label: 'Envíos', icon: Package },
  marketplace: { href: '/marketplace', label: 'Marketplace', icon: Store },
  costs: { href: '/costs', label: 'Cotizador', icon: DollarSign },
  messages: { href: '/messages', label: 'Mensajes', icon: MessageSquare },
  documents: { href: '/documents', label: 'Documentos', icon: FileText },
  reputation: { href: '/reputation', label: 'Reputación', icon: Star },
  fleet: { href: '/fleet', label: 'Mi flota', icon: Truck },
  returns: { href: '/returns', label: 'Retornos', icon: CornerDownLeft },
  operator: { href: '/operator', label: 'Operaciones', icon: Radar },
}

const NAV_BY_ORG_TYPE: Record<OrganizationType, NavItem[]> = {
  pyme: [ALL_NAV_ITEMS.dashboard!, ALL_NAV_ITEMS.shipments!, ALL_NAV_ITEMS.marketplace!, ALL_NAV_ITEMS.messages!, ALL_NAV_ITEMS.costs!, ALL_NAV_ITEMS.documents!, ALL_NAV_ITEMS.reputation!],
  carrier: [ALL_NAV_ITEMS.dashboard!, ALL_NAV_ITEMS.marketplace!, ALL_NAV_ITEMS.returns!, ALL_NAV_ITEMS.shipments!, ALL_NAV_ITEMS.messages!, ALL_NAV_ITEMS.fleet!, ALL_NAV_ITEMS.documents!, ALL_NAV_ITEMS.reputation!],
  operator: [ALL_NAV_ITEMS.dashboard!, ALL_NAV_ITEMS.operator!, ALL_NAV_ITEMS.marketplace!, ALL_NAV_ITEMS.shipments!, ALL_NAV_ITEMS.messages!, ALL_NAV_ITEMS.reputation!],
}

export function Sidebar({
  org,
  orgType,
  orgTypeLabel,
}: {
  org: { name: string; id: string } | null
  orgType: OrganizationType
  orgTypeLabel: string
}) {
  const pathname = usePathname()
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [unread, setUnread] = useState(0)
  const navItems = NAV_BY_ORG_TYPE[orgType]

  useEffect(() => {
    if (!org?.id) return
    const supabase = createClient()
    supabase
      .from('messages')
      .select('id', { count: 'exact', head: true })
      .or(`carrier_org_id.eq.${org.id},sender_org_id.eq.${org.id}`)
      .eq('read', false)
      .then(({ count }) => setUnread(count ?? 0))
  }, [org?.id])

  async function handleSignOut() {
    setLoading(true)
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <aside className="hidden w-56 flex-shrink-0 border-r border-slate-800 bg-[#0B1528] lg:flex lg:flex-col">
      {/* Brand logo section */}
      <div className="flex h-16 items-center justify-center px-4 border-b border-slate-800 bg-[#080E1C]">
        <div className="logyx-brand-container">
          {/* Atrás de este algo: Background corporate card element with line and telemetry grid */}
          <div className="logyx-brand-backdrop">
            <div className="logyx-brand-backdrop-grid" />
            <div className="logyx-brand-backdrop-line" />
          </div>

          {/* Logo text: LO (white/slate) and GYX (gradient blue) */}
          <div className="logyx-brand-text">
            <span className="logyx-brand-lo">LO</span>
            <span className="logyx-brand-gyx">GYX</span>
            <span className="logyx-brand-dot animate-pulse" />
          </div>
        </div>
      </div>

      {/* Nav items list */}
      <nav className="flex-1 space-y-1.5 px-2 py-4">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2 text-sm transition-all duration-150',
                isActive
                  ? 'bg-primary/20 font-bold text-white border-l-2 border-primary rounded-r-lg rounded-l-none'
                  : 'text-slate-400 hover:bg-slate-800/40 hover:text-white rounded-lg',
              )}
            >
              <Icon className={cn("h-4 w-4", isActive ? "text-primary" : "text-slate-400")} />
              <span className="flex-1">{item.label}</span>
              {item.href === '/messages' && unread > 0 && (
                <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-black text-destructive-foreground">
                  {unread > 99 ? '99+' : unread}
                </span>
              )}
            </Link>
          )
        })}
      </nav>

      {/* Bottom profile / logout section */}
      <div className="mt-auto border-t border-slate-800 p-4 bg-[#080E1C]/80">
        {org && (
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-800 border border-slate-700 text-xs font-black text-slate-200">
              {org.name.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-slate-100" title={org.name}>
                {org.name}
              </p>
              <p className="text-[9px] font-black uppercase tracking-wider text-slate-500">
                {orgTypeLabel}
              </p>
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={handleSignOut}
          disabled={loading}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-400 hover:bg-slate-800/50 hover:text-red-400 transition-colors"
        >
          <LogOut className="h-4 w-4" />
          <span className="font-semibold text-xs">{loading ? 'Cerrando sesión…' : 'Cerrar sesión'}</span>
        </button>
      </div>
    </aside>
  )
}
