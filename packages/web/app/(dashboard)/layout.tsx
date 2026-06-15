import { redirect } from 'next/navigation'
import Link from 'next/link'
import { getUserOrg } from '@/lib/auth/org'
import { SignOutButton } from '@/components/auth/sign-out-button'
import type { OrganizationType } from '@logyx/shared/types/domain'

type NavItem = { href: string; label: string; icon: string }

const NAV_ITEMS: Record<string, NavItem> = {
  dashboard:   { href: '/dashboard',   label: 'Inicio',      icon: '📊' },
  shipments:   { href: '/shipments',   label: 'Envíos',      icon: '📦' },
  marketplace: { href: '/marketplace', label: 'Marketplace', icon: '🏪' },
  costs:       { href: '/costs',       label: 'Cotizador',   icon: '💰' },
  documents:   { href: '/documents',   label: 'Documentos',  icon: '📄' },
  reputation:  { href: '/reputation',  label: 'Reputación',  icon: '⭐' },
}

// Navegación por tipo de organización: la PYME parte de sus envíos,
// el transportista parte del marketplace donde encuentra carga
const NAV_BY_ORG_TYPE: Record<OrganizationType, NavItem[]> = {
  pyme:     [NAV_ITEMS['dashboard']!, NAV_ITEMS['shipments']!, NAV_ITEMS['marketplace']!, NAV_ITEMS['costs']!, NAV_ITEMS['documents']!, NAV_ITEMS['reputation']!],
  carrier:  [NAV_ITEMS['dashboard']!, NAV_ITEMS['marketplace']!, NAV_ITEMS['shipments']!, NAV_ITEMS['documents']!, NAV_ITEMS['reputation']!],
  operator: [NAV_ITEMS['dashboard']!, NAV_ITEMS['marketplace']!, NAV_ITEMS['shipments']!, NAV_ITEMS['costs']!, NAV_ITEMS['documents']!, NAV_ITEMS['reputation']!],
}

const ORG_TYPE_LABELS: Record<OrganizationType, string> = {
  pyme: 'PYME',
  carrier: 'Transportista',
  operator: 'Operador',
}

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, org } = await getUserOrg()

  if (!user) redirect('/login')

  // Org con datos placeholder (signup OAuth sin completar): forzar onboarding
  if (org && (org.ruc.startsWith('99') || org.ruc === '00000000000')) redirect('/onboarding')

  const orgType: OrganizationType = org?.type ?? 'pyme'
  const navItems = NAV_BY_ORG_TYPE[orgType]

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-56 flex-shrink-0 border-r border-gray-200 bg-white lg:flex lg:flex-col">
        <div className="flex h-14 items-center border-b border-gray-200 px-4">
          <span className="text-xl font-bold text-brand-600">LOGYX</span>
        </div>
        <nav className="flex-1 space-y-1 px-2 py-4">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-gray-900"
            >
              <span>{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="space-y-2 border-t border-gray-200 p-4">
          {org && (
            <div>
              <p className="truncate text-sm font-medium text-gray-700">{org.name}</p>
              <span className="mt-0.5 inline-block rounded bg-brand-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-700">
                {ORG_TYPE_LABELS[orgType]}
              </span>
            </div>
          )}
          <p className="truncate text-xs text-gray-400">{user.email}</p>
          <SignOutButton />
        </div>
      </aside>
      <main className="flex-1 overflow-y-auto bg-gray-50">
        {children}
      </main>
    </div>
  )
}
