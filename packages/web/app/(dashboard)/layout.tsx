import { redirect } from 'next/navigation'
import { getUserOrg } from '@/lib/auth/org'
import { Sidebar } from '@/components/sidebar'
import { Header } from '@/components/header'
import type { OrganizationType } from '@logyx/shared/types/domain'

const ORG_TYPE_LABELS: Record<OrganizationType, string> = {
  pyme: 'PYME',
  carrier: 'Transportista',
  operator: 'Operador',
}

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, org } = await getUserOrg()

  if (!user) redirect('/login')

  if (org && (org.ruc.startsWith('99') || org.ruc === '00000000000')) redirect('/onboarding')

  const orgType: OrganizationType = org?.type ?? 'pyme'
  const orgId = org?.id ?? null

  return (
    <div className="flex h-screen overflow-hidden bg-muted/30">
      <Sidebar org={org} orgType={orgType} orgTypeLabel={ORG_TYPE_LABELS[orgType]} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header orgId={orgId} />
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  )
}
