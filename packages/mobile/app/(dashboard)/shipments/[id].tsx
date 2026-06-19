import { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, Alert, ScrollView, Text, TouchableOpacity, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { formatCurrency, formatDateTime, formatWeight } from '@logyx/shared/utils/format'
import { CARGO_TYPE_LABELS } from '@logyx/shared/utils/cities'
import { OFFER_STATUS_LABELS } from '@logyx/shared/utils/status'
import type { OfferStatus, ShipmentStatus } from '@logyx/shared/types/domain'
import { supabase } from '@/lib/supabase/client'
import { useOrg } from '@/lib/hooks/use-org'
import { StatusBadge } from '@/components/status-badge'
import { ShipmentTracker } from '@/components/shipments/shipment-tracker'
import { ReviewForm } from '@/components/shipments/review-form'
import { DocumentsPanel } from '@/components/shipments/documents-panel'
import { IncidentPanel } from '@/components/shipments/incident-panel'
import { RouteMap } from '@/components/route-map'
import { ConsolidationCard } from '@/components/shipments/consolidation-card'
import { ReputationBadge } from '@/components/reputation/reputation-badge'
import { NegotiationThread } from '@/components/shipments/negotiation-thread'

interface RequestRow {
  id: string
  requester_org_id: string
  origin_address: string
  destination_address: string
  origin_lat: number | null
  origin_lng: number | null
  destination_lat: number | null
  destination_lng: number | null
  weight_kg: number
  cargo_type: string
  cargo_description: string
  required_date: string
  status: ShipmentStatus
  total_cost_estimate: number | null
}

interface OfferRow {
  id: string
  carrier_org_id: string
  offered_price: number
  estimated_hours: number
  notes: string | null
  status: OfferStatus
  organizations: {
    name: string
    rating: number
    verified: boolean
    carriers: { capacity_kg: number; vehicle_types: string[] } | null
  }
}

interface ShipmentRow {
  id: string
  carrier_org_id: string
  tracking_code: string
  status: ShipmentStatus
  started_at: string | null
  delivered_at: string | null
}

export default function RequestDetailScreen() {
  const router = useRouter()
  const { id } = useLocalSearchParams<{ id: string }>()
  const { org } = useOrg()
  const [request, setRequest] = useState<RequestRow | null>(null)
  const [shipment, setShipment] = useState<ShipmentRow | null>(null)
  const [offers, setOffers] = useState<OfferRow[] | null>(null)
  const [reviewTarget, setReviewTarget] = useState<{ id: string; name: string } | null>(null)
  const [alreadyReviewed, setAlreadyReviewed] = useState(false)
  const [actionId, setActionId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!id) return
    const { data: req } = await supabase
      .from('shipment_requests')
      .select('id, requester_org_id, origin_address, destination_address, origin_lat, origin_lng, destination_lat, destination_lng, weight_kg, cargo_type, cargo_description, required_date, status, total_cost_estimate')
      .eq('id', id)
      .maybeSingle()
    setRequest((req as RequestRow | null) ?? null)

    const { data: shp } = await supabase
      .from('shipments')
      .select('id, carrier_org_id, tracking_code, status, started_at, delivered_at')
      .eq('request_id', id)
      .maybeSingle()
    setShipment((shp as ShipmentRow | null) ?? null)

    const { data: offerRows } = await supabase
      .from('shipment_offers')
      .select('id, carrier_org_id, offered_price, estimated_hours, notes, status, organizations(name, rating, verified, carriers(capacity_kg, vehicle_types))')
      .eq('request_id', id)
      .order('offered_price', { ascending: true })
    setOffers((offerRows as OfferRow[] | null) ?? [])

    // Calificación post-entrega: el participante califica a la contraparte
    const myOrg = org?.id
    if (shp && shp.status === 'delivered' && req && myOrg) {
      const reviewedOrgId =
        myOrg === req.requester_org_id
          ? shp.carrier_org_id
          : myOrg === shp.carrier_org_id
            ? req.requester_org_id
            : null
      if (reviewedOrgId) {
        const [{ data: reviewedOrg }, { data: existing }] = await Promise.all([
          supabase.from('organizations').select('name').eq('id', reviewedOrgId).maybeSingle(),
          supabase
            .from('reviews')
            .select('id')
            .eq('shipment_id', shp.id)
            .eq('reviewer_org_id', myOrg)
            .maybeSingle(),
        ])
        setReviewTarget({ id: reviewedOrgId, name: reviewedOrg?.name ?? 'la contraparte' })
        setAlreadyReviewed(existing != null)
      } else {
        setReviewTarget(null)
      }
    } else {
      setReviewTarget(null)
    }
  }, [id, org?.id])

  useEffect(() => {
    load()

    // Ofertas nuevas en tiempo real
    const channel = supabase
      .channel(`offers-${id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'shipment_offers', filter: `request_id=eq.${id}` },
        () => load(),
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [id, load])

  async function handleAction(offerId: string, action: 'accept' | 'reject') {
    setActionId(offerId)
    setError(null)
    const { error: rpcError } =
      action === 'accept'
        ? await supabase.rpc('accept_offer', { offer_uuid: offerId })
        : await supabase.rpc('reject_offer', { offer_uuid: offerId })

    if (rpcError) {
      setError(rpcError.message)
    } else if (action === 'accept') {
      Alert.alert('Oferta aceptada', 'Se creó el envío con su código de tracking.')
    }
    await load()
    setActionId(null)
  }

  if (!request || offers === null) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    )
  }

  const isOwner = org?.id === request.requester_org_id
  const canDecide = isOwner && request.status === 'open'
  const cargoLabel =
    CARGO_TYPE_LABELS[request.cargo_type as keyof typeof CARGO_TYPE_LABELS] ?? request.cargo_type

  return (
    <ScrollView className="flex-1 bg-gray-50" contentContainerClassName="p-5 pb-12">
      <View className="rounded-xl border border-gray-200 bg-white p-4">
        <View className="flex-row items-start justify-between">
          <Text className="flex-1 pr-2 text-base font-bold text-gray-900">
            {request.origin_address} → {request.destination_address}
          </Text>
          <StatusBadge status={request.status} />
        </View>
        <Text className="mt-1 text-xs text-gray-500">
          {formatWeight(request.weight_kg)} · {cargoLabel} · recojo {formatDateTime(request.required_date)}
        </Text>
        <Text className="mt-2 text-sm text-gray-700">{request.cargo_description}</Text>
        <View className="mt-2 flex-row flex-wrap gap-x-4">
          {request.total_cost_estimate != null && (
            <Text className="text-xs text-gray-500">
              Estimado: <Text className="font-semibold text-gray-900">{formatCurrency(request.total_cost_estimate)}</Text>
            </Text>
          )}
        </View>
      </View>

      {request.origin_lat != null && request.destination_lat != null && (
        <View className="mt-4">
          <RouteMap
            origin={{ lat: request.origin_lat, lng: request.origin_lng! }}
            destination={{ lat: request.destination_lat, lng: request.destination_lng! }}
          />
        </View>
      )}

      {isOwner && org && (
        <View className="mt-4">
          <ConsolidationCard requestId={request.id} selfOrgId={org.id} />
        </View>
      )}

      {shipment && (
        <View className="mt-4">
          <ShipmentTracker
            shipmentId={shipment.id}
            trackingCode={shipment.tracking_code}
            initialStatus={shipment.status}
            initialStartedAt={shipment.started_at}
            initialDeliveredAt={shipment.delivered_at}
            isCarrier={org?.id === shipment.carrier_org_id}
          />
        </View>
      )}

      {shipment && (isOwner || org?.id === shipment.carrier_org_id) && (
        <View className="mt-4">
          <DocumentsPanel shipmentId={shipment.id} />
        </View>
      )}

      {shipment && org && (isOwner || org.id === shipment.carrier_org_id) && (
        <View className="mt-4">
          <IncidentPanel shipmentId={shipment.id} selfOrgId={org.id} />
        </View>
      )}

      {reviewTarget && (
        <View className="mt-4">
          {alreadyReviewed ? (
            <View className="rounded-xl border border-gray-200 bg-white p-4">
              <Text className="text-sm text-gray-500">✓ Ya calificaste este envío.</Text>
            </View>
          ) : (
            <ReviewForm
              shipmentId={shipment!.id}
              reviewedOrgId={reviewTarget.id}
              reviewedOrgName={reviewTarget.name}
              onSubmitted={() => {
                setAlreadyReviewed(true)
                load()
              }}
            />
          )}
        </View>
      )}

      <Text className="mb-3 mt-6 text-sm font-semibold text-gray-900">
        Ofertas recibidas ({offers.length})
      </Text>

      {error && <Text className="mb-3 text-sm text-red-500">{error}</Text>}

      {offers.length === 0 ? (
        <View className="items-center rounded-xl border border-dashed border-gray-300 p-6">
          <Text className="text-center text-sm text-gray-400">
            Aún no hay ofertas. Los transportistas verán tu solicitud en el marketplace.
          </Text>
        </View>
      ) : (
        offers.map((offer) => (
          <View key={offer.id} className="mb-3 rounded-xl border border-gray-200 bg-white p-4">
            <View className="flex-row items-center justify-between">
              <View className="flex-1 pr-2">
                <TouchableOpacity onPress={() => router.push(`/org/${offer.carrier_org_id}`)}>
                  <Text className="text-sm font-medium text-gray-900">
                    {offer.organizations.name}
                    {offer.organizations.verified && ' ✓'}
                  </Text>
                </TouchableOpacity>
                <View className="mt-0.5 flex-row items-center gap-2">
                  <ReputationBadge rating={offer.organizations.rating} />
                  <Text className="text-xs text-gray-500">· {offer.estimated_hours} h estimadas</Text>
                </View>
              </View>
              <View className="items-end">
                <Text className="text-base font-bold text-gray-900">
                  {formatCurrency(offer.offered_price)}
                </Text>
                <Text className="text-xs text-gray-500">{OFFER_STATUS_LABELS[offer.status]}</Text>
              </View>
            </View>

            {offer.organizations.carriers &&
              (offer.organizations.carriers.capacity_kg > 0 ||
                offer.organizations.carriers.vehicle_types.length > 0) && (
                <Text className="mt-2 text-xs text-gray-500">
                  🚚 Capacidad {offer.organizations.carriers.capacity_kg.toLocaleString('es-PE')} kg
                  {offer.organizations.carriers.vehicle_types.length > 0 &&
                    ` · ${offer.organizations.carriers.vehicle_types.length} tipo(s)`}
                </Text>
              )}

            {offer.notes && <Text className="mt-2 text-sm text-gray-600">{offer.notes}</Text>}

            {canDecide && offer.status === 'pending' && (
              <View className="mt-3 flex-row gap-2">
                <TouchableOpacity
                  className="flex-1 rounded-xl bg-brand-600 py-2.5"
                  disabled={actionId !== null}
                  onPress={() => handleAction(offer.id, 'accept')}
                >
                  <Text className="text-center text-sm font-semibold text-white">
                    {actionId === offer.id ? 'Procesando…' : 'Aceptar'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  className="flex-1 rounded-xl border border-gray-300 bg-white py-2.5"
                  disabled={actionId !== null}
                  onPress={() => handleAction(offer.id, 'reject')}
                >
                  <Text className="text-center text-sm font-medium text-gray-700">Rechazar</Text>
                </TouchableOpacity>
              </View>
            )}

            {isOwner && (offer.status === 'pending' || offer.status === 'accepted') && org && (
              <NegotiationThread
                requestId={request.id}
                carrierOrgId={offer.carrier_org_id}
                selfOrgId={org.id}
                canNegotiate={canDecide && offer.status === 'pending'}
              />
            )}
          </View>
        ))
      )}
    </ScrollView>
  )
}
