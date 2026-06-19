'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { GoogleButton, OrDivider } from '@/components/auth/google-button'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

type OrgType = 'pyme' | 'carrier' | 'operator'

const ORG_TYPE_LABELS: Record<OrgType, string> = {
  pyme: 'Empresa (PYME)',
  carrier: 'Transportista',
  operator: 'Operador Logístico',
}

const ORG_TYPE_DESCS: Record<OrgType, string> = {
  pyme: 'Envía y gestiona cargas de tu negocio.',
  carrier: 'Ofrece transporte y acepta solicitudes.',
  operator: 'Coordina y gestiona flujos logísticos.',
}

export function RegisterForm() {
  const router = useRouter()
  const [step, setStep] = useState<'account' | 'org'>('account')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [orgName, setOrgName] = useState('')
  const [ruc, setRuc] = useState('')
  const [orgType, setOrgType] = useState<OrgType>('pyme')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (step === 'account') { 
      setStep('org')
      return 
    }

    setLoading(true)
    setError(null)

    const supabase = createClient()
    const { error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName, org_name: orgName, org_type: orgType, ruc },
      },
    })

    if (signUpError) {
      setError(signUpError.message)
      setLoading(false)
      return
    }

    router.push('/onboarding')
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Step Progress Dots */}
      <div className="flex items-center gap-2 mb-2 pb-1">
        <div className="flex-1">
          <div className={cn("h-1.5 rounded-full transition-all duration-300", step === 'account' ? "bg-primary" : "bg-emerald-500")} />
          <span className="block text-[9px] font-semibold text-slate-400 mt-1 uppercase tracking-wider">Cuenta</span>
        </div>
        <div className="flex-1">
          <div className={cn("h-1.5 rounded-full transition-all duration-300", step === 'org' ? "bg-primary" : "bg-slate-200")} />
          <span className="block text-[9px] font-semibold text-slate-400 mt-1 uppercase tracking-wider">Empresa</span>
        </div>
      </div>

      {step === 'account' ? (
        <>
          <div className="space-y-1.5">
            <Label htmlFor="fullName" className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
              Nombre completo
            </Label>
            <Input
              id="fullName"
              type="text"
              required
              placeholder="Juan Pérez"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="h-10 border border-slate-200 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-300 focus:bg-white focus:border-primary focus:ring-primary/20 transition-all duration-150 rounded-lg text-slate-800 placeholder-slate-400 font-medium"
            />
          </div>
          
          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
              Correo electrónico
            </Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              required
              placeholder="juan@empresa.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-10 border border-slate-200 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-300 focus:bg-white focus:border-primary focus:ring-primary/20 transition-all duration-150 rounded-lg text-slate-800 placeholder-slate-400 font-medium"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
              Contraseña
            </Label>
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              placeholder="Mínimo 8 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-10 border border-slate-200 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-300 focus:bg-white focus:border-primary focus:ring-primary/20 transition-all duration-150 rounded-lg text-slate-800 placeholder-slate-400 font-medium"
            />
          </div>
        </>
      ) : (
        <>
          <div className="space-y-1.5">
            <Label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
              ¿Cómo usarás LOGYX?
            </Label>
            <div className="space-y-2">
              {(Object.entries(ORG_TYPE_LABELS) as [OrgType, string][]).map(([value, label]) => (
                <label
                  key={value}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-all duration-200",
                    orgType === value
                      ? "border-primary bg-blue-50/20 text-primary ring-1 ring-primary"
                      : "border-slate-200 bg-white hover:bg-slate-50/50 hover:border-slate-300"
                  )}
                >
                  <input
                    type="radio"
                    name="orgType"
                    value={value}
                    checked={orgType === value}
                    onChange={() => setOrgType(value)}
                    className="sr-only"
                  />
                  <div className={cn(
                    "h-4 w-4 rounded-full border flex items-center justify-center shrink-0 transition-all",
                    orgType === value ? "border-primary text-primary" : "border-slate-300 text-transparent"
                  )}>
                    {orgType === value && <div className="h-2 w-2 rounded-full bg-primary" />}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className={cn("text-xs font-semibold leading-tight", orgType === value ? "text-slate-900" : "text-slate-700")}>
                      {label}
                    </span>
                    <span className="text-[10px] text-slate-400 mt-0.5 leading-none">
                      {ORG_TYPE_DESCS[value]}
                    </span>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="orgName" className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
              Nombre de la empresa
            </Label>
            <Input
              id="orgName"
              type="text"
              required
              placeholder="LOGYX S.A.C."
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              className="h-10 border border-slate-200 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-300 focus:bg-white focus:border-primary focus:ring-primary/20 transition-all duration-150 rounded-lg text-slate-800 placeholder-slate-400 font-medium"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ruc" className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
              RUC (11 dígitos)
            </Label>
            <Input
              id="ruc"
              type="text"
              pattern="[0-9]{11}"
              maxLength={11}
              required
              placeholder="10XXXXXXXXX"
              value={ruc}
              onChange={(e) => setRuc(e.target.value.replace(/\D/g, ''))}
              className="h-10 border border-slate-200 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-300 focus:bg-white focus:border-primary focus:ring-primary/20 transition-all duration-150 rounded-lg text-slate-800 placeholder-slate-400 font-medium"
            />
          </div>
        </>
      )}

      {error && (
        <p className="text-xs font-medium text-destructive mt-1 bg-destructive/5 border border-destructive/10 px-3 py-2 rounded-lg">
          {error}
        </p>
      )}

      <Button type="submit" disabled={loading} className="w-full h-10 font-semibold bg-primary hover:bg-primary/95 hover:shadow-md text-white rounded-lg transition-all duration-150 mt-2">
        {loading ? 'Creando cuenta…' : step === 'account' ? 'Continuar' : 'Crear cuenta'}
      </Button>

      {step === 'org' && (
        <button
          type="button"
          onClick={() => setStep('account')}
          className="w-full text-center text-xs font-semibold text-slate-400 hover:text-slate-600 transition-colors mt-2"
        >
          ← Regresar al paso anterior
        </button>
      )}

      {step === 'account' && (
        <>
          <div className="py-1">
            <OrDivider />
          </div>
          <GoogleButton label="Registrarse con Google" />
        </>
      )}

      {step === 'account' && (
        <p className="text-center text-xs text-slate-500 mt-4 pt-1 font-medium">
          ¿Ya tienes cuenta?{' '}
          <Link href="/login" className="font-semibold text-primary hover:text-primary/80 transition-colors">
            Inicia sesión
          </Link>
        </p>
      )}
    </form>
  )
}
