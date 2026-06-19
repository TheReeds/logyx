import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { formatDate, formatRating, formatCurrency } from '@logyx/shared/utils/format'
import { ratingLabel } from '@logyx/shared/domain/reputation'
import { getUserOrg, getOrgById } from '@/lib/auth/org'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { StarRating } from '@/components/reputation/star-rating'
import { Star, ShieldCheck, Truck, Package, Award, Clock, MapPin, CheckCircle2, MessageSquare, Sparkles, Briefcase, Ruler, Zap, Hash } from 'lucide-react'

export const metadata: Metadata = { title: 'Perfil de organización' }

export default async function OrgProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { supabase: _, user, org: selfOrg } = await getUserOrg()
  if (!user || !selfOrg) redirect('/login')

  const data = await getOrgById(id)
  if (!data) notFound()

  const { org, carrier, stats, reviews, totalReviews, avgPunctuality, distribution } = data

  const getPercentage = (count: number) => totalReviews === 0 ? 0 : Math.round((count / totalReviews) * 100)
  const getInitials = (name: string) => name.slice(0, 2).toUpperCase()
  const isSelf = selfOrg.id === org.id

  const efficiency = stats.totalShipments > 0
    ? Math.round((stats.deliveredShipments / stats.totalShipments) * 100)
    : 0

  return (
    <div className="p-8 space-y-6 w-full">
      <a
        href="/dashboard"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        ← Volver
      </a>

      {/* Header Card */}
      <Card className="border border-border shadow-sm bg-card overflow-hidden">
        <div className={`h-1 w-full ${org.verified ? 'bg-emerald-500' : 'bg-slate-300'}`} />
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-xl font-black text-slate-700 border border-slate-200">
              {getInitials(org.name)}
            </div>
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-black text-foreground tracking-tight">{org.name}</h1>
                {org.verified && (
                  <Badge variant="success" className="text-[10px] font-black px-2 py-0.5 flex items-center gap-1">
                    <ShieldCheck className="h-3 w-3" /> Verificado
                  </Badge>
                )}
                {isSelf && (
                  <Badge variant="info" className="text-[10px] font-black px-2 py-0.5">
                    Tu organización
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-3 text-xs text-muted-foreground font-medium">
                <span className="inline-flex items-center gap-1 bg-slate-100 px-2 py-0.5 rounded text-[10px] font-bold uppercase">
                  {org.type === 'pyme' ? 'PYME' : org.type === 'carrier' ? 'Transportista' : 'Operador'}
                </span>
                {org.ruc && (
                  <span className="inline-flex items-center gap-1">
                    <Hash className="h-3 w-3" /> RUC: {org.ruc}
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" /> Miembro desde {formatDate(org.created_at)}
                </span>
              </div>
            </div>
            <div className="shrink-0 text-center">
              <p className="text-3xl font-black text-foreground">{formatRating(org.rating ?? 0)}</p>
              <Badge variant={org.rating >= 4 ? 'success' : org.rating >= 3 ? 'warning' : 'neutral'} className="mt-1 text-[10px] font-bold">
                {ratingLabel(org.rating ?? 0)}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats + Carrier Info Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Stats Cards */}
        <Card className="border border-border shadow-sm bg-card lg:col-span-2">
          <CardHeader className="pb-3 border-b border-border">
            <CardTitle className="flex items-center gap-2 text-sm font-black uppercase tracking-wider">
              <Briefcase className="h-4 w-4 text-primary" />
              Actividad
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center p-4 rounded-xl bg-slate-50/50 border border-slate-100">
                <Package className="h-5 w-5 text-primary mx-auto mb-1.5" />
                <p className="text-2xl font-black text-foreground">{stats.totalShipments}</p>
                <p className="text-[10px] font-bold text-muted-foreground uppercase">Envíos totales</p>
              </div>
              <div className="text-center p-4 rounded-xl bg-emerald-50/50 border border-emerald-100">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 mx-auto mb-1.5" />
                <p className="text-2xl font-black text-foreground">{stats.deliveredShipments}</p>
                <p className="text-[10px] font-bold text-muted-foreground uppercase">Entregados</p>
              </div>
              <div className="text-center p-4 rounded-xl bg-amber-50/50 border border-amber-100">
                <Zap className="h-5 w-5 text-amber-600 mx-auto mb-1.5" />
                <p className="text-2xl font-black text-foreground">{efficiency}%</p>
                <p className="text-[10px] font-bold text-muted-foreground uppercase">Eficiencia</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Carrier Info */}
        {carrier && (
          <Card className="border border-border shadow-sm bg-card">
            <CardHeader className="pb-3 border-b border-border">
              <CardTitle className="flex items-center gap-2 text-sm font-black uppercase tracking-wider">
                <Truck className="h-4 w-4 text-primary" />
                Flota
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground font-medium">Unidades</span>
                <span className="font-bold text-foreground">{carrier.fleet_size}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground font-medium">Capacidad total</span>
                <span className="font-bold text-foreground">{carrier.capacity_kg.toLocaleString('es-PE')} kg</span>
              </div>
              {carrier.base_rate_per_km != null && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground font-medium">Tarifa base</span>
                  <span className="font-bold text-foreground">{formatCurrency(carrier.base_rate_per_km)}/km</span>
                </div>
              )}
              {carrier.vehicle_types.length > 0 && (
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground font-medium">Tipos de vehículo</p>
                  <div className="flex flex-wrap gap-1">
                    {carrier.vehicle_types.map((v) => (
                      <Badge key={v} variant="neutral" className="text-[10px] font-medium">{v}</Badge>
                    ))}
                  </div>
                </div>
              )}
              {carrier.service_zones.length > 0 && (
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground font-medium">Zonas de servicio</p>
                  <div className="flex flex-wrap gap-1">
                    {carrier.service_zones.map((z) => (
                      <Badge key={z} variant="info" className="text-[10px] font-medium">{z}</Badge>
                    ))}
                  </div>
                </div>
              )}
              <div className="flex items-center justify-between text-sm pt-2 border-t border-slate-100">
                <span className="text-muted-foreground font-medium">Disponible</span>
                <Badge variant={carrier.active ? 'success' : 'neutral'} className="text-[10px]">
                  {carrier.active ? 'Activo' : 'Inactivo'}
                </Badge>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Reputation Section */}
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        {/* Rating Summary */}
        <Card className="border border-border shadow-sm bg-card h-fit">
          <CardHeader className="pb-3 border-b border-border">
            <CardTitle className="flex items-center gap-2 text-sm font-black uppercase tracking-wider">
              <Award className="h-4 w-4 text-primary" />
              Reputación
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-5">
            <div className="flex items-center gap-3 p-4 rounded-xl bg-slate-50/50 border border-slate-100">
              <div className="text-center">
                <p className="text-3xl font-black text-foreground">{formatRating(org.rating ?? 0)}</p>
                <div className="flex gap-0.5 text-amber-400 mt-1 justify-center">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className={`h-3 w-3 ${(org.rating ?? 0) >= i + 1 ? 'fill-current' : 'text-slate-200'}`} />
                  ))}
                </div>
              </div>
              <div className="text-xs text-muted-foreground space-y-0.5">
                <p className="font-bold">{totalReviews} reseña{totalReviews === 1 ? '' : 's'}</p>
                <p>Puntualidad: <span className="font-bold text-foreground">{avgPunctuality.toFixed(1)}/5</span></p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Distribución</p>
              {[5, 4, 3, 2, 1].map((stars) => {
                const count = distribution[stars as 1 | 2 | 3 | 4 | 5]
                const pct = getPercentage(count)
                return (
                  <div key={stars} className="flex items-center gap-2 text-xs">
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
          </CardContent>
        </Card>

        {/* Reviews List */}
        <div className="space-y-4">
          <h2 className="text-sm font-black text-foreground uppercase tracking-wider flex items-center gap-1.5">
            <MessageSquare className="h-4 w-4 text-primary" />
            Reseñas Recibidas ({totalReviews})
          </h2>

          {totalReviews === 0 ? (
            <Card className="border border-border shadow-sm bg-card">
              <CardContent className="py-16 text-center space-y-3">
                <Sparkles className="h-6 w-6 text-muted-foreground mx-auto" />
                <p className="text-sm font-semibold text-foreground">Sin reseñas por ahora</p>
                <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                  Esta organización aún no tiene reseñas.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {reviews.map((r) => (
                <Card key={r.id} className="border border-border shadow-sm bg-card hover:shadow-md transition-shadow duration-200">
                  <CardContent className="p-5 space-y-3">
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

                    <div className="flex items-center gap-4 border-t border-b border-slate-50 py-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-muted-foreground">Calificación:</span>
                        <div className="flex gap-0.5 text-amber-400">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star key={i} className={`h-3 w-3 ${r.rating >= i + 1 ? 'fill-current' : 'text-slate-200'}`} />
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-muted-foreground">Puntualidad:</span>
                        <span className="inline-flex items-center gap-0.5 text-xs font-bold text-foreground">
                          {r.punctuality}/5
                        </span>
                      </div>
                    </div>

                    {r.comment ? (
                      <div className="bg-slate-50/50 p-3.5 rounded-xl border border-slate-100">
                        <p className="text-sm text-foreground/90 leading-relaxed font-medium">
                          &ldquo;{r.comment}&rdquo;
                        </p>
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground italic">
                        Sin comentarios adicionales.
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
