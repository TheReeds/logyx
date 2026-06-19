'use client'

import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import { formatDuration, type RouteResult } from '@logyx/shared/utils/route'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { MapPin, Route as RouteIcon, Clock } from 'lucide-react'

interface Point {
  lat: number
  lng: number
}

const LeafletMap = dynamic(() => import('./leaflet-map'), {
  ssr: false,
  loading: () => <Skeleton className="h-[300px] w-full" />,
})

export function RouteMap({ origin, destination }: { origin: Point; destination: Point }) {
  const [route, setRoute] = useState<RouteResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const supabase = createClient()
    supabase.functions
      .invoke('ors-route', { body: { origin, destination } })
      .then(({ data, error: fnError }) => {
        if (!active) return
        if (fnError || !data || (data as { error?: string }).error) {
          setError('No se pudo cargar la ruta real.')
          return
        }
        setRoute(data as RouteResult)
      })
    return () => {
      active = false
    }
  }, [origin.lat, origin.lng, destination.lat, destination.lng])

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm">
          <MapPin className="h-4 w-4 text-primary" />
          Ruta
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {route && (
          <div className="flex flex-wrap gap-4 text-sm">
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <RouteIcon className="h-3.5 w-3.5" />
              Distancia real: <span className="font-semibold text-foreground">{route.distance_km} km</span>
            </span>
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
              Tiempo estimado: <span className="font-semibold text-foreground">{formatDuration(route.duration_min)}</span>
            </span>
          </div>
        )}
        <div className="overflow-hidden rounded-lg border">
          {error ? (
            <div className="flex h-[120px] items-center justify-center text-sm text-muted-foreground">{error}</div>
          ) : route ? (
            <LeafletMap origin={origin} destination={destination} geometry={route.geometry} />
          ) : (
            <Skeleton className="h-[300px] w-full" />
          )}
        </div>
      </CardContent>
    </Card>
  )
}
