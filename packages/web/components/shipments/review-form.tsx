'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { createReviewSchema } from '@logyx/shared/schemas/review'
import { createClient } from '@/lib/supabase/client'
import { StarRating } from '@/components/reputation/star-rating'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'

export function ReviewForm({
  shipmentId,
  reviewedOrgId,
  reviewedOrgName,
}: {
  shipmentId: string
  reviewedOrgId: string
  reviewedOrgName: string
}) {
  const router = useRouter()
  const [rating, setRating] = useState(0)
  const [punctuality, setPunctuality] = useState(0)
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  async function submit() {
    setError(null)
    const parsed = createReviewSchema.safeParse({
      shipmentId,
      reviewedOrgId,
      rating,
      punctuality,
      comment: comment.trim() || undefined,
    })
    if (!parsed.success) {
      setError('Asigna una calificación y puntualidad de 1 a 5 estrellas.')
      return
    }

    setBusy(true)
    const supabase = createClient()
    const { error: rpcError } = await supabase.rpc('submit_review', {
      shipment_uuid: shipmentId,
      rating_value: rating,
      punctuality_value: punctuality,
      comment_value: comment.trim() || null,
    })
    if (rpcError) {
      setError(rpcError.message)
      toast.error('Error', { description: rpcError.message })
      setBusy(false)
      return
    }
    setDone(true)
    setBusy(false)
    toast.success('Calificación enviada', { description: 'Gracias por tu reseña.' })
    router.refresh()
  }

  if (done) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-sm text-green-600">✓ ¡Gracias! Tu calificación fue registrada.</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Calificar a {reviewedOrgName}</CardTitle>
        <p className="text-xs text-muted-foreground">Tu reseña ayuda a construir confianza en la red.</p>
      </CardHeader>
      <CardContent>
        {error && <p className="mb-3 text-sm text-destructive">{error}</p>}

        <div className="space-y-4">
          <div>
            <Label className="mb-2 block">Calificación general</Label>
            <StarRating value={rating} onChange={setRating} />
          </div>
          <div>
            <Label className="mb-2 block">Puntualidad</Label>
            <StarRating value={punctuality} onChange={setPunctuality} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="review-comment">Comentario (opcional)</Label>
            <Textarea
              id="review-comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              maxLength={500}
              rows={3}
              placeholder="¿Cómo fue la experiencia?"
            />
          </div>
          <Button type="button" onClick={submit} disabled={busy}>
            {busy ? 'Enviando…' : 'Enviar calificación'}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
