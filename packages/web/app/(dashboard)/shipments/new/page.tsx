import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getUserOrg } from '@/lib/auth/org'
import { NewRequestForm } from './new-request-form'

export const metadata: Metadata = { title: 'Nueva solicitud de carga' }

export default async function NewShipmentPage() {
  const { user, org } = await getUserOrg()
  if (!user || !org) redirect('/login')
  if (org.type === 'carrier') redirect('/marketplace')

  return (
    <div className="p-6">
      <h1 className="mb-1 text-2xl font-bold text-foreground">Nueva solicitud de carga</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        Publica tu carga en el marketplace y recibe ofertas de transportistas verificados.
      </p>
      <NewRequestForm orgId={org.id} />
    </div>
  )
}
