'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { formatCurrency, formatDateTime, formatRating } from '@logyx/shared/utils/format'
import { createClient } from '@/lib/supabase/client'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { MessageSquare, Send, ArrowRight, Building, Star, ExternalLink, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Conversation {
  requestId: string
  carrierOrgId: string
  shipperOrgId: string
  counterpartyId: string
  counterpartyName: string
  counterpartyRating: number
  lastMessage: string | null
  lastPrice: number | null
  lastTime: string
  unread: number
  origin: string
  destination: string
}

export default function MessagesPage() {
  const [conversations, setConversations] = useState<Conversation[] | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data: profile } = await supabase
      .from('profiles')
      .select('organization_id')
      .eq('id', user.id)
      .single()
    if (!profile) return
    const myOrgId = profile.organization_id

    // Get all messages where my org appears
    const { data: messages } = await supabase
      .from('messages')
      .select('id, request_id, carrier_org_id, sender_org_id, body, proposed_price, read, created_at')
      .or(`sender_org_id.eq.${myOrgId},carrier_org_id.eq.${myOrgId}`)
      .order('created_at', { ascending: false })

    if (!messages || messages.length === 0) {
      setConversations([])
      setLoading(false)
      return
    }

    // Get request info for each unique request_id
    const requestIds = [...new Set(messages.map((m) => m.request_id))]
    const { data: requests } = await supabase
      .from('shipment_requests')
      .select('id, origin_address, destination_address, requester_org_id')
      .in('id', requestIds)

    const requestMap = new Map((requests ?? []).map((r) => [r.id, r]))

    // Get org names for all involved orgs
    const orgIds = [...new Set(messages.map((m) => m.carrier_org_id).concat(messages.map((m) => m.sender_org_id)))]
    const { data: orgs } = await supabase
      .from('organizations')
      .select('id, name, rating')
      .in('id', orgIds)
    const orgMap = new Map((orgs ?? []).map((o) => [o.id, { name: o.name, rating: o.rating }]))

    // Group by (request_id, carrier_org_id) — that's a conversation
    const convoMap = new Map<string, Conversation>()

    for (const m of messages) {
      const key = `${m.request_id}::${m.carrier_org_id}`
      if (convoMap.has(key)) continue
      const req = requestMap.get(m.request_id)
      if (!req) continue

      // Determine counterparty
      const isCarrier = m.carrier_org_id === myOrgId
      const counterpartyId = isCarrier ? req.requester_org_id : m.carrier_org_id
      const counterpartyInfo = orgMap.get(counterpartyId)

      // Count unread from this conversation
      const unread = messages.filter(
        (x) => x.request_id === m.request_id && x.carrier_org_id === m.carrier_org_id && x.sender_org_id !== myOrgId && !x.read,
      ).length

      // Get last message details
      const threadMessages = messages.filter(
        (x) => x.request_id === m.request_id && x.carrier_org_id === m.carrier_org_id,
      )
      const last = threadMessages[0] // already sorted desc

      convoMap.set(key, {
        requestId: m.request_id,
        carrierOrgId: m.carrier_org_id,
        shipperOrgId: req.requester_org_id,
        counterpartyId,
        counterpartyName: counterpartyInfo?.name ?? '—',
        counterpartyRating: counterpartyInfo?.rating ?? 0,
        lastMessage: last?.body ?? null,
        lastPrice: last?.proposed_price ?? null,
        lastTime: last?.created_at ?? '',
        unread,
        origin: req.origin_address,
        destination: req.destination_address,
      })
    }

    setConversations([...convoMap.values()].sort((a, b) => b.lastTime.localeCompare(a.lastTime)))
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  if (loading) {
    return (
      <div className="p-8 space-y-4 w-full">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    )
  }

  return (
    <div className="p-8 space-y-6 w-full">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
          <MessageSquare className="h-6 w-6 text-primary" />
          Mensajes y Negociaciones
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Historial de conversaciones con clientes y transportistas.
        </p>
      </div>

      {!conversations || conversations.length === 0 ? (
        <Card className="border border-border shadow-sm bg-card">
          <CardContent className="py-16 text-center space-y-3">
            <MessageSquare className="h-10 w-10 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-foreground">Sin conversaciones</p>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              Cuando inicies una negociación con un transportista o cliente, aparecerá aquí.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {conversations.map((c) => (
            <Link key={`${c.requestId}::${c.carrierOrgId}`} href={`/messages/${c.requestId}?carrierOrgId=${c.carrierOrgId}`}>
              <Card className="border border-border shadow-sm bg-card hover:shadow-md hover:border-primary/30 transition-all duration-200 cursor-pointer">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-center gap-2">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-black text-slate-700">
                          {c.counterpartyName.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-foreground truncate">
                              {c.counterpartyName}
                            </span>
                            <span className="flex items-center gap-0.5 text-[10px] font-bold text-amber-500">
                              <Star className="h-3 w-3 fill-current" />
                              {formatRating(c.counterpartyRating)}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground font-medium">
                            <span className="truncate max-w-[120px]">{c.origin.split(',')[0]}</span>
                            <ArrowRight className="h-2.5 w-2.5 shrink-0" />
                            <span className="truncate max-w-[120px]">{c.destination.split(',')[0]}</span>
                          </div>
                        </div>
                      </div>

                      <div className="text-xs text-muted-foreground font-medium leading-relaxed line-clamp-1">
                        {c.lastPrice != null ? (
                          <span className="inline-flex items-center gap-1">
                            <span className="text-amber-600 font-bold">💰 Contraoferta:</span>
                            <span className="font-bold text-foreground">{formatCurrency(c.lastPrice)}</span>
                          </span>
                        ) : c.lastMessage ? (
                          c.lastMessage
                        ) : (
                          <span className="italic">Sin mensajes aún</span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <span className="text-[10px] font-semibold text-muted-foreground uppercase whitespace-nowrap">
                        {formatDateTime(c.lastTime)}
                      </span>
                      <div className="flex items-center gap-2">
                        {c.unread > 0 && (
                          <span className="rounded-full bg-destructive px-1.5 py-0.5 text-[9px] font-black text-destructive-foreground">
                            {c.unread}
                          </span>
                        )}
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
