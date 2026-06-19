import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { formatDate, formatRating } from '@logyx/shared/utils/format'
import { ratingLabel } from '@logyx/shared/domain/reputation'
import { getUserOrg } from '@/lib/auth/org'
import { StarRating } from '@/components/reputation/star-rating'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Star, Clock, User, Award, ShieldCheck, MessageSquare, ThumbsUp, Sparkles } from 'lucide-react'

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

  // Calculate star distribution
  const totalReviews = list.length
  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
  list.forEach((r) => {
    const star = Math.max(1, Math.min(5, Math.round(r.rating))) as 1 | 2 | 3 | 4 | 5
    distribution[star]++
  })

  const getPercentage = (count: number) => {
    if (totalReviews === 0) return 0
    return Math.round((count / totalReviews) * 100)
  }

  // Get initials for review avatars
  const getInitials = (name: string) => {
    return name.slice(0, 2).toUpperCase()
  }

  return (
    <div className="p-8 space-y-6 w-full">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-foreground">Mi Reputación</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Rating e historial de opiniones de clientes y transportistas con los que has colaborado.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[380px_1fr] w-full">
        {/* Left Column: Summary & Analytics */}
        <div className="space-y-6">
          <Card className="border border-border shadow-sm bg-card">
            <CardHeader className="pb-4 border-b border-border">
              <CardTitle className="flex items-center gap-2 text-sm font-black text-foreground uppercase tracking-wider">
                <Award className="h-4 w-4 text-primary" />
                Resumen de Calificación
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5 space-y-6">
              {/* Giant Rating Circle/Box */}
              <div className="flex flex-col items-center text-center p-5 rounded-2xl bg-slate-50/50 border border-border">
                <p className="text-5xl font-black text-foreground tracking-tight">{formatRating(rating)}</p>
                <div className="mt-2 flex gap-0.5 text-amber-400">
                  {Array.from({ length: 5 }).map((_, i) => {
                    const filled = rating >= i + 1
                    return (
                      <Star
                        key={i}
                        className={`h-4.5 w-4.5 ${filled ? 'fill-current' : 'text-slate-200'}`}
                      />
                    )
                  })}
                </div>
                <p className="mt-3 text-xs text-muted-foreground font-bold">
                  <Badge variant={rating >= 4 ? 'success' : rating >= 3 ? 'warning' : 'neutral'} className="px-2.5 py-0.5 text-[10px]">
                    {ratingLabel(rating)}
                  </Badge>
                  <span className="mx-1.5">·</span>
                  {totalReviews} reseña{totalReviews === 1 ? '' : 's'}
                </p>
              </div>

              {/* Punctuality Star Rating */}
              <div className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-slate-50/50">
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-foreground flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-primary" />
                    Puntualidad promedio
                  </p>
                  <p className="text-[10px] text-muted-foreground leading-snug">
                    Desempeño en tiempos de entrega
                  </p>
                </div>
                <div className="shrink-0">
                  {totalReviews > 0 ? (
                    <StarRating value={Math.round(avgPunctuality)} size="sm" />
                  ) : (
                    <span className="text-xs text-muted-foreground font-bold">—</span>
                  )}
                </div>
              </div>

              {/* Star Distribution Breakdown */}
              <div className="space-y-2.5">
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Distribución de estrellas</p>
                <div className="space-y-2">
                  {[5, 4, 3, 2, 1].map((stars) => {
                    const count = distribution[stars as 1 | 2 | 3 | 4 | 5]
                    const pct = getPercentage(count)
                    return (
                      <div key={stars} className="flex items-center gap-3 text-xs">
                        <span className="w-3 text-right font-bold text-muted-foreground">{stars}</span>
                        <Star className="h-3 w-3 text-amber-400 fill-current shrink-0" />
                        <div className="h-2 flex-1 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-amber-400 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="w-8 text-right font-semibold text-muted-foreground">{pct}%</span>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-border p-3.5 bg-slate-50/50 space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-primary">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Cálculo de Reputación</span>
                </div>
                <p className="text-[10px] text-muted-foreground leading-normal">
                  LOGYX aplica un promedio Bayesiano (prior 3.5, mínimo de 10 reseñas) para mantener un rating justo y confiable en la comunidad.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Review List */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black text-foreground uppercase tracking-wider flex items-center gap-1.5">
              <MessageSquare className="h-4 w-4 text-primary" />
              Reseñas Recibidas ({totalReviews})
            </h2>
          </div>

          {totalReviews === 0 ? (
            <Card className="border border-border shadow-sm bg-card">
              <CardContent className="py-16 text-center space-y-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-50 text-muted-foreground mx-auto">
                  <Sparkles className="h-6 w-6 text-muted-foreground" />
                </div>
                <p className="text-sm font-semibold text-foreground">Sin reseñas por ahora</p>
                <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                  Completa y entrega envíos en la plataforma para empezar a construir tu reputación.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4.5">
              {list.map((r) => (
                <Card key={r.id} className="border border-border shadow-sm bg-card hover:shadow-md transition-shadow duration-200">
                  <CardContent className="p-5 space-y-3.5">
                    {/* User and Date header */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-black text-slate-700">
                          {getInitials(r.organizations?.name ?? 'Org')}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-foreground leading-snug">
                            {r.organizations?.name ?? 'Organización'}
                          </p>
                          <p className="text-[10px] text-muted-foreground mt-0.5 uppercase font-semibold">
                            Cliente / PYME
                          </p>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-muted-foreground uppercase">
                        {formatDate(r.created_at)}
                      </span>
                    </div>

                    {/* Ratings */}
                    <div className="flex items-center gap-4 border-t border-b border-slate-50 py-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-muted-foreground">Calificación:</span>
                        <div className="flex gap-0.5 text-amber-400">
                          {Array.from({ length: 5 }).map((_, i) => {
                            const filled = r.rating >= i + 1
                            return (
                              <Star
                                key={i}
                                className={`h-3 w-3 ${filled ? 'fill-current' : 'text-slate-200'}`}
                              />
                            )
                          })}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-muted-foreground">Puntualidad:</span>
                        <span className="inline-flex items-center gap-0.5 text-xs font-bold text-foreground">
                          {r.punctuality}/5
                        </span>
                      </div>
                    </div>

                    {/* Comments */}
                    {r.comment ? (
                      <div className="bg-slate-50/50 p-3.5 rounded-xl border border-slate-100">
                        <p className="text-sm text-foreground/90 leading-relaxed font-medium">
                          &ldquo;{r.comment}&rdquo;
                        </p>
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground italic">
                        El cliente no dejó comentarios adicionales.
                      </p>
                    )}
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
