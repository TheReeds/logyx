import { useCallback, useState } from 'react'
import { ActivityIndicator, ScrollView, Text, View } from 'react-native'
import { useFocusEffect, useLocalSearchParams } from 'expo-router'
import { formatCurrency, formatDate, formatRating } from '@logyx/shared/utils/format'
import { ratingLabel } from '@logyx/shared/domain/reputation'
import type { OrganizationType } from '@logyx/shared/types/domain'
import { supabase } from '@/lib/supabase/client'
import { useOrg } from '@/lib/hooks/use-org'
import { StarRating } from '@/components/reputation/star-rating'

interface OrgProfile {
  id: string
  name: string
  type: OrganizationType
  ruc: string
  verified: boolean
  rating: number
  created_at: string
}

interface CarrierInfo {
  fleet_size: number
  capacity_kg: number
  base_rate_per_km: number | null
  vehicle_types: string[]
  service_zones: string[]
  active: boolean
}

interface OrgReview {
  id: string
  rating: number
  punctuality: number
  comment: string | null
  created_at: string
  organizations: { name: string } | null
}

const ORG_LABELS: Record<OrganizationType, string> = {
  pyme: 'PYME',
  carrier: 'Transportista',
  operator: 'Operador',
}

function getInitials(name: string) {
  return name.slice(0, 2).toUpperCase()
}

export default function OrgProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { org: selfOrg } = useOrg()
  const [org, setOrg] = useState<OrgProfile | null>(null)
  const [carrier, setCarrier] = useState<CarrierInfo | null>(null)
  const [reviews, setReviews] = useState<OrgReview[]>([])
  const [totalShipments, setTotalShipments] = useState(0)
  const [deliveredShipments, setDeliveredShipments] = useState(0)
  const [loading, setLoading] = useState(true)

  useFocusEffect(
    useCallback(() => {
      if (!id) return
      ;(async () => {
        setLoading(true)
        const { data: o } = await supabase
          .from('organizations')
          .select('id, name, type, ruc, verified, rating, created_at')
          .eq('id', id)
          .maybeSingle()
        if (!o) { setLoading(false); return }
        setOrg(o as OrgProfile)

        if (o.type === 'carrier') {
          const { data: c } = await supabase
            .from('carriers')
            .select('fleet_size, capacity_kg, base_rate_per_km, vehicle_types, service_zones, active')
            .eq('organization_id', id)
            .maybeSingle()
          setCarrier(c as CarrierInfo | null)
        }

        const [{ count: cCarrier }, { count: cRequester }] = await Promise.all([
          supabase.from('shipments').select('id', { count: 'exact', head: true }).eq('carrier_org_id', id),
          supabase.from('shipment_requests').select('id', { count: 'exact', head: true }).eq('requester_org_id', id),
        ])
        setTotalShipments((cCarrier ?? 0) + (cRequester ?? 0))

        const [{ count: dCarrier }, { count: dRequester }] = await Promise.all([
          supabase.from('shipments').select('id', { count: 'exact', head: true }).eq('carrier_org_id', id).eq('status', 'delivered'),
          supabase.from('shipment_requests').select('id', { count: 'exact', head: true }).eq('requester_org_id', id).eq('status', 'delivered'),
        ])
        setDeliveredShipments((dCarrier ?? 0) + (dRequester ?? 0))

        const { data: revs } = await supabase
          .from('reviews')
          .select('id, rating, punctuality, comment, created_at, organizations!reviews_reviewer_org_id_fkey(name)')
          .eq('reviewed_org_id', id)
          .order('created_at', { ascending: false })
          .limit(20)
        setReviews((revs as OrgReview[] | null) ?? [])
        setLoading(false)
      })()
    }, [id]),
  )

  if (loading || !org) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    )
  }

  const isSelf = selfOrg?.id === org.id
  const totalReviews = reviews.length
  const avgPunctuality = totalReviews > 0
    ? reviews.reduce((a, r) => a + r.punctuality, 0) / totalReviews
    : 0
  const efficiency = totalShipments > 0
    ? Math.round((deliveredShipments / totalShipments) * 100)
    : 0
  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
  reviews.forEach((r) => {
    const star = Math.max(1, Math.min(5, Math.round(r.rating))) as 1 | 2 | 3 | 4 | 5
    distribution[star]++
  })
  const getPct = (count: number) => totalReviews === 0 ? 0 : Math.round((count / totalReviews) * 100)

  return (
    <ScrollView className="flex-1 bg-gray-50" contentContainerClassName="p-5 pb-12">
      <View className="mb-4 flex-row items-start gap-4 rounded-xl border border-gray-200 bg-white p-4">
        <View className="h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 border border-gray-200">
          <Text className="text-lg font-black text-gray-700">{getInitials(org.name)}</Text>
        </View>
        <View className="flex-1">
          <View className="flex-row items-center gap-2 flex-wrap">
            <Text className="text-lg font-bold text-gray-900">{org.name}</Text>
            {org.verified && <Text className="text-xs text-emerald-600 font-semibold">✓ Verificado</Text>}
            {isSelf && <Text className="text-xs text-blue-600 font-semibold">Tu org.</Text>}
          </View>
          <Text className="mt-0.5 text-xs text-gray-500 uppercase font-semibold">
            {ORG_LABELS[org.type]}
          </Text>
          <Text className="text-xs text-gray-400 mt-0.5">
            RUC: {org.ruc} · Miembro desde {formatDate(org.created_at)}
          </Text>
        </View>
        <View className="items-center">
          <Text className="text-2xl font-black text-gray-900">{formatRating(org.rating)}</Text>
          <Text className="text-[10px] font-semibold text-gray-500">{ratingLabel(org.rating)}</Text>
        </View>
      </View>

      <View className="mb-4 flex-row gap-3">
        <View className="flex-1 items-center rounded-xl border border-gray-200 bg-white p-3">
          <Text className="text-lg font-black text-gray-900">{totalShipments}</Text>
          <Text className="text-[10px] font-semibold text-gray-500 uppercase">Envíos</Text>
        </View>
        <View className="flex-1 items-center rounded-xl border border-gray-200 bg-emerald-50 p-3">
          <Text className="text-lg font-black text-emerald-700">{deliveredShipments}</Text>
          <Text className="text-[10px] font-semibold text-emerald-600 uppercase">Entregados</Text>
        </View>
        <View className="flex-1 items-center rounded-xl border border-gray-200 bg-amber-50 p-3">
          <Text className="text-lg font-black text-amber-700">{efficiency}%</Text>
          <Text className="text-[10px] font-semibold text-amber-600 uppercase">Eficiencia</Text>
        </View>
      </View>

      {carrier && (
        <View className="mb-4 rounded-xl border border-gray-200 bg-white p-4">
          <Text className="mb-3 text-sm font-semibold text-gray-900">🚚 Flota</Text>
          <View className="gap-2">
            <View className="flex-row justify-between">
              <Text className="text-xs text-gray-500">Unidades</Text>
              <Text className="text-xs font-bold text-gray-900">{carrier.fleet_size}</Text>
            </View>
            <View className="flex-row justify-between">
              <Text className="text-xs text-gray-500">Capacidad</Text>
              <Text className="text-xs font-bold text-gray-900">{carrier.capacity_kg.toLocaleString('es-PE')} kg</Text>
            </View>
            {carrier.base_rate_per_km != null && (
              <View className="flex-row justify-between">
                <Text className="text-xs text-gray-500">Tarifa base</Text>
                <Text className="text-xs font-bold text-gray-900">{formatCurrency(carrier.base_rate_per_km)}/km</Text>
              </View>
            )}
            {carrier.vehicle_types.length > 0 && (
              <View className="flex-row flex-wrap gap-1 mt-1">
                {carrier.vehicle_types.map((v) => (
                  <View key={v} className="rounded-full bg-gray-100 px-2 py-0.5">
                    <Text className="text-[10px] font-medium text-gray-600">{v}</Text>
                  </View>
                ))}
              </View>
            )}
            <View className="flex-row justify-between pt-2 border-t border-gray-100 mt-2">
              <Text className="text-xs text-gray-500">Disponible</Text>
              <Text className={`text-xs font-bold ${carrier.active ? 'text-emerald-600' : 'text-gray-400'}`}>
                {carrier.active ? 'Activo' : 'Inactivo'}
              </Text>
            </View>
          </View>
        </View>
      )}

      <View className="mb-4 rounded-xl border border-gray-200 bg-white p-4">
        <Text className="mb-3 text-sm font-semibold text-gray-900">⭐ Reputación</Text>
        <View className="flex-row items-center gap-4 mb-4">
          <View className="items-center">
            <Text className="text-2xl font-black text-gray-900">{formatRating(org.rating)}</Text>
            <StarRating value={Math.round(org.rating)} size="sm" />
          </View>
          <View>
            <Text className="text-xs text-gray-500">{totalReviews} reseña{totalReviews === 1 ? '' : 's'}</Text>
            <Text className="text-xs text-gray-500">Puntualidad: {avgPunctuality.toFixed(1)}/5</Text>
          </View>
        </View>

        {totalReviews > 0 && (
          <View className="gap-1.5">
            {[5, 4, 3, 2, 1].map((stars) => {
              const count = distribution[stars as 1 | 2 | 3 | 4 | 5]
              const pct = getPct(count)
              return (
                <View key={stars} className="flex-row items-center gap-2">
                  <Text className="w-3 text-right text-xs font-bold text-gray-500">{stars}</Text>
                  <Text className="text-amber-400 text-xs">★</Text>
                  <View className="h-2 flex-1 bg-gray-100 rounded-full overflow-hidden">
                    <View className="h-full bg-amber-400 rounded-full" style={{ width: `${pct}%` }} />
                  </View>
                  <Text className="w-8 text-right text-xs font-semibold text-gray-500">{pct}%</Text>
                </View>
              )
            })}
          </View>
        )}
      </View>

      <Text className="mb-3 text-sm font-bold text-gray-900">
        Reseñas recibidas ({totalReviews})
      </Text>

      {totalReviews === 0 ? (
        <View className="items-center rounded-xl border border-dashed border-gray-300 p-8">
          <Text className="text-center text-sm text-gray-400">Sin reseñas por ahora.</Text>
        </View>
      ) : (
        reviews.map((r) => (
          <View key={r.id} className="mb-3 rounded-xl border border-gray-200 bg-white p-4">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <View className="h-8 w-8 items-center justify-center rounded-full bg-gray-100">
                  <Text className="text-xs font-black text-gray-700">
                    {getInitials(r.organizations?.name ?? 'Org')}
                  </Text>
                </View>
                <Text className="text-sm font-medium text-gray-900">
                  {r.organizations?.name ?? 'Organización'}
                </Text>
              </View>
              <Text className="text-[10px] text-gray-400 uppercase font-semibold">
                {formatDate(r.created_at)}
              </Text>
            </View>
            <View className="mt-2 flex-row items-center gap-3">
              <StarRating value={Math.round(r.rating)} size="sm" />
              <Text className="text-xs text-gray-500">Puntualidad: {r.punctuality}/5</Text>
            </View>
            {r.comment && (
              <View className="mt-2 rounded-xl bg-gray-50 p-3">
                <Text className="text-sm text-gray-700">&ldquo;{r.comment}&rdquo;</Text>
              </View>
            )}
          </View>
        ))
      )}
    </ScrollView>
  )
}
