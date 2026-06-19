'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { MarketplaceList } from './marketplace-list'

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

export function MarketplaceRealtime({
  initialRequests,
  isCarrier,
  org,
}: {
  initialRequests: RequestRow[]
  isCarrier: boolean
  org: { id: string }
}) {
  const [requests, setRequests] = useState(initialRequests)
  const [needsRefetch, setNeedsRefetch] = useState(false)
  const mounted = useRef(false)

  const refetch = useCallback(async () => {
    const supabase = createClient()
    const { data } = await supabase
      .from('shipment_requests')
      .select(
        'id, origin_address, destination_address, weight_kg, cargo_type, cargo_description, required_date, total_cost_estimate, requester_org_id, organizations(name, rating, verified), shipment_offers(id, offered_price, status, carrier_org_id)',
      )
      .eq('status', 'open')
      .order('required_date', { ascending: true })
    if (data) {
      setRequests(
        data
          .filter((r: any) => r.requester_org_id !== org.id)
          .map((r: any) => ({ ...r, shipment_offers: r.shipment_offers || [] })),
      )
    }
    setNeedsRefetch(false)
  }, [org.id])

  useEffect(() => {
    if (mounted.current) return
    mounted.current = true
    const supabase = createClient()
    const channel = supabase
      .channel('marketplace-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'shipment_requests', filter: 'status=eq.open' },
        () => setNeedsRefetch(true),
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'shipment_offers' },
        () => setNeedsRefetch(true),
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [])

  useEffect(() => {
    if (needsRefetch) refetch()
  }, [needsRefetch, refetch])

  return (
    <MarketplaceList openRequests={requests} isCarrier={isCarrier} org={org} />
  )
}
