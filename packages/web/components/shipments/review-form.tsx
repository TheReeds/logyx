'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createReviewSchema } from '@logyx/shared/schemas/review'
import { createClient } from '@/lib/supabase/client'
import { StarRating } from '@/components/reputation/star-rating'

/** Calificación post-entrega. Se muestra al participante que aún no calificó. */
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
      setBusy(false)
      return
    }
    setDone(true)
    setBusy(false)
    router.refresh()
  }

  if (done) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <p className="text-sm text-green-700">✓ ¡Gracias! Tu calificación fue registrada.</p>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <h2 className="mb-1 text-sm font-semibold text-gray-900">Calificar a {reviewedOrgName}</h2>
      <p className="mb-4 text-xs text-gray-500">Tu reseña ayuda a construir confianza en la red.</p>

      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}

      <div className="space-y-4">
        <div>
          <p className="mb-1 text-sm text-gray-700">Calificación general</p>
          <StarRating value={rating} onChange={setRating} />
        </div>
        <div>
          <p className="mb-1 text-sm text-gray-700">Puntualidad</p>
          <StarRating value={punctuality} onChange={setPunctuality} />
        </div>
        <div>
          <label htmlFor="review-comment" className="mb-1 block text-sm text-gray-700">
            Comentario (opcional)
          </label>
          <textarea
            id="review-comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={500}
            rows={3}
            className="w-full rounded-lg border border-gray-300 p-2 text-sm focus:border-brand-500 focus:outline-none"
            placeholder="¿Cómo fue la experiencia?"
          />
        </div>
        <button
          type="button"
          onClick={submit}
          disabled={busy}
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {busy ? 'Enviando…' : 'Enviar calificación'}
        </button>
      </div>
    </div>
  )
}
