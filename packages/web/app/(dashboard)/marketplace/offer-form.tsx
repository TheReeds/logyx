'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { createOfferSchema } from '@logyx/shared/schemas/shipment'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Send, Clock, HandCoins, CalendarDays } from 'lucide-react'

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
      <Button 
        type="button" 
        variant="primary-round"
        size="sm"
        className="font-bold flex items-center gap-1.5"
        onClick={() => setOpen(true)}
      >
        <Send className="h-3.5 w-3.5" />
        Enviar Oferta de Servicio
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
    <form onSubmit={handleSubmit} className="space-y-4 text-left">
      <div className="flex items-center gap-1.5 pb-2 border-b border-slate-100">
        <HandCoins className="h-4 w-4 text-primary" />
        <span className="text-xs font-black text-slate-700 uppercase tracking-wide">Nueva Oferta de Transporte</span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`price-${requestId}`} className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
            Precio Ofertado (S/)
          </Label>
          <div className="relative">
            <span className="absolute left-3 top-2 text-xs font-bold text-muted-foreground">S/</span>
            <Input
              id={`price-${requestId}`}
              type="number"
              min={1}
              step="0.01"
              required
              placeholder="0.00"
              className="pl-8 text-xs font-semibold bg-white border-slate-200"
              value={price || ''}
              onChange={(e) => setPrice(Number(e.target.value))}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`hours-${requestId}`} className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
            Tiempo de Entrega (Horas)
          </Label>
          <div className="relative">
            <Clock className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              id={`hours-${requestId}`}
              type="number"
              min={1}
              max={168}
              required
              className="pl-9 text-xs font-semibold bg-white border-slate-200"
              value={hours}
              onChange={(e) => setHours(Number(e.target.value))}
            />
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`notes-${requestId}`} className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
          Notas Adicionales (Opcional)
        </Label>
        <Input
          id={`notes-${requestId}`}
          type="text"
          maxLength={300}
          placeholder="Ej: Unidad refrigerada disponible, cargador hidráulico, etc."
          className="text-xs font-semibold bg-white border-slate-200"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>

      {error && <p className="text-xs font-semibold text-destructive">{error}</p>}

      <div className="flex gap-2 pt-2">
        <Button 
          type="submit" 
          disabled={loading}
          className="text-xs font-bold h-9 px-4"
        >
          {loading ? 'Enviando…' : 'Confirmar y Enviar Oferta'}
        </Button>
        <Button 
          type="button" 
          variant="outline" 
          className="text-xs font-bold h-9 px-4"
          onClick={() => setOpen(false)}
        >
          Cancelar
        </Button>
      </div>
      
      <div className="flex items-center gap-1 text-[10px] text-muted-foreground pt-1">
        <CalendarDays className="h-3 w-3" />
        <span>Las ofertas expiran automáticamente después de 48 horas de vigencia.</span>
      </div>
    </form>
  )
}
