'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { formatCurrency, formatDateTime, formatRating, formatWeight } from '@logyx/shared/utils/format'
import { CARGO_TYPE_LABELS } from '@logyx/shared/utils/cities'
import { OFFER_STATUS_LABELS } from '@/lib/status'
import { createClient } from '@/lib/supabase/client'
import { OfferForm } from './offer-form'
import { NegotiationThread } from '@/components/shipments/negotiation-thread'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { MapPin, Weight, Clock, Star, ArrowRight, ShieldCheck, Flag, Layers, Calendar, Building, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react'

interface RequestRow {
  id: string
  origin_address: string
  destination_address: string
  weight_kg: number
  cargo_type: string
  cargo_description: string | null
  required_date: string
  total_cost_estimate: number | null
  requester_org_id: string
  organizations: {
    name: string
    rating: number
    verified: boolean
  } | null
  shipment_offers: {
    id: string
    offered_price: number
    status: string
    carrier_org_id: string
  }[]
}

export function MarketplaceList({
  openRequests,
  isCarrier,
  org,
}: {
  openRequests: RequestRow[]
  isCarrier: boolean
  org: { id: string }
}) {
  const [knownOrgIds, setKnownOrgIds] = useState<Set<string>>(new Set())
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({})

  useEffect(() => {
    if (!isCarrier) return
    const supabase = createClient()
    supabase
      .from('shipments')
      .select('request_id, shipment_requests!inner(requester_org_id)')
      .eq('carrier_org_id', org.id)
      .then(({ data }) => {
        const ids = new Set(data?.map((s: any) => s.shipment_requests?.requester_org_id).filter(Boolean) ?? [])
        setKnownOrgIds(ids)
      })
  }, [isCarrier, org.id])

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }))
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 w-full items-start">
      {openRequests.map((r) => {
        const myOffer = r.shipment_offers.find((o) => o.carrier_org_id === org.id)
        const isExpanded = !!expandedIds[r.id]
        
        return (
          <Card 
            key={r.id} 
            className="border border-border shadow-sm bg-card overflow-hidden hover:shadow-md transition-all duration-300"
          >
            {/* Top accent line */}
            <div className={`h-1 w-full transition-colors duration-300 ${isExpanded ? 'bg-primary' : 'bg-slate-200'}`} />
            
            <CardContent className="p-5 space-y-4">
              {/* Collapsed State Header / Summary */}
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Link
                      href={`/org/${r.requester_org_id}`}
                      className="text-[10px] font-bold text-foreground bg-slate-100 px-2 py-0.5 rounded truncate max-w-[120px] hover:bg-primary/10 hover:text-primary transition-colors inline-flex items-center gap-1"
                    >
                      {r.organizations?.name || 'Cliente'}
                      <ExternalLink className="h-2.5 w-2.5 opacity-50" />
                    </Link>
                    {r.organizations?.verified && (
                      <span className="inline-flex items-center text-[9px] font-black text-emerald-700 bg-emerald-50 px-1 py-0.2 rounded-full border border-emerald-100">
                        <ShieldCheck className="h-2.5 w-2.5" />
                      </span>
                    )}
                    <span className="flex items-center gap-0.5 text-[10px] font-bold text-amber-500">
                      <Star className="h-2.5 w-2.5 fill-current" />
                      {formatRating(r.organizations?.rating ?? 0)}
                    </span>
                    {isCarrier && knownOrgIds.has(r.requester_org_id) && (
                      <Badge variant="info" className="text-[8px] font-black px-1 py-0 uppercase">
                        Conocido
                      </Badge>
                    )}
                  </div>
                  
                  {/* Clean abbreviated route layout */}
                  <h2 className="text-sm font-black text-foreground mt-1 tracking-tight leading-snug truncate">
                    {r.origin_address.split(',')[0]} → {r.destination_address.split(',')[0]}
                  </h2>
                </div>

                {r.total_cost_estimate != null && (
                  <div className="bg-emerald-50/50 border border-emerald-100 rounded-lg px-2.5 py-1 shrink-0 text-right">
                    <span className="text-[9px] font-black text-emerald-800 uppercase block tracking-wider">Presupuesto</span>
                    <span className="text-sm font-black text-emerald-700">{formatCurrency(r.total_cost_estimate)}</span>
                  </div>
                )}
              </div>

              {/* Compact Metrics Row */}
              <div className="flex items-center gap-3 text-xs text-muted-foreground font-semibold border-t border-slate-100 pt-3">
                <span className="flex items-center gap-1"><Weight className="h-3.5 w-3.5 text-slate-400" />{formatWeight(r.weight_kg)}</span>
                <span className="h-3 w-px bg-slate-200" />
                <span className="flex items-center gap-1 truncate"><Clock className="h-3.5 w-3.5 text-slate-400" />{formatDateTime(r.required_date).split(' ')[0]}</span>
              </div>

              {/* Collapsed/Expanded details button */}
              <div className="flex justify-between items-center pt-2">
                <div>
                  {myOffer && (
                    <Badge variant={myOffer.status === 'accepted' ? 'success' : myOffer.status === 'pending' ? 'warning' : 'neutral'} className="text-[9px] font-black px-2 py-0.5 uppercase">
                      Ofertado
                    </Badge>
                  )}
                </div>
                <button
                  onClick={() => toggleExpand(r.id)}
                  className="inline-flex items-center gap-1 text-xs font-black text-primary hover:text-primary/80 transition-colors uppercase tracking-wider"
                >
                  <span>{isExpanded ? 'Ver menos' : 'Ver detalles'}</span>
                  {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>
              </div>

              {/* Expanded details block */}
              {isExpanded && (
                <div className="space-y-4 border-t border-dashed border-slate-200 pt-4 animate-in slide-in-from-top-2 duration-200">
                  {/* Detailed Route View */}
                  <div className="flex flex-col md:flex-row items-start md:items-center gap-4 bg-slate-50/80 p-4 rounded-xl border border-slate-100">
                    <div className="flex items-start gap-2.5 flex-1 min-w-0">
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700 mt-0.5">
                        <MapPin className="h-3.5 w-3.5" />
                      </div>
                      <div>
                        <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-wide">Origen Completo</p>
                        <p className="text-xs font-bold text-foreground mt-0.5 leading-snug">{r.origin_address}</p>
                      </div>
                    </div>
                    <ArrowRight className="hidden md:block h-4 w-4 text-slate-400 shrink-0 mx-2" />
                    <div className="flex items-start gap-2.5 flex-1 min-w-0">
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 mt-0.5">
                        <Flag className="h-3.5 w-3.5" />
                      </div>
                      <div>
                        <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-wide">Destino Completo</p>
                        <p className="text-xs font-bold text-foreground mt-0.5 leading-snug">{r.destination_address}</p>
                      </div>
                    </div>
                  </div>

                  {/* Cargo Specifications Grid */}
                  <div className="grid gap-3 sm:grid-cols-2 text-xs">
                    <div className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-100 bg-white">
                      <Layers className="h-4 w-4 text-slate-400 shrink-0" />
                      <div>
                        <p className="text-[9px] font-bold text-muted-foreground uppercase">Tipo de Carga</p>
                        <p className="font-bold text-foreground mt-0.5 capitalize">
                          {CARGO_TYPE_LABELS[r.cargo_type as keyof typeof CARGO_TYPE_LABELS] ?? r.cargo_type}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-100 bg-white">
                      <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
                      <div>
                        <p className="text-[9px] font-bold text-muted-foreground uppercase">Fecha y Hora Límite</p>
                        <p className="font-bold text-foreground mt-0.5">
                          {formatDateTime(r.required_date)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Cargo Description */}
                  {r.cargo_description && (
                    <div className="bg-slate-50/50 p-3.5 rounded-xl border border-slate-100 text-xs text-foreground/90 leading-relaxed font-medium">
                      <p className="text-[9px] font-black text-slate-600 uppercase tracking-wider mb-1">Descripción / Instrucciones</p>
                      &ldquo;{r.cargo_description}&rdquo;
                    </div>
                  )}

                  {/* Offer / Negotiation Box */}
                  {isCarrier && (
                    <div className="border-t border-dashed border-slate-200 pt-4">
                      {myOffer ? (
                        <div className="space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                            <div>
                              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wide">Tu Propuesta</p>
                              <p className="text-sm font-bold text-foreground mt-0.5">
                                Precio ofertado: <span className="font-extrabold text-primary">{formatCurrency(myOffer.offered_price)}</span>
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-muted-foreground">Estado:</span>
                              <Badge variant={myOffer.status === 'accepted' ? 'success' : myOffer.status === 'pending' ? 'warning' : 'neutral'} className="text-[10px] font-black px-2.5 py-0.5 uppercase">
                                {OFFER_STATUS_LABELS[myOffer.status as 'pending' | 'accepted' | 'rejected' | 'expired']}
                              </Badge>
                            </div>
                          </div>
                          {myOffer.status === 'pending' && (
                            <NegotiationThread
                              requestId={r.id}
                              carrierOrgId={org.id}
                              selfOrgId={org.id}
                              canNegotiate
                            />
                          )}
                        </div>
                      ) : (
                        <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                          <OfferForm requestId={r.id} carrierOrgId={org.id} suggestedPrice={r.total_cost_estimate} />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  )
}
