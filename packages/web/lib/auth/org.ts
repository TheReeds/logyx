import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'

export const getUserOrg = cache(async () => {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { supabase, user: null, profile: null, org: null }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, full_name, organization_id, organizations(id, name, type, ruc, rating, verified)')
    .eq('id', user.id)
    .single()

  const org = profile?.organizations ?? null

  return { supabase, user, profile, org }
})

export const getOrgById = cache(async (orgId: string) => {
  const supabase = await createClient()
  const { data: org } = await supabase
    .from('organizations')
    .select('id, name, type, ruc, verified, rating, created_at')
    .eq('id', orgId)
    .single()

  if (!org) return null

  const carrier = org.type === 'carrier'
    ? await supabase
        .from('carriers')
        .select('fleet_size, capacity_kg, base_rate_per_km, vehicle_types, service_zones, active')
        .eq('organization_id', orgId)
        .maybeSingle()
        .then((r) => r.data)
    : null

  const [{ count: carrierTotal }, { count: requesterTotal }] = await Promise.all([
    supabase.from('shipments').select('id', { count: 'exact', head: true }).eq('carrier_org_id', orgId),
    supabase.from('shipment_requests').select('id', { count: 'exact', head: true }).eq('requester_org_id', orgId),
  ])
  const totalShipments = (carrierTotal ?? 0) + (requesterTotal ?? 0)

  const [{ count: carrierDelivered }, { count: requesterDelivered }] = await Promise.all([
    supabase.from('shipments').select('id', { count: 'exact', head: true }).eq('carrier_org_id', orgId).eq('status', 'delivered'),
    supabase.from('shipment_requests').select('id', { count: 'exact', head: true }).eq('requester_org_id', orgId).eq('status', 'delivered'),
  ])
  const deliveredShipments = (carrierDelivered ?? 0) + (requesterDelivered ?? 0)

  const { data: reviews } = await supabase
    .from('reviews')
    .select('id, rating, punctuality, comment, created_at, organizations!reviews_reviewer_org_id_fkey(name)')
    .eq('reviewed_org_id', orgId)
    .order('created_at', { ascending: false })
    .limit(20)

  const totalReviews = reviews?.length ?? 0
  const avgPunctuality = totalReviews > 0
    ? reviews!.reduce((a, r) => a + r.punctuality, 0) / totalReviews
    : 0

  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
  reviews?.forEach((r) => {
    const star = Math.max(1, Math.min(5, Math.round(r.rating))) as 1 | 2 | 3 | 4 | 5
    distribution[star]++
  })

  return {
    org,
    carrier: carrier ?? null,
    stats: {
      totalShipments: totalShipments ?? 0,
      deliveredShipments: deliveredShipments ?? 0,
    },
    reviews: (reviews ?? []) as {
      id: string; rating: number; punctuality: number; comment: string | null
      created_at: string; organizations: { name: string } | null
    }[],
    totalReviews,
    avgPunctuality,
    distribution,
  }
})
