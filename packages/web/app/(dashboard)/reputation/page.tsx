import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { formatDate, formatRating } from '@logyx/shared/utils/format'
import { ratingLabel } from '@logyx/shared/domain/reputation'
import { getUserOrg } from '@/lib/auth/org'
import { StarRating } from '@/components/reputation/star-rating'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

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
      <h1 className="mb-6 text-2xl font-bold text-foreground">Mi Reputación</h1>

      <div className="max-w-3xl space-y-6">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-4xl font-bold text-foreground">{formatRating(rating)}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  <Badge variant={rating >= 4 ? 'success' : rating >= 3 ? 'warning' : 'neutral'} className="mr-1">
                    {ratingLabel(rating)}
                  </Badge>
                  · {list.length} reseña{list.length === 1 ? '' : 's'}
                </p>
              </div>
              <div className="text-right text-sm text-muted-foreground">
                <p className="mb-1">Puntualidad promedio</p>
                {list.length > 0 ? (
                  <StarRating value={Math.round(avgPunctuality)} size="sm" />
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </div>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              El rating usa un promedio Bayesiano (prior 3.5, mínimo 10 reseñas) para evitar inflación con pocas calificaciones.
            </p>
          </CardContent>
        </Card>

        <div>
          <h2 className="mb-3 text-sm font-semibold text-foreground">Reseñas recibidas</h2>
          {list.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-sm text-muted-foreground">
                Aún no tienes reseñas. Completa envíos para empezar a construir tu reputación.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {list.map((r) => (
                <Card key={r.id}>
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-foreground">{r.organizations?.name ?? 'Organización'}</p>
                      <span className="text-xs text-muted-foreground">{formatDate(r.created_at)}</span>
                    </div>
                    <div className="mt-2 flex items-center gap-4">
                      <StarRating value={r.rating} size="sm" />
                      <span className="text-xs text-muted-foreground">Puntualidad: {r.punctuality}/5</span>
                    </div>
                    {r.comment && <p className="mt-2 text-sm text-muted-foreground">{r.comment}</p>}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
