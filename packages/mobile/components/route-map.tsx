import { useEffect, useState } from 'react'
import { ActivityIndicator, Text, View } from 'react-native'
import { WebView } from 'react-native-webview'
import { formatDuration, type RouteResult } from '@logyx/shared/utils/route'
import { supabase } from '@/lib/supabase/client'

interface Point {
  lat: number
  lng: number
}

function buildHtml(origin: Point, destination: Point, geometry: [number, number][]) {
  const path =
    geometry.length > 1
      ? geometry
      : [
          [origin.lat, origin.lng],
          [destination.lat, destination.lng],
        ]
  return `<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<style>html,body,#map{height:100%;margin:0;padding:0}</style>
</head><body><div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
  var path = ${JSON.stringify(path)};
  var map = L.map('map', { zoomControl: false, attributionControl: false });
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);
  var line = L.polyline(path, { color: '#2563eb', weight: 4 }).addTo(map);
  L.circleMarker([${origin.lat}, ${origin.lng}], { radius: 7, color: '#16a34a', fillColor: '#16a34a', fillOpacity: 1 }).addTo(map);
  L.circleMarker([${destination.lat}, ${destination.lng}], { radius: 7, color: '#dc2626', fillColor: '#dc2626', fillOpacity: 1 }).addTo(map);
  map.fitBounds(line.getBounds(), { padding: [20, 20] });
</script></body></html>`
}

export function RouteMap({ origin, destination }: { origin: Point; destination: Point }) {
  const [route, setRoute] = useState<RouteResult | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let active = true
    supabase.functions.invoke('ors-route', { body: { origin, destination } }).then(({ data, error: fnError }) => {
      if (!active) return
      if (fnError || !data || (data as { error?: string }).error) {
        setError(true)
        return
      }
      setRoute(data as RouteResult)
    })
    return () => {
      active = false
    }
  }, [origin.lat, origin.lng, destination.lat, destination.lng])

  return (
    <View className="rounded-xl border border-gray-200 bg-white p-4">
      <Text className="text-sm font-semibold text-gray-900">📍 Ruta</Text>
      {route && (
        <Text className="mt-1 text-xs text-gray-500">
          Distancia real: <Text className="font-semibold text-gray-900">{route.distance_km} km</Text> · Tiempo estimado:{' '}
          <Text className="font-semibold text-gray-900">{formatDuration(route.duration_min)}</Text>
        </Text>
      )}
      <View className="mt-3 h-56 overflow-hidden rounded-lg border border-gray-200">
        {error ? (
          <View className="flex-1 items-center justify-center">
            <Text className="text-sm text-gray-400">No se pudo cargar la ruta.</Text>
          </View>
        ) : route ? (
          <WebView
            originWhitelist={['*']}
            source={{ html: buildHtml(origin, destination, route.geometry) }}
            scrollEnabled={false}
            style={{ flex: 1 }}
          />
        ) : (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color="#2563eb" />
          </View>
        )}
      </View>
    </View>
  )
}
