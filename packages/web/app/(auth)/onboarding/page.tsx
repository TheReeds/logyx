import type { Metadata } from 'next'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { CompleteOrgForm } from './complete-org-form'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { MailCheck, Loader2, CheckCircle2 } from 'lucide-react'

export const metadata: Metadata = { title: 'Configurando tu cuenta' }

const ORG_TYPE_LABELS = {
  pyme: 'Empresa (PYME)',
  carrier: 'Transportista',
  operator: 'Operador Logístico',
} as const

export default async function OnboardingPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted px-4">
        <div className="w-full max-w-sm text-center">
          <MailCheck className="mx-auto mb-6 h-12 w-12 text-primary" />
          <h1 className="text-2xl font-bold text-foreground">¡Cuenta creada!</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Revisa tu correo para confirmar tu cuenta y empieza a usar LOGYX.
          </p>
          <Link
            href="/login"
            className="mt-6 inline-block text-sm font-medium text-primary hover:underline"
          >
            Ir a iniciar sesión
          </Link>
        </div>
      </div>
    )
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, organization_id')
    .eq('id', user.id)
    .single()

  const { data: org } = profile
    ? await supabase
        .from('organizations')
        .select('id, name, type, ruc')
        .eq('id', profile.organization_id)
        .single()
    : { data: null }

  if (!profile || !org) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted px-4">
        <div className="w-full max-w-sm text-center">
          <Loader2 className="mx-auto mb-6 h-12 w-12 animate-spin text-primary" />
          <h1 className="text-2xl font-bold text-foreground">Configurando tu cuenta…</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Estamos preparando tu organización. Actualiza la página en unos segundos.
          </p>
        </div>
      </div>
    )
  }

  const needsOrgData = org.ruc.startsWith('99') || org.ruc === '00000000000'

  if (needsOrgData) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted px-4">
        <div className="w-full max-w-sm">
          <div className="mb-6 text-center">
            <h1 className="text-2xl font-bold text-foreground">¡Bienvenido, {profile.full_name}!</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Completa los datos de tu empresa para empezar.
            </p>
          </div>
          <Card>
            <CardContent className="pt-6">
              <CompleteOrgForm orgId={org.id} initialName={org.name} initialType={org.type} />
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted px-4">
      <div className="w-full max-w-sm text-center">
        <CheckCircle2 className="mx-auto mb-6 h-12 w-12 text-green-500" />
        <h1 className="text-2xl font-bold text-foreground">Todo listo</h1>
        <Card className="mt-4 text-left">
          <CardContent className="pt-6">
            <p className="font-semibold text-foreground">{org.name}</p>
            <p className="mt-1 text-sm text-muted-foreground">{ORG_TYPE_LABELS[org.type]}</p>
            <p className="text-sm text-muted-foreground">RUC {org.ruc}</p>
          </CardContent>
        </Card>
        <Link href="/shipments" className="mt-6 inline-block w-full">
          <Button className="w-full">Ir al panel</Button>
        </Link>
      </div>
    </div>
  )
}
