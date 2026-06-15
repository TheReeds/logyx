'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { GoogleButton, OrDivider } from '@/components/auth/google-button'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

type OrgType = 'pyme' | 'carrier' | 'operator'

const ORG_TYPE_LABELS: Record<OrgType, string> = {
  pyme: 'Empresa (PYME)',
  carrier: 'Transportista',
  operator: 'Operador Logístico',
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
    if (step === 'account') { setStep('org'); return }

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
      {step === 'account' ? (
        <>
          <div className="space-y-2">
            <Label htmlFor="fullName">Nombre completo</Label>
            <Input
              id="fullName"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Correo electrónico</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Contraseña</Label>
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        </>
      ) : (
        <>
          <div className="space-y-2">
            <Label>¿Cómo usarás LOGYX?</Label>
            <div className="space-y-2">
              {(Object.entries(ORG_TYPE_LABELS) as [OrgType, string][]).map(([value, label]) => (
                <label
                  key={value}
                  className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm transition-colors ${
                    orgType === value
                      ? 'border-primary bg-primary/5 text-primary'
                      : 'border-border hover:border-muted-foreground/30'
                  }`}
                >
                  <input
                    type="radio"
                    name="orgType"
                    value={value}
                    checked={orgType === value}
                    onChange={() => setOrgType(value)}
                    className="sr-only"
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="orgName">Nombre de la empresa</Label>
            <Input
              id="orgName"
              type="text"
              required
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ruc">RUC</Label>
            <Input
              id="ruc"
              type="text"
              pattern="[0-9]{11}"
              maxLength={11}
              required
              value={ruc}
              onChange={(e) => setRuc(e.target.value.replace(/\D/g, ''))}
            />
          </div>
        </>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Button type="submit" disabled={loading} className="w-full">
        {loading ? 'Creando cuenta…' : step === 'account' ? 'Continuar' : 'Crear cuenta'}
      </Button>

      {step === 'account' && (
        <>
          <OrDivider />
          <GoogleButton label="Registrarse con Google" />
        </>
      )}

      {step === 'account' && (
        <p className="text-center text-sm text-muted-foreground">
          ¿Ya tienes cuenta?{' '}
          <Link href="/login" className="font-medium text-primary hover:underline">
            Inicia sesión
          </Link>
        </p>
      )}
    </form>
  )
}
