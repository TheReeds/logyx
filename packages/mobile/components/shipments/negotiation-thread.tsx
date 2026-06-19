import { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, Alert, Text, TextInput, TouchableOpacity, View } from 'react-native'
import { useRouter } from 'expo-router'
import { formatCurrency, formatDateTime, formatRating } from '@logyx/shared/utils/format'
import { supabase } from '@/lib/supabase/client'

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
  canNegotiate: boolean
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<MessageRow[] | null>(null)
  const [text, setText] = useState('')
  const [counter, setCounter] = useState('')
  const [sending, setSending] = useState(false)
  const [actionId, setActionId] = useState<string | null>(null)
  const [counterpartyName, setCounterpartyName] = useState<string | null>(null)
  const [counterpartyRating, setCounterpartyRating] = useState<number | null>(null)
  const counterpartyOrgId = selfOrgId === carrierOrgId ? null : carrierOrgId

  const load = useCallback(async () => {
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

  async function send(payload: { body?: string; proposed_price?: number }) {
    setSending(true)
    const { error } = await supabase.from('messages').insert({
      request_id: requestId,
      carrier_org_id: carrierOrgId,
      sender_org_id: selfOrgId,
      body: payload.body ?? null,
      proposed_price: payload.proposed_price ?? null,
    })
    setSending(false)
    if (error) {
      Alert.alert('No se pudo enviar', error.message)
      return false
    }
    return true
  }

  async function sendText() {
    const body = text.trim()
    if (!body) return
    if (await send({ body })) {
      setText('')
      load()
    }
  }

  async function sendCounter() {
    const price = Number(counter)
    if (!price || price <= 0) {
      Alert.alert('Precio inválido', 'Ingresa un monto mayor a 0.')
      return
    }
    if (await send({ proposed_price: price })) {
      setCounter('')
      load()
    }
  }

  async function acceptCounter(messageId: string) {
    setActionId(messageId)
    const { error } = await supabase.rpc('accept_counter', { message_uuid: messageId })
    setActionId(null)
    if (error) {
      Alert.alert('No se pudo aceptar', error.message)
      return
    }
    Alert.alert('Contraoferta aceptada', 'El precio de la oferta fue actualizado.')
    load()
  }

  const unreadCount = (messages ?? []).filter((m) => m.sender_org_id !== selfOrgId && !m.read).length

  if (!open) {
    return (
      <TouchableOpacity
        className="mt-3 flex-row items-center justify-center rounded-xl border border-gray-300 bg-white py-2.5"
        onPress={() => setOpen(true)}
      >
        <Text className="text-sm font-medium text-gray-700">💬 Negociar / Chat</Text>
        {unreadCount > 0 && (
          <View className="ml-2 rounded-full bg-red-500 px-2 py-0.5">
            <Text className="text-xs font-bold text-white">{unreadCount}</Text>
          </View>
        )}
      </TouchableOpacity>
    )
  }

  return (
    <View className="mt-3 rounded-xl border border-gray-200 bg-gray-50 p-3">
      <View className="mb-2 flex-row items-center justify-between">
        <View className="flex-1">
          <Text className="text-xs font-medium text-gray-500">Negociación</Text>
          {counterpartyName && counterpartyOrgId && (
            <TouchableOpacity onPress={() => router.push(`/org/${counterpartyOrgId}`)}>
              <Text className="text-[10px] font-semibold text-gray-500">
                {counterpartyName}
                {counterpartyRating != null && ` ★ ${formatRating(counterpartyRating)}`}
              </Text>
            </TouchableOpacity>
          )}
        </View>
        <Text className="text-xs text-gray-500" onPress={() => setOpen(false)}>
          Cerrar
        </Text>
      </View>

      {messages === null ? (
        <ActivityIndicator color="#2563eb" />
      ) : messages.length === 0 ? (
        <Text className="py-4 text-center text-xs text-gray-400">
          Aún no hay mensajes. Escribe o envía una contraoferta para negociar.
        </Text>
      ) : (
        <View className="gap-2">
          {messages.map((m) => {
            const mine = m.sender_org_id === selfOrgId
            const isCounter = m.proposed_price != null
            return (
              <View key={m.id} className={mine ? 'items-end' : 'items-start'}>
                <View
                  className={`max-w-[85%] rounded-xl px-3 py-2 ${
                    isCounter
                      ? 'border border-brand-300 bg-brand-50'
                      : mine
                        ? 'bg-brand-600'
                        : 'bg-white'
                  }`}
                >
                  {isCounter ? (
                    <View>
                      <Text className="text-sm font-semibold text-gray-900">
                        🤝 Contraoferta: {formatCurrency(m.proposed_price!)}
                      </Text>
                      {m.accepted ? (
                        <Text className="mt-1 text-xs text-gray-500">✓ Aceptada</Text>
                      ) : !mine && canNegotiate ? (
                        <TouchableOpacity
                          className="mt-2 rounded-lg bg-brand-600 px-3 py-1.5"
                          disabled={actionId !== null}
                          onPress={() => acceptCounter(m.id)}
                        >
                          <Text className="text-center text-xs font-semibold text-white">
                            {actionId === m.id ? 'Aceptando…' : 'Aceptar precio'}
                          </Text>
                        </TouchableOpacity>
                      ) : (
                        <Text className="mt-1 text-xs text-gray-500">
                          {mine ? 'Esperando respuesta…' : 'Pendiente'}
                        </Text>
                      )}
                    </View>
                  ) : (
                    <Text className={`text-sm ${mine ? 'text-white' : 'text-gray-800'}`}>{m.body}</Text>
                  )}
                  <Text className={`mt-0.5 text-[10px] ${mine && !isCounter ? 'text-white/70' : 'text-gray-400'}`}>
                    {formatDateTime(m.created_at)}
                  </Text>
                </View>
              </View>
            )
          })}
        </View>
      )}

      <View className="mt-3 flex-row gap-2">
        <TextInput
          className="flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          value={text}
          onChangeText={setText}
          placeholder="Escribe un mensaje…"
          maxLength={500}
        />
        <TouchableOpacity
          className="rounded-lg bg-brand-600 px-4 py-2"
          disabled={sending || !text.trim()}
          onPress={sendText}
        >
          <Text className="text-sm font-semibold text-white">Enviar</Text>
        </TouchableOpacity>
      </View>

      {canNegotiate && (
        <View className="mt-2 flex-row gap-2">
          <TextInput
            className="flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
            value={counter}
            onChangeText={setCounter}
            placeholder="Proponer precio (S/)"
            keyboardType="numeric"
          />
          <TouchableOpacity
            className="rounded-lg border border-brand-600 px-4 py-2"
            disabled={sending}
            onPress={sendCounter}
          >
            <Text className="text-sm font-semibold text-brand-600">🤝 Contraofertar</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  )
}
