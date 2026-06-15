import { redirect } from 'next/navigation'
import Link from 'next/link'
import { getUserOrg } from '@/lib/auth/org'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Sidebar } from '@/components/sidebar'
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

  return (
    <div className="flex min-h-screen">
      <Sidebar org={org} user={user} orgType={orgType} orgTypeLabel={ORG_TYPE_LABELS[orgType]} />
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  )
}
