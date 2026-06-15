'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { OrganizationType } from '@logyx/shared/types/domain'

const ORG_TYPE_LABELS: Record<OrganizationType, string> = {
  pyme: 'Empresa (PYME)',
  carrier: 'Transportista',
  operator: 'Operador Logístico',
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
      <div className="space-y-2">
        <Label>¿Cómo usarás LOGYX?</Label>
        <div className="space-y-2">
          {(Object.entries(ORG_TYPE_LABELS) as [OrganizationType, string][]).map(([value, label]) => (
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

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Button type="submit" disabled={loading} className="w-full">
        {loading ? 'Guardando…' : 'Empezar a usar LOGYX'}
      </Button>
    </form>
  )
}
