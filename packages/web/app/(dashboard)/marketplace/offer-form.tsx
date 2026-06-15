'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createOfferSchema } from '@logyx/shared/schemas/shipment'
import { createClient } from '@/lib/supabase/client'

const inputClass =
  'mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500'

export function OfferForm({
  requestId,
  carrierOrgId,
  suggestedPrice,
}: {
  requestId: string
  carrierOrgId: string
  suggestedPrice: number | null
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [price, setPrice] = useState(suggestedPrice ?? 0)
  const [hours, setHours] = useState(24)
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
      >
        Enviar oferta
      </button>
    )
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    const parsed = createOfferSchema.safeParse({
      requestId,
      offeredPrice: price,
      estimatedHours: hours,
      notes: notes || undefined,
    })

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Revisa los datos de la oferta')
      return
    }

    setLoading(true)
    const supabase = createClient()
    const { error: insertError } = await supabase.from('shipment_offers').insert({
      request_id: requestId,
      carrier_org_id: carrierOrgId,
      offered_price: parsed.data.offeredPrice,
      estimated_hours: parsed.data.estimatedHours,
      notes: parsed.data.notes ?? null,
      status: 'pending',
    })

    if (insertError) {
      setError(
        insertError.code === '23505'
          ? 'Ya enviaste una oferta para esta solicitud'
          : 'No se pudo enviar la oferta. Intenta de nuevo.',
      )
      setLoading(false)
      return
    }

    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={`price-${requestId}`} className="block text-sm font-medium text-gray-700">
            Precio ofrecido (S/)
          </label>
          <input
            id={`price-${requestId}`}
            type="number"
            min={1}
            step="0.01"
            required
            value={price || ''}
            onChange={(e) => setPrice(Number(e.target.value))}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor={`hours-${requestId}`} className="block text-sm font-medium text-gray-700">
            Tiempo estimado (horas)
          </label>
          <input
            id={`hours-${requestId}`}
            type="number"
            min={1}
            max={168}
            required
            value={hours}
            onChange={(e) => setHours(Number(e.target.value))}
            className={inputClass}
          />
        </div>
      </div>
      <div>
        <label htmlFor={`notes-${requestId}`} className="block text-sm font-medium text-gray-700">
          Notas (opcional)
        </label>
        <input
          id={`notes-${requestId}`}
          type="text"
          maxLength={300}
          placeholder="Ej. unidad refrigerada disponible, recojo inmediato"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className={inputClass}
        />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {loading ? 'Enviando…' : 'Confirmar oferta'}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          Cancelar
        </button>
      </div>
      <p className="text-xs text-gray-400">La oferta expira automáticamente en 48 horas.</p>
    </form>
  )
}
