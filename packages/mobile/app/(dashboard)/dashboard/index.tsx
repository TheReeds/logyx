import { useCallback, useState } from 'react'
import { ActivityIndicator, ScrollView, Text, View } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { formatCurrency, formatRating } from '@logyx/shared/utils/format'
import { ratingLabel } from '@logyx/shared/domain/reputation'
import type { ShipmentStatus } from '@logyx/shared/types/domain'
import { supabase } from '@/lib/supabase/client'
import { useOrg } from '@/lib/hooks/use-org'

const ACTIVE: ShipmentStatus[] = ['matched', 'pending', 'picked_up', 'in_transit']

function Stat({ label, value, hint }: { label: string; value: string; hint?: string | undefined }) {
  return (
    <View className="mb-3 w-[48%] rounded-xl border border-gray-200 bg-white p-4">
      <Text className="text-xs font-medium uppercase text-gray-400">{label}</Text>
      <Text className="mt-1 text-2xl font-bold text-gray-900">{value}</Text>
      {hint ? <Text className="mt-0.5 text-xs text-gray-500">{hint}</Text> : null}
    </View>
  )
}

export default function DashboardScreen() {
  const { org } = useOrg()
  const router = useRouter()
  const [rating, setRating] = useState<number | null>(null)
  const [stats, setStats] = useState<{ label: string; value: string; hint?: string }[]>([])

  const load = useCallback(async () => {
    if (!org) return
    const { data: orgRow } = await supabase.from('organizations').select('rating').eq('id', org.id).maybeSingle()
    setRating(orgRow?.rating ?? 0)

    if (org.type === 'carrier') {
      const { data } = await supabase.from('shipments').select('status, shipment_offers(offered_price)')
      const list = data ?? []
      const active = list.filter((s) => ACTIVE.includes(s.status)).length
      const delivered = list.filter((s) => s.status === 'delivered')
      const earnings = delivered.reduce((sum, s) => sum + (s.shipment_offers?.offered_price ?? 0), 0)
      setStats([
        { label: 'En curso', value: String(active) },
        { label: 'Entregados', value: String(delivered.length) },
        { label: 'Ingresos', value: formatCurrency(earnings) },
      ])
    } else {
      const { data } = await supabase.from('shipment_requests').select('status, total_cost_estimate')
      const list = data ?? []
      const open = list.filter((r) => r.status === 'open').length
      const active = list.filter((r) => ACTIVE.includes(r.status)).length
      const delivered = list.filter((r) => r.status === 'delivered')
      const spend = delivered.reduce((sum, r) => sum + (r.total_cost_estimate ?? 0), 0)
      setStats([
        { label: 'Abiertas', value: String(open) },
        { label: 'En curso', value: String(active) },
        { label: 'Entregados', value: String(delivered.length) },
        { label: 'Costo acum.', value: formatCurrency(spend) },
      ])
    }
  }, [org])

  useFocusEffect(
    useCallback(() => {
      load()
    }, [load]),
  )

  if (rating === null) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    )
  }

  return (
    <ScrollView className="flex-1 bg-gray-50" contentContainerClassName="p-5 pb-12">
      <Text className="mb-1 text-2xl font-bold text-gray-900">Hola, {org?.name}</Text>
      <Text className="mb-5 text-sm text-gray-500">Resumen de tu actividad en LOGYX.</Text>

      <View className="flex-row flex-wrap justify-between">
        <Stat label="Reputación" value={formatRating(rating)} hint={ratingLabel(rating)} />
        {stats.map((s) => (
          <Stat key={s.label} label={s.label} value={s.value} hint={s.hint} />
        ))}
      </View>

      <Text
        className="mt-4 text-center text-sm font-medium text-brand-600"
        onPress={() => router.push('/shipments')}
      >
        {org?.type === 'carrier' ? 'Ver mis envíos →' : 'Ver mis solicitudes →'}
      </Text>
    </ScrollView>
  )
}
