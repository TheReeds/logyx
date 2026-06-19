'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { formatRating } from '@logyx/shared/utils/format'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'

interface CarrierOption {
  organization_id: string
  capacity_kg: number
  base_rate_per_km: number | null
  vehicle_types: string[]
  service_zones: string[]
  organizations: { name: string; rating: number; verified: boolean } | null
}

export function AssignDialog({
  requestId,
  suggestedPrice,
  carriers,
}: {
  requestId: string
  suggestedPrice: number | null
  carriers: CarrierOption[]
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [carrierId, setCarrierId] = useState('')
  const [price, setPrice] = useState(suggestedPrice ?? 0)
  const [hours, setHours] = useState(24)
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleAssign() {
    if (!carrierId) {
      toast.error('Selecciona un transportista')
      return
    }
    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase.rpc('operator_assign', {
      request_uuid: requestId,
      carrier_uuid: carrierId,
      price,
      hours,
      notes_text: notes || null,
    })
    setLoading(false)
    if (error) {
      toast.error('No se pudo asignar', { description: error.message })
      return
    }
    toast.success('Transportista asignado', { description: 'Se creó el envío con su tracking.' })
    setOpen(false)
    router.refresh()
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" disabled={carriers.length === 0}>
          Asignar transportista
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Asignación manual</DialogTitle>
          <DialogDescription>
            Asigna un transportista a esta carga. Se creará una oferta aceptada y el envío correspondiente.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor={`carrier-${requestId}`}>Transportista</Label>
            <select
              id={`carrier-${requestId}`}
              value={carrierId}
              onChange={(e) => setCarrierId(e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
            >
              <option value="">Selecciona…</option>
              {carriers.map((c) => (
                <option key={c.organization_id} value={c.organization_id}>
                  {c.organizations?.name ?? 'Transportista'} · ⭐ {formatRating(c.organizations?.rating ?? 0)}
                  {c.capacity_kg > 0 ? ` · ${c.capacity_kg.toLocaleString('es-PE')} kg` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={`price-${requestId}`}>Precio acordado (S/)</Label>
              <Input
                id={`price-${requestId}`}
                type="number"
                min={1}
                step="0.01"
                value={price || ''}
                onChange={(e) => setPrice(Number(e.target.value))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`hours-${requestId}`}>Tiempo estimado (h)</Label>
              <Input
                id={`hours-${requestId}`}
                type="number"
                min={1}
                max={168}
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
              placeholder="Ej. asignación por garantía de 24h"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button onClick={handleAssign} disabled={loading || !carrierId}>
            {loading ? 'Asignando…' : 'Confirmar asignación'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
