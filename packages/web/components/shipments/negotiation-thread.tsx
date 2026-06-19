'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { formatCurrency, formatDateTime, formatRating } from '@logyx/shared/utils/format'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { MessageSquare, Send, HandCoins, Check, X, ShieldAlert, BadgeCheck, ExternalLink, Star, Building } from 'lucide-react'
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

export function NegotiationThread({
  requestId,
  carrierOrgId,
  selfOrgId,
  canNegotiate,
}: {
  requestId: string
  carrierOrgId: string
  selfOrgId: string
  /** true mientras la solicitud está abierta y la oferta pendiente */
  canNegotiate: boolean
}) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<MessageRow[] | null>(null)
  const [text, setText] = useState('')
  const [counter, setCounter] = useState('')
  const [sending, setSending] = useState(false)
  const [actionId, setActionId] = useState<string | null>(null)
  const [counterpartyName, setCounterpartyName] = useState<string | null>(null)
  const [counterpartyRating, setCounterpartyRating] = useState<number | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  const counterpartyOrgId = selfOrgId === carrierOrgId ? null : carrierOrgId

  const load = useCallback(async () => {
    const supabase = createClient()
    const { data } = await supabase
      .from('messages')
      .select('id, sender_org_id, body, proposed_price, accepted, read, created_at')
      .eq('request_id', requestId)
      .eq('carrier_org_id', carrierOrgId)
      .order('created_at', { ascending: true })
    const rows = (data as MessageRow[] | null) ?? []
    setMessages(rows)

    const unread = rows.filter((m) => m.sender_org_id !== selfOrgId && !m.read).map((m) => m.id)
    if (unread.length > 0) {
      await supabase.from('messages').update({ read: true }).in('id', unread)
    }
  }, [requestId, carrierOrgId, selfOrgId])

  useEffect(() => {
    if (!open) return
    load()
    const supabase = createClient()

    if (counterpartyOrgId) {
      supabase
        .from('organizations')
        .select('name, rating')
        .eq('id', counterpartyOrgId)
        .maybeSingle()
        .then(({ data }) => {
          if (data) {
            setCounterpartyName(data.name)
            setCounterpartyRating(data.rating)
          }
        })
    }
    const channel = supabase
      .channel(`msg-${requestId}-${carrierOrgId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages', filter: `request_id=eq.${requestId}` },
        (payload) => {
          const row = (payload.new ?? {}) as { carrier_org_id?: string }
          if (row.carrier_org_id === carrierOrgId) load()
        },
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [open, requestId, carrierOrgId, load])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function send(payload: { body?: string; proposed_price?: number }) {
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
      load()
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
      load()
    }
  }

  async function acceptCounter(id: string) {
    setActionId(id)
    const supabase = createClient()
    const { error } = await supabase.rpc('accept_counter', { message_uuid: id })
    setActionId(null)
    if (error) {
      toast.error('No se pudo aceptar la contraoferta', { description: error.message })
      return
    }
    toast.success('Contraoferta aceptada', { description: 'El precio del envío ha sido actualizado.' })
    load()
  }

  const unreadCount = (messages ?? []).filter((m) => m.sender_org_id !== selfOrgId && !m.read).length

  if (!open) {
    return (
      <Button
        variant="outline"
        size="sm"
        className="mt-3 text-xs font-semibold hover:border-primary hover:text-primary transition-all duration-200 rounded-full"
        onClick={() => setOpen(true)}
      >
        <MessageSquare className="mr-1.5 h-3.5 w-3.5" />
        Negociar tarifa / Chat
        {unreadCount > 0 && (
          <span className="ml-2 rounded-full bg-destructive px-1.5 py-0.5 text-[9px] font-black text-destructive-foreground animate-pulse">
            {unreadCount}
          </span>
        )}
      </Button>
    )
  }

  return (
    <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/50 p-4 shadow-sm space-y-4 animate-in fade-in duration-200">
      {/* Chat Header */}
      <div className="flex items-center justify-between pb-2.5 border-b border-slate-200/60">
        <div className="flex items-center gap-2 min-w-0">
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <div className="min-w-0">
            <span className="text-xs font-black text-slate-700 tracking-wider uppercase block">Negociación Directa</span>
            {counterpartyName && counterpartyOrgId && (
              <Link
                href={`/org/${counterpartyOrgId}`}
                className="text-[10px] font-semibold text-muted-foreground hover:text-primary inline-flex items-center gap-1"
              >
                <Building className="h-3 w-3" />
                {counterpartyName}
                {counterpartyRating != null && (
                  <span className="text-amber-500">★ {formatRating(counterpartyRating)}</span>
                )}
                <ExternalLink className="h-2.5 w-2.5" />
              </Link>
            )}
          </div>
        </div>
        <button
          type="button"
          className="text-xs font-bold text-muted-foreground hover:text-foreground transition-colors p-1 shrink-0"
          onClick={() => setOpen(false)}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Messages List Area */}
      <div className="max-h-72 space-y-3.5 overflow-y-auto pr-1">
        {messages === null ? (
          <p className="text-xs text-muted-foreground italic p-4 text-center">Cargando historial de negociación…</p>
        ) : messages.length === 0 ? (
          <div className="py-8 text-center space-y-2">
            <MessageSquare className="h-8 w-8 text-slate-300 mx-auto" />
            <p className="text-xs font-semibold text-slate-600">Negociación iniciada</p>
            <p className="text-[10px] text-muted-foreground max-w-xs mx-auto">
              Escribe un mensaje o propón una contraoferta formal con un nuevo precio.
            </p>
          </div>
        ) : (
          messages.map((m) => {
            const mine = m.sender_org_id === selfOrgId
            const isCounter = m.proposed_price != null
            return (
              <div key={m.id} className={cn('flex w-full', mine ? 'justify-end' : 'justify-start')}>
                {isCounter ? (
                  /* Counteroffer bubble design */
                  <div className={cn(
                    'w-full max-w-[85%] rounded-2xl border p-4 space-y-3 shadow-sm',
                    mine 
                      ? 'border-amber-200 bg-amber-50/40 ml-auto' 
                      : 'border-blue-200 bg-blue-50/40 mr-auto'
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
                      ) : !mine && canNegotiate ? (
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
                          {mine ? 'Esperando respuesta del cliente' : 'Pendiente de decisión'}
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  /* Standard Chat bubble design */
                  <div className="max-w-[80%] space-y-1">
                    <div
                      className={cn(
                        'rounded-2xl px-4 py-2.5 text-sm shadow-sm font-medium',
                        mine
                          ? 'bg-primary text-primary-foreground rounded-tr-none'
                          : 'bg-white text-slate-800 border border-slate-100 rounded-tl-none'
                      )}
                    >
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

      {/* Input Message Form */}
      <form onSubmit={handleSendText} className="flex gap-2">
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Escribe un mensaje de negociación…"
          maxLength={500}
          className="text-xs bg-white border-slate-200 focus-visible:ring-primary h-9 font-semibold text-foreground"
        />
        <Button 
          type="submit" 
          size="icon" 
          disabled={sending || !text.trim()} 
          className="h-9 w-9 shrink-0 bg-primary hover:bg-primary/90 rounded-xl"
        >
          <Send className="h-3.5 w-3.5 text-white" />
        </Button>
      </form>

      {/* Proposal Row */}
      {canNegotiate && (
        <div className="flex items-center gap-2 border-t border-slate-200/60 pt-3.5 mt-2">
          <div className="relative flex-1">
            <span className="absolute left-3.5 top-2 text-xs font-bold text-muted-foreground">S/</span>
            <Input
              type="number"
              min={1}
              step="0.01"
              value={counter}
              onChange={(e) => setCounter(e.target.value)}
              placeholder="Proponer nueva tarifa"
              className="h-8 pl-8 text-xs font-semibold bg-white border-slate-200"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={sending}
            onClick={handleCounter}
            className="h-8 text-xs font-bold hover:bg-amber-50 hover:text-amber-700 hover:border-amber-300 rounded-lg transition-colors shrink-0"
          >
            <HandCoins className="mr-1.5 h-3.5 w-3.5" />
            Enviar propuesta
          </Button>
        </div>
      )}
    </div>
  )
}
