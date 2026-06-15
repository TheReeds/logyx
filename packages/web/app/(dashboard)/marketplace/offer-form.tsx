'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { createOfferSchema } from '@logyx/shared/schemas/shipment'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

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
      <Button type="button" onClick={() => setOpen(true)}>
        Enviar oferta
      </Button>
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

    toast.success('Oferta enviada', { description: 'La PYME recibirá notificación de tu oferta.' })
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={`price-${requestId}`}>Precio ofrecido (S/)</Label>
          <Input
            id={`price-${requestId}`}
            type="number"
            min={1}
            step="0.01"
            required
            value={price || ''}
            onChange={(e) => setPrice(Number(e.target.value))}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`hours-${requestId}`}>Tiempo estimado (horas)</Label>
          <Input
            id={`hours-${requestId}`}
            type="number"
            min={1}
            max={168}
            required
            value={hours}
            onChange={(e) => setHours(Number(e.target.value))}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor={`notes-${requestId}`}>Notas (opcional)</Label>
        <Input
          id={`notes-${requestId}`}
          type="text"
          maxLength={300}
          placeholder="Ej. unidad refrigerada disponible, recojo inmediato"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="flex gap-2">
        <Button type="submit" disabled={loading}>
          {loading ? 'Enviando…' : 'Confirmar oferta'}
        </Button>
        <Button type="button" variant="outline" onClick={() => setOpen(false)}>
          Cancelar
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">La oferta expira automáticamente en 48 horas.</p>
    </form>
  )
}
