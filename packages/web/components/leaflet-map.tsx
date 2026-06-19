'use client'

import { MapContainer, TileLayer, Polyline, CircleMarker, Tooltip } from 'react-leaflet'
import type { LatLngBoundsExpression } from 'leaflet'
import 'leaflet/dist/leaflet.css'

interface Point {
  lat: number
  lng: number
}

export default function LeafletMap({
  origin,
  destination,
  geometry,
}: {
  origin: Point
  destination: Point
  geometry: [number, number][]
}) {
  const path: [number, number][] =
    geometry.length > 1
      ? geometry
      : [
          [origin.lat, origin.lng],
          [destination.lat, destination.lng],
        ]

  const lats = path.map((p) => p[0])
  const lngs = path.map((p) => p[1])
  const bounds: LatLngBoundsExpression = [
    [Math.min(...lats), Math.min(...lngs)],
    [Math.max(...lats), Math.max(...lngs)],
  ]

  return (
    <MapContainer bounds={bounds} scrollWheelZoom={false} style={{ height: 300, width: '100%' }}>
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      />
      <Polyline positions={path} pathOptions={{ color: '#2563eb', weight: 4 }} />
      <CircleMarker
        center={[origin.lat, origin.lng]}
        radius={7}
        pathOptions={{ color: '#16a34a', fillColor: '#16a34a', fillOpacity: 1 }}
      >
        <Tooltip>Origen</Tooltip>
      </CircleMarker>
      <CircleMarker
        center={[destination.lat, destination.lng]}
        radius={7}
        pathOptions={{ color: '#dc2626', fillColor: '#dc2626', fillOpacity: 1 }}
      >
        <Tooltip>Destino</Tooltip>
      </CircleMarker>
    </MapContainer>
  )
}
