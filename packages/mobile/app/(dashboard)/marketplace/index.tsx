import { useCallback, useEffect, useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { formatCurrency, formatDateTime, formatRating, formatWeight } from '@logyx/shared/utils/format'
import { CARGO_TYPE_LABELS } from '@logyx/shared/utils/cities'
import { OFFER_STATUS_LABELS } from '@logyx/shared/utils/status'
import { createOfferSchema } from '@logyx/shared/schemas/shipment'
import type { OfferStatus } from '@logyx/shared/types/domain'
import { supabase } from '@/lib/supabase/client'
import { useOrg } from '@/lib/hooks/use-org'
import { NegotiationThread } from '@/components/shipments/negotiation-thread'

interface MarketRequest {
  id: string
  origin_address: string
  destination_address: string
  weight_kg: number
  cargo_type: string
  cargo_description: string
  required_date: string
  total_cost_estimate: number | null
  requester_org_id: string
  organizations: { name: string; rating: number; verified: boolean }
  shipment_offers: Array<{ id: string; offered_price: number; status: OfferStatus; carrier_org_id: string }>
}

const inputClass = 'w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm'

export default function MarketplaceScreen() {
  const router = useRouter()
  const { org, loading: orgLoading } = useOrg()
  const [requests, setRequests] = useState<MarketRequest[] | null>(null)
  const [knownOrgIds, setKnownOrgIds] = useState<Set<string>>(new Set())
  const [refreshing, setRefreshing] = useState(false)
  const [offerTarget, setOfferTarget] = useState<MarketRequest | null>(null)

  const load = useCallback(async () => {
    if (!org) return
    const { data } = await supabase
      .from('shipment_requests')
      .select(
        'id, origin_address, destination_address, weight_kg, cargo_type, cargo_description, required_date, total_cost_estimate, requester_org_id, organizations(name, rating, verified), shipment_offers(id, offered_price, status, carrier_org_id)',
      )
      .eq('status', 'open')
      .order('required_date', { ascending: true })
    setRequests(((data as MarketRequest[] | null) ?? []).filter((r) => r.requester_org_id !== org.id))

    if (org.type === 'carrier') {
      const { data: shipments } = await supabase
        .from('shipments')
        .select('request_id, shipment_requests!inner(requester_org_id)')
        .eq('carrier_org_id', org.id)
      const ids = new Set(shipments?.map((s: any) => s.shipment_requests?.requester_org_id).filter(Boolean) ?? [])
      setKnownOrgIds(ids)
    }
  }, [org])

  useFocusEffect(
    useCallback(() => {
      load()
    }, [load]),
  )

  async function handleRefresh() {
    setRefreshing(true)
    await load()
    setRefreshing(false)
  }

  if (orgLoading || requests === null) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    )
  }

  const isCarrier = org?.type === 'carrier'

  return (
    <View className="flex-1 bg-gray-50">
      <FlatList
        data={requests}
        keyExtractor={(item) => item.id}
        contentContainerClassName="p-5 pb-12"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
        ListEmptyComponent={
          <View className="items-center rounded-xl border border-dashed border-gray-300 p-8">
            <Text className="text-center text-sm text-gray-400">
              No hay solicitudes abiertas por ahora. Desliza para actualizar.
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const myOffer = item.shipment_offers.find((o) => o.carrier_org_id === org?.id)
          const cargoLabel =
            CARGO_TYPE_LABELS[item.cargo_type as keyof typeof CARGO_TYPE_LABELS] ?? item.cargo_type
          return (
            <View className="mb-4 rounded-xl border border-gray-200 bg-white p-4">
              <View className="flex-row items-start justify-between">
                <Text className="flex-1 pr-2 text-sm font-semibold text-gray-900">
                  {item.origin_address} → {item.destination_address}
                </Text>
                {item.total_cost_estimate != null && (
                  <Text className="text-sm font-bold text-gray-900">
                    {formatCurrency(item.total_cost_estimate)}
                  </Text>
                )}
              </View>
              <Text className="mt-1 text-xs text-gray-500">
                {formatWeight(item.weight_kg)} · {cargoLabel} · recojo {formatDateTime(item.required_date)}
              </Text>
              <TouchableOpacity onPress={() => router.push(`/org/${item.requester_org_id}`)}>
                <Text className="mt-1 text-xs text-gray-400">
                  {item.organizations.name}
                  {item.organizations.verified && ' ✓'} · ⭐ {formatRating(item.organizations.rating)}
                  {knownOrgIds.has(item.requester_org_id) && <Text className="text-brand-600 font-semibold"> · Conocido</Text>}
                </Text>
              </TouchableOpacity>
              <Text className="mt-2 text-sm text-gray-600">{item.cargo_description}</Text>

              {isCarrier && (
                <View className="mt-3 border-t border-gray-100 pt-3">
                  {myOffer ? (
                    <>
                      <Text className="text-sm text-gray-500">
                        Ya ofertaste{' '}
                        <Text className="font-semibold text-gray-900">
                          {formatCurrency(myOffer.offered_price)}
                        </Text>{' '}
                        — {OFFER_STATUS_LABELS[myOffer.status]}
                      </Text>
                      {myOffer.status === 'pending' && org && (
                        <NegotiationThread
                          requestId={item.id}
                          carrierOrgId={org.id}
                          selfOrgId={org.id}
                          canNegotiate
                        />
                      )}
                    </>
                  ) : (
                    <TouchableOpacity
                      className="rounded-xl bg-brand-600 py-2.5"
                      onPress={() => setOfferTarget(item)}
                    >
                      <Text className="text-center text-sm font-semibold text-white">Enviar oferta</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </View>
          )
        }}
      />

      {offerTarget && org && (
        <OfferModal
          request={offerTarget}
          carrierOrgId={org.id}
          onClose={() => setOfferTarget(null)}
          onCreated={() => {
            setOfferTarget(null)
            load()
          }}
        />
      )}
    </View>
  )
}

function OfferModal({
  request,
  carrierOrgId,
  onClose,
  onCreated,
}: {
  request: MarketRequest
  carrierOrgId: string
  onClose: () => void
  onCreated: () => void
}) {
  const [priceText, setPriceText] = useState(
    request.total_cost_estimate != null ? String(request.total_cost_estimate) : '',
  )
  const [hoursText, setHoursText] = useState('24')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit() {
    setError(null)

    const parsed = createOfferSchema.safeParse({
      requestId: request.id,
      offeredPrice: Number(priceText),
      estimatedHours: Number(hoursText),
      notes: notes || undefined,
    })

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Revisa los datos de la oferta')
      return
    }

    setLoading(true)
    const { error: insertError } = await supabase.from('shipment_offers').insert({
      request_id: request.id,
      carrier_org_id: carrierOrgId,
      offered_price: parsed.data.offeredPrice,
      estimated_hours: parsed.data.estimatedHours,
      notes: parsed.data.notes ?? null,
      status: 'pending',
    })
    setLoading(false)

    if (insertError) {
      setError(
        insertError.code === '23505'
          ? 'Ya enviaste una oferta para esta solicitud'
          : 'No se pudo enviar la oferta. Intenta de nuevo.',
      )
      return
    }

    onCreated()
  }

  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        className="flex-1 justify-end bg-black/40"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View className="rounded-t-2xl bg-white p-5 pb-10">
          <Text className="text-base font-semibold text-gray-900">Enviar oferta</Text>
          <Text className="mt-1 text-xs text-gray-500" numberOfLines={1}>
            {request.origin_address} → {request.destination_address}
          </Text>

          <View className="mt-4 space-y-3">
            <View>
              <Text className="mb-1 text-sm font-medium text-gray-700">Precio ofrecido (S/)</Text>
              <TextInput
                className={inputClass}
                keyboardType="numeric"
                value={priceText}
                onChangeText={setPriceText}
              />
            </View>
            <View>
              <Text className="mb-1 text-sm font-medium text-gray-700">Tiempo estimado (horas)</Text>
              <TextInput
                className={inputClass}
                keyboardType="numeric"
                value={hoursText}
                onChangeText={setHoursText}
              />
            </View>
            <View>
              <Text className="mb-1 text-sm font-medium text-gray-700">Notas (opcional)</Text>
              <TextInput
                className={inputClass}
                placeholder="Ej. unidad refrigerada disponible"
                maxLength={300}
                value={notes}
                onChangeText={setNotes}
              />
            </View>

            {error && <Text className="text-sm text-red-500">{error}</Text>}

            <TouchableOpacity
              className="rounded-xl bg-brand-600 py-3"
              onPress={handleSubmit}
              disabled={loading}
            >
              <Text className="text-center text-sm font-semibold text-white">
                {loading ? 'Enviando…' : 'Confirmar oferta'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity className="py-2" onPress={onClose}>
              <Text className="text-center text-sm text-gray-500">Cancelar</Text>
            </TouchableOpacity>
            <Text className="text-center text-xs text-gray-400">
              La oferta expira automáticamente en 48 horas.
            </Text>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}
