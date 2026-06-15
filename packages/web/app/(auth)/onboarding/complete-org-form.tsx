'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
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
      <div>
        <p className="mb-3 text-sm font-medium text-gray-700">¿Cómo usarás LOGYX?</p>
        <div className="space-y-2">
          {(Object.entries(ORG_TYPE_LABELS) as [OrganizationType, string][]).map(([value, label]) => (
            <label
              key={value}
              className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm transition-colors ${
                orgType === value
                  ? 'border-brand-500 bg-brand-50 text-brand-700'
                  : 'border-gray-200 hover:border-gray-300'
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

      <div>
        <label htmlFor="orgName" className="block text-sm font-medium text-gray-700">
          Nombre de la empresa
        </label>
        <input
          id="orgName"
          type="text"
          required
          value={orgName}
          onChange={(e) => setOrgName(e.target.value)}
          className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
        />
      </div>

      <div>
        <label htmlFor="ruc" className="block text-sm font-medium text-gray-700">
          RUC
        </label>
        <input
          id="ruc"
          type="text"
          pattern="[0-9]{11}"
          maxLength={11}
          required
          value={ruc}
          onChange={(e) => setRuc(e.target.value.replace(/\D/g, ''))}
          className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
        />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
      >
        {loading ? 'Guardando…' : 'Empezar a usar LOGYX'}
      </button>
    </form>
  )
}
