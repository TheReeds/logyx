'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { OrganizationType } from '@logyx/shared/types/domain'
import { cn } from '@/lib/utils'

const ORG_TYPE_LABELS: Record<OrganizationType, string> = {
  pyme: 'Empresa (PYME)',
  carrier: 'Transportista',
  operator: 'Operador Logístico',
}

const ORG_TYPE_DESCS: Record<OrganizationType, string> = {
  pyme: 'Envía y gestiona cargas de tu negocio.',
  carrier: 'Ofrece transporte y acepta solicitudes.',
  operator: 'Coordina y gestiona flujos logísticos.',
}

export function CompleteOrgForm({
  orgId,
  initialName,
  initialType,
}: {
  orgId: string
  initialName: string
  initialType: OrganizationType
}) {
  const router = useRouter()
  const [orgName, setOrgName] = useState(initialName === 'Mi Empresa' ? '' : initialName)
  const [orgType, setOrgType] = useState<OrganizationType>(initialType)
  const [ruc, setRuc] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const supabase = createClient()
    const { error: updateError } = await supabase
      .from('organizations')
      .update({ name: orgName, type: orgType, ruc })
      .eq('id', orgId)

    if (updateError) {
      setError(
        updateError.code === '23505'
          ? 'Ya existe una organización registrada con ese RUC'
          : 'No se pudo guardar. Intenta de nuevo.',
      )
      setLoading(false)
      return
    }

    router.push('/shipments')
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
          ¿Cómo usarás LOGYX?
        </Label>
        <div className="space-y-2">
          {(Object.entries(ORG_TYPE_LABELS) as [OrganizationType, string][]).map(([value, label]) => (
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
                onChange={() => setOrgType(value as OrganizationType)}
                className="sr-only"
              />
              <div className={cn(
                "h-4 w-4 rounded-full border flex items-center justify-center shrink-0 transition-all",
                orgType === value ? "border-primary text-primary" : "border-slate-300 text-transparent"
              )}>
                {orgType === value && <div className="h-2 w-2 rounded-full bg-primary" />}
              </div>
              <div className="flex flex-col min-w-0">
                <span className={cn("text-xs font-bold leading-tight", orgType === value ? "text-slate-900" : "text-slate-700")}>
                  {label}
                </span>
                <span className="text-[10px] text-slate-400 mt-0.5 leading-none">
                  {ORG_TYPE_DESCS[value as OrganizationType]}
                </span>
              </div>
            </label>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="orgName" className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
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
        <Label htmlFor="ruc" className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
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

      {error && (
        <p className="text-xs font-semibold text-destructive mt-1 bg-destructive/5 border border-destructive/10 px-3 py-2 rounded-lg">
          {error}
        </p>
      )}

      <Button type="submit" disabled={loading} className="w-full h-10 font-bold bg-primary hover:bg-primary/95 hover:shadow-md text-white rounded-lg transition-all duration-150 mt-2">
        {loading ? 'Guardando…' : 'Empezar a usar LOGYX'}
      </Button>
    </form>
  )
}
