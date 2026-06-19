'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { formatCurrency, formatDateTime, formatRating } from '@logyx/shared/utils/format'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { ArrowLeft, MessageSquare, Send, HandCoins, Check, X, BadgeCheck, ExternalLink, Star, Building, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface MessageRow {
  id: string
  sender_org_id: string
  body: string | null
  proposed_price: number | null
  accepted: boolean
  read: boolean
  created_at: string
}

export default function ChatPage() {
  const params = useParams<{ requestId: string }>()
  const searchParams = useSearchParams()
  const router = useRouter()
  const requestId = params.requestId
  const carrierOrgId = searchParams.get('carrierOrgId')
  const [selfOrgId, setSelfOrgId] = useState<string | null>(null)
  const [messages, setMessages] = useState<MessageRow[] | null>(null)
  const [text, setText] = useState('')
  const [counter, setCounter] = useState('')
  const [sending, setSending] = useState(false)
  const [actionId, setActionId] = useState<string | null>(null)
  const [counterpartyName, setCounterpartyName] = useState<string | null>(null)
  const [counterpartyRating, setCounterpartyRating] = useState<number | null>(null)
  const [counterpartyId, setCounterpartyId] = useState<string | null>(null)
  const [origin, setOrigin] = useState('')
  const [destination, setDestination] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  const loadSelf = useCallback(async () => {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return router.push('/login')
    const { data: profile } = await supabase
      .from('profiles')
      .select('organization_id')
      .eq('id', user.id)
      .single()
    if (profile) setSelfOrgId(profile.organization_id)
  }, [router])

  const load = useCallback(async () => {
    if (!requestId || !carrierOrgId || !selfOrgId) return
    const supabase = createClient()

    const { data: msgs } = await supabase
      .from('messages')
      .select('id, sender_org_id, body, proposed_price, accepted, read, created_at')
      .eq('request_id', requestId)
      .eq('carrier_org_id', carrierOrgId)
      .order('created_at', { ascending: true })
    setMessages((msgs as MessageRow[] | null) ?? [])

    const unread = (msgs ?? []).filter((m) => m.sender_org_id !== selfOrgId && !m.read).map((m) => m.id)
    if (unread.length > 0) {
      await supabase.from('messages').update({ read: true }).in('id', unread)
    }

    const { data: req } = await supabase
      .from('shipment_requests')
      .select('origin_address, destination_address, requester_org_id')
      .eq('id', requestId)
      .single()
    if (req) {
      setOrigin(req.origin_address)
      setDestination(req.destination_address)
      const cpId = selfOrgId === carrierOrgId ? req.requester_org_id : carrierOrgId
      setCounterpartyId(cpId)
      const { data: org } = await supabase
        .from('organizations')
        .select('name, rating')
        .eq('id', cpId)
        .maybeSingle()
      if (org) {
        setCounterpartyName(org.name)
        setCounterpartyRating(org.rating)
      }
    }
  }, [requestId, carrierOrgId, selfOrgId])

  useEffect(() => { loadSelf() }, [loadSelf])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    if (!requestId || !carrierOrgId) return
    const supabase = createClient()
    const channel = supabase
      .channel(`chat-${requestId}-${carrierOrgId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages', filter: `request_id=eq.${requestId}` },
        (payload) => {
          const row = (payload.new ?? {}) as { carrier_org_id?: string }
          if (row.carrier_org_id === carrierOrgId) load()
        },
      )
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [requestId, carrierOrgId, load])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function send(payload: { body?: string; proposed_price?: number }) {
    if (!selfOrgId || !carrierOrgId) return false
    setSending(true)
    const supabase = createClient()
    const { error } = await supabase.from('messages').insert({
      request_id: requestId,
      carrier_org_id: carrierOrgId,
      sender_org_id: selfOrgId,
      body: payload.body ?? null,
      proposed_price: payload.proposed_price ?? null,
    })
    setSending(false)
    if (error) {
      toast.error('No se pudo enviar el mensaje', { description: error.message })
      return false
    }
    return true
  }

  async function handleSendText(e: React.FormEvent) {
    e.preventDefault()
    const body = text.trim()
    if (!body) return
    if (await send({ body })) {
      setText('')
    }
  }

  async function handleCounter() {
    const price = Number(counter)
    if (!price || price <= 0) {
      toast.error('Ingresa un precio válido')
      return
    }
    if (await send({ proposed_price: price })) {
      setCounter('')
      toast.success('Contraoferta enviada', { description: formatCurrency(price) })
    }
  }

  async function acceptCounter(id: string) {
    setActionId(id)
    const supabase = createClient()
    const { error } = await supabase.rpc('accept_counter', { message_uuid: id })
    setActionId(null)
    if (error) {
      toast.error('No se pudo aceptar', { description: error.message })
      return
    }
    toast.success('Contraoferta aceptada')
  }

  if (!requestId || !carrierOrgId || !selfOrgId) {
    return (
      <div className="flex items-center justify-center h-full p-8">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-border bg-card px-6 py-4 shrink-0">
        <button
          type="button"
          onClick={() => router.push('/messages')}
          className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-slate-100 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-black text-foreground truncate">
              {counterpartyName ?? 'Cargando…'}
            </h1>
            {counterpartyRating != null && (
              <span className="flex items-center gap-0.5 text-[10px] font-bold text-amber-500">
                <Star className="h-3 w-3 fill-current" />
                {formatRating(counterpartyRating)}
              </span>
            )}
            {counterpartyId && (
              <Link
                href={`/org/${counterpartyId}`}
                className="text-[10px] font-semibold text-muted-foreground hover:text-primary inline-flex items-center gap-1 ml-1"
              >
                <ExternalLink className="h-3 w-3" />
                Perfil
              </Link>
            )}
          </div>
          <p className="text-[10px] text-muted-foreground font-medium truncate">
            {origin} → {destination}
          </p>
        </div>
        <Link
          href={`/shipments/${requestId}`}
          className="text-[10px] font-bold text-primary hover:text-primary/80 transition-colors shrink-0"
        >
          Ver envío →
        </Link>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3.5">
        {messages === null ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center space-y-2">
              <MessageSquare className="h-10 w-10 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-foreground">Conversación iniciada</p>
              <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                Escribe un mensaje o propón una tarifa para comenzar la negociación.
              </p>
            </div>
          </div>
        ) : (
          messages.map((m) => {
            const mine = m.sender_org_id === selfOrgId
            const isCounter = m.proposed_price != null
            return (
              <div key={m.id} className={cn('flex w-full', mine ? 'justify-end' : 'justify-start')}>
                {isCounter ? (
                  <div className={cn(
                    'w-full max-w-[85%] rounded-2xl border p-4 space-y-3 shadow-sm',
                    mine ? 'border-amber-200 bg-amber-50/40 ml-auto' : 'border-blue-200 bg-blue-50/40 mr-auto'
                  )}>
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-700 uppercase tracking-wide">
                      <HandCoins className="h-4 w-4" />
                      <span>{mine ? 'Tu Propuesta' : 'Contraoferta Recibida'}</span>
                    </div>
                    <div className="flex items-baseline justify-between gap-4">
                      <p className="text-xl font-black text-slate-800">{formatCurrency(m.proposed_price!)}</p>
                      <p className="text-[10px] text-muted-foreground font-semibold">{formatDateTime(m.created_at)}</p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-dashed border-amber-200/60">
                      {m.accepted ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          <BadgeCheck className="h-3.5 w-3.5" />
                          Tarifa aceptada
                        </span>
                      ) : !mine ? (
                        <Button
                          size="sm"
                          variant="primary-round"
                          className="h-8 px-4 text-xs font-bold shadow-sm"
                          disabled={actionId !== null}
                          onClick={() => acceptCounter(m.id)}
                        >
                          {actionId === m.id ? 'Aceptando…' : 'Aceptar nuevo precio'}
                        </Button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                          Esperando respuesta del cliente
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="max-w-[80%] space-y-1">
                    <div className={cn(
                      'rounded-2xl px-4 py-2.5 text-sm shadow-sm font-medium',
                      mine
                        ? 'bg-primary text-primary-foreground rounded-tr-none'
                        : 'bg-white text-slate-800 border border-slate-100 rounded-tl-none'
                    )}>
                      <p className="leading-relaxed whitespace-pre-wrap">{m.body}</p>
                    </div>
                    <span className={cn('text-[9px] font-bold block uppercase tracking-wide px-1', mine ? 'text-right text-muted-foreground' : 'text-left text-muted-foreground')}>
                      {formatDateTime(m.created_at)}
                    </span>
                  </div>
                )}
              </div>
            )
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="shrink-0 border-t border-border bg-card px-6 py-4 space-y-3">
        <form onSubmit={handleSendText} className="flex gap-2">
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Escribe un mensaje…"
            maxLength={500}
            className="text-sm bg-white border-slate-200 focus-visible:ring-primary h-10 font-medium text-foreground"
          />
          <Button
            type="submit"
            size="icon"
            disabled={sending || !text.trim()}
            className="h-10 w-10 shrink-0 bg-primary hover:bg-primary/90 rounded-xl"
          >
            <Send className="h-4 w-4 text-white" />
          </Button>
        </form>

        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <span className="absolute left-3.5 top-2.5 text-xs font-bold text-muted-foreground">S/</span>
            <Input
              type="number"
              min={1}
              step="0.01"
              value={counter}
              onChange={(e) => setCounter(e.target.value)}
              placeholder="Proponer nueva tarifa"
              className="h-9 pl-8 text-xs font-medium bg-white border-slate-200"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={sending}
            onClick={handleCounter}
            className="h-9 text-xs font-bold hover:bg-amber-50 hover:text-amber-700 hover:border-amber-300 rounded-lg transition-colors shrink-0"
          >
            <HandCoins className="mr-1.5 h-3.5 w-3.5" />
            Enviar propuesta
          </Button>
        </div>
      </div>
    </div>
  )
}
