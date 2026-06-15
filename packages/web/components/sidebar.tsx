'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  LayoutDashboard,
  Package,
  Store,
  DollarSign,
  FileText,
  Star,
  LogOut,
  type LucideIcon,
} from 'lucide-react'
import type { OrganizationType } from '@logyx/shared/types/domain'

interface NavItem {
  href: string
  label: string
  icon: LucideIcon
}

const ALL_NAV_ITEMS: Record<string, NavItem> = {
  dashboard:   { href: '/dashboard',   label: 'Inicio',      icon: LayoutDashboard },
  shipments:   { href: '/shipments',   label: 'Envíos',      icon: Package },
  marketplace: { href: '/marketplace', label: 'Marketplace', icon: Store },
  costs:       { href: '/costs',       label: 'Cotizador',   icon: DollarSign },
  documents:   { href: '/documents',   label: 'Documentos',  icon: FileText },
  reputation:  { href: '/reputation',  label: 'Reputación',  icon: Star },
}

const NAV_BY_ORG_TYPE: Record<OrganizationType, NavItem[]> = {
  pyme:     [ALL_NAV_ITEMS.dashboard!, ALL_NAV_ITEMS.shipments!, ALL_NAV_ITEMS.marketplace!, ALL_NAV_ITEMS.costs!, ALL_NAV_ITEMS.documents!, ALL_NAV_ITEMS.reputation!],
  carrier:  [ALL_NAV_ITEMS.dashboard!, ALL_NAV_ITEMS.marketplace!, ALL_NAV_ITEMS.shipments!, ALL_NAV_ITEMS.documents!, ALL_NAV_ITEMS.reputation!],
  operator: [ALL_NAV_ITEMS.dashboard!, ALL_NAV_ITEMS.marketplace!, ALL_NAV_ITEMS.shipments!, ALL_NAV_ITEMS.costs!, ALL_NAV_ITEMS.documents!, ALL_NAV_ITEMS.reputation!],
}

export function Sidebar({
  org,
  user,
  orgType,
  orgTypeLabel,
}: {
  org: { name: string } | null
  user: { email?: string | null }
  orgType: OrganizationType
  orgTypeLabel: string
}) {
  const pathname = usePathname()
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const navItems = NAV_BY_ORG_TYPE[orgType]

  async function handleSignOut() {
    setLoading(true)
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <aside className="hidden w-56 flex-shrink-0 border-r bg-card lg:flex lg:flex-col">
      <div className="flex h-14 items-center border-b px-4">
        <span className="text-xl font-bold text-primary">LOGYX</span>
      </div>

      <nav className="flex-1 space-y-1 px-2 py-4">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                isActive
                  ? 'bg-primary/10 font-semibold text-primary'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          )
        })}
      </nav>

      <Separator />

      <div className="space-y-2 p-4">
        {org && (
          <div>
            <p className="truncate text-sm font-medium text-foreground">{org.name}</p>
            <Badge variant="secondary" className="mt-0.5 text-[10px] uppercase tracking-wide">
              {orgTypeLabel}
            </Badge>
          </div>
        )}
        <p className="truncate text-xs text-muted-foreground">{user.email}</p>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleSignOut}
          disabled={loading}
          className="w-full justify-start text-muted-foreground"
        >
          <LogOut className="h-4 w-4" />
          {loading ? 'Cerrando sesión…' : 'Cerrar sesión'}
        </Button>
      </div>
    </aside>
  )
}
