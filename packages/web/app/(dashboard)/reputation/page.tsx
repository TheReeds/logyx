import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { formatDate, formatRating } from '@logyx/shared/utils/format'
import { ratingLabel } from '@logyx/shared/domain/reputation'
import { getUserOrg } from '@/lib/auth/org'
import { StarRating } from '@/components/reputation/star-rating'

export const metadata: Metadata = { title: 'Reputación' }

interface ReviewRow {
  id: string
  rating: number
  punctuality: number
  comment: string | null
  created_at: string
  organizations: { name: string } | null
}

export default async function ReputationPage() {
  const { supabase, user, org } = await getUserOrg()
  if (!user || !org) redirect('/login')

  const { data: reviews } = await supabase
    .from('reviews')
    .select('id, rating, punctuality, comment, created_at, organizations!reviews_reviewer_org_id_fkey(name)')
    .eq('reviewed_org_id', org.id)
    .order('created_at', { ascending: false })

  const rating = org.rating ?? 0
  const list = (reviews as ReviewRow[] | null) ?? []
  const avgPunctuality =
    list.length > 0 ? list.reduce((a, r) => a + r.punctuality, 0) / list.length : 0

  return (
    <div className="p-6">
      <h1 className="mb-6 text-2xl font-bold text-gray-900">Mi Reputación</h1>

      <div className="max-w-3xl space-y-6">
        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-4xl font-bold text-gray-900">{formatRating(rating)}</p>
              <p className="mt-1 text-sm text-gray-500">
                {ratingLabel(rating)} · {list.length} reseña{list.length === 1 ? '' : 's'}
              </p>
            </div>
            <div className="text-right text-sm text-gray-500">
              <p className="mb-1">Puntualidad promedio</p>
              {list.length > 0 ? (
                <StarRating value={Math.round(avgPunctuality)} size="sm" />
              ) : (
                <span className="text-gray-400">—</span>
              )}
            </div>
          </div>
          <p className="mt-4 text-xs text-gray-400">
            El rating usa un promedio Bayesiano (prior 3.5, mínimo 10 reseñas) para evitar inflación con pocas calificaciones.
          </p>
        </div>

        <div>
          <h2 className="mb-3 text-sm font-semibold text-gray-900">Reseñas recibidas</h2>
          {list.length === 0 ? (
            <p className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-400">
              Aún no tienes reseñas. Completa envíos para empezar a construir tu reputación.
            </p>
          ) : (
            <ul className="space-y-3">
              {list.map((r) => (
                <li key={r.id} className="rounded-xl border border-gray-200 bg-white p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-gray-900">{r.organizations?.name ?? 'Organización'}</p>
                    <span className="text-xs text-gray-400">{formatDate(r.created_at)}</span>
                  </div>
                  <div className="mt-2 flex items-center gap-4">
                    <StarRating value={r.rating} size="sm" />
                    <span className="text-xs text-gray-500">Puntualidad: {r.punctuality}/5</span>
                  </div>
                  {r.comment && <p className="mt-2 text-sm text-gray-600">{r.comment}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
