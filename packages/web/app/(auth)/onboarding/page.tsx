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
      <div className="relative flex min-h-screen items-center justify-center bg-[#070C18] px-4 overflow-hidden py-10">
        {/* Premium ambient glows */}
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-indigo-500/5 rounded-full blur-[140px] pointer-events-none" />
        <div className="absolute inset-0 opacity-[0.03] bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

        <div className="relative w-full max-w-[400px] text-center z-10">
          <div className="mb-6 flex justify-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-500 shadow-sm animate-bounce">
              <MailCheck className="h-7 w-7" />
            </div>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">¡Cuenta creada!</h1>
          <p className="mt-3 text-sm text-slate-400 leading-relaxed font-medium">
            Revisa tu correo electrónico para confirmar tu cuenta y empieza a usar LOGYX.
          </p>
          <Link
            href="/login"
            className="mt-6 inline-block text-xs font-bold text-primary hover:text-primary/80 uppercase tracking-wider bg-white/10 hover:bg-white/15 px-4 py-2 rounded-full border border-white/5 transition-all"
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
      <div className="relative flex min-h-screen items-center justify-center bg-[#070C18] px-4 overflow-hidden">
        {/* Premium ambient glows */}
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-indigo-500/5 rounded-full blur-[140px] pointer-events-none" />

        <div className="relative w-full max-w-[400px] text-center z-10">
          <Loader2 className="mx-auto mb-6 h-10 w-10 animate-spin text-primary" />
          <h1 className="text-xl font-bold text-white tracking-tight">Configurando tu cuenta…</h1>
          <p className="mt-2 text-xs text-slate-400">
            Estamos preparando tu organización. Actualiza la página en unos segundos.
          </p>
        </div>
      </div>
    )
  }

  const needsOrgData = org.ruc.startsWith('99') || org.ruc === '00000000000'

  if (needsOrgData) {
    return (
      <div className="relative flex min-h-screen items-center justify-center bg-[#070C18] px-4 overflow-hidden py-10">
        {/* Premium ambient glows */}
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-indigo-500/5 rounded-full blur-[140px] pointer-events-none" />
        <div className="absolute inset-0 opacity-[0.03] bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

        <div className="relative w-full max-w-[420px] z-10">
          <div className="mb-6 text-center">
            <h1 className="text-2xl font-bold text-white tracking-tight">¡Bienvenido, {profile.full_name}!</h1>
            <p className="mt-2 text-xs font-medium text-slate-400">
              Completa los datos de tu empresa para empezar.
            </p>
          </div>
          <Card className="border border-slate-200/80 bg-white shadow-[0_8px_30px_rgb(0,0,0,0.12)] rounded-2xl overflow-hidden p-1.5">
            <CardContent className="pt-6 px-6 pb-6">
              <CompleteOrgForm orgId={org.id} initialName={org.name} initialType={org.type} />
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#070C18] px-4 overflow-hidden">
      {/* Premium ambient glows */}
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-indigo-500/5 rounded-full blur-[140px] pointer-events-none" />

      <div className="relative w-full max-w-[400px] text-center z-10">
        <div className="mb-4 flex justify-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 shadow-sm">
            <CheckCircle2 className="h-7 w-7" />
          </div>
        </div>
        <h1 className="text-2xl font-bold text-white tracking-tight">¡Todo listo!</h1>
        <Card className="border border-slate-200/80 bg-white shadow-lg rounded-2xl overflow-hidden mt-4 text-left p-1">
          <CardContent className="pt-5 px-5 pb-5">
            <p className="text-sm font-bold text-slate-800 leading-none">{org.name}</p>
            <p className="mt-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">{ORG_TYPE_LABELS[org.type]}</p>
            <p className="text-xs font-medium text-slate-400 mt-0.5">RUC {org.ruc}</p>
          </CardContent>
        </Card>
        <Link href="/shipments" className="mt-6 inline-block w-full">
          <Button className="w-full h-10 font-semibold bg-primary hover:bg-primary/95 shadow-md rounded-lg text-white transition-all">
            Ir al panel principal
          </Button>
        </Link>
      </div>
    </div>
  )
}
