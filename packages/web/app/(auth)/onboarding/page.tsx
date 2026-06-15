import type { Metadata } from 'next'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { CompleteOrgForm } from './complete-org-form'

export const metadata: Metadata = { title: 'Configurando tu cuenta' }

const ORG_TYPE_LABELS = {
  pyme: 'Empresa (PYME)',
  carrier: 'Transportista',
  operator: 'Operador Logístico',
} as const

export default async function OnboardingPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Sin sesión: el registro por email requiere confirmación
  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
        <div className="w-full max-w-sm text-center">
          <div className="mb-6 text-5xl">📬</div>
          <h1 className="text-2xl font-bold text-gray-900">¡Cuenta creada!</h1>
          <p className="mt-2 text-sm text-gray-500">
            Revisa tu correo para confirmar tu cuenta y empieza a usar LOGYX.
          </p>
          <Link
            href="/login"
            className="mt-6 inline-block text-sm font-medium text-brand-600 hover:underline"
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

  // El trigger handle_new_user aún no corrió o falló: estado transitorio
  if (!profile || !org) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
        <div className="w-full max-w-sm text-center">
          <div className="mb-6 text-5xl">⏳</div>
          <h1 className="text-2xl font-bold text-gray-900">Configurando tu cuenta…</h1>
          <p className="mt-2 text-sm text-gray-500">
            Estamos preparando tu organización. Actualiza la página en unos segundos.
          </p>
        </div>
      </div>
    )
  }

  // Signup vía OAuth: la org se creó con datos placeholder (RUC '99…')
  const needsOrgData = org.ruc.startsWith('99') || org.ruc === '00000000000'

  if (needsOrgData) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
        <div className="w-full max-w-sm">
          <div className="mb-6 text-center">
            <h1 className="text-2xl font-bold text-gray-900">¡Bienvenido, {profile.full_name}!</h1>
            <p className="mt-2 text-sm text-gray-500">
              Completa los datos de tu empresa para empezar.
            </p>
          </div>
          <CompleteOrgForm orgId={org.id} initialName={org.name} initialType={org.type} />
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm text-center">
        <div className="mb-6 text-5xl">✅</div>
        <h1 className="text-2xl font-bold text-gray-900">Todo listo</h1>
        <div className="mt-4 rounded-lg border border-gray-200 bg-white p-4 text-left text-sm">
          <p className="font-semibold text-gray-900">{org.name}</p>
          <p className="mt-1 text-gray-500">{ORG_TYPE_LABELS[org.type]}</p>
          <p className="text-gray-500">RUC {org.ruc}</p>
        </div>
        <Link
          href="/shipments"
          className="mt-6 inline-block w-full rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
        >
          Ir al panel
        </Link>
      </div>
    </div>
  )
}
