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
    <div className="p-8 space-y-6 w-full">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-foreground">Nueva solicitud de carga</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Publica tu carga en el marketplace y recibe ofertas de transportistas verificados.
        </p>
      </div>
      <NewRequestForm orgId={org.id} />
    </div>
  )
}
