import type { GeoPoint } from '../types/domain.ts'

export interface City {
  name: string
  region: string
  point: GeoPoint
}

// Catálogo para los selects de origen/destino del MVP.
// Cuando se decida el proveedor de mapas (OpenRouteService vs Google Maps)
// se reemplaza por geocoding + autocomplete.
export const PERU_CITIES: City[] = [
  { name: 'Lima',        region: 'Lima',         point: { lat: -12.0464, lng: -77.0428 } },
  { name: 'Callao',      region: 'Callao',       point: { lat: -12.0566, lng: -77.1181 } },
  { name: 'Arequipa',    region: 'Arequipa',     point: { lat: -16.4090, lng: -71.5375 } },
  { name: 'Trujillo',    region: 'La Libertad',  point: { lat: -8.1120,  lng: -79.0288 } },
  { name: 'Chiclayo',    region: 'Lambayeque',   point: { lat: -6.7714,  lng: -79.8409 } },
  { name: 'Piura',       region: 'Piura',        point: { lat: -5.1945,  lng: -80.6328 } },
  { name: 'Cusco',       region: 'Cusco',        point: { lat: -13.5320, lng: -71.9675 } },
  { name: 'Huancayo',    region: 'Junín',        point: { lat: -12.0660, lng: -75.2049 } },
  { name: 'Juliaca',     region: 'Puno',         point: { lat: -15.4997, lng: -70.1333 } },
  { name: 'Puno',        region: 'Puno',         point: { lat: -15.8402, lng: -70.0219 } },
  { name: 'Tacna',       region: 'Tacna',        point: { lat: -18.0146, lng: -70.2536 } },
  { name: 'Ica',         region: 'Ica',          point: { lat: -14.0678, lng: -75.7286 } },
  { name: 'Ayacucho',    region: 'Ayacucho',     point: { lat: -13.1588, lng: -74.2239 } },
  { name: 'Abancay',     region: 'Apurímac',     point: { lat: -13.6339, lng: -72.8814 } },
  { name: 'Huaraz',      region: 'Áncash',       point: { lat: -9.5278,  lng: -77.5278 } },
  { name: 'Cajamarca',   region: 'Cajamarca',    point: { lat: -7.1638,  lng: -78.5003 } },
  { name: 'Iquitos',     region: 'Loreto',       point: { lat: -3.7437,  lng: -73.2516 } },
  { name: 'Pucallpa',    region: 'Ucayali',      point: { lat: -8.3791,  lng: -74.5539 } },
  { name: 'Tarapoto',    region: 'San Martín',   point: { lat: -6.4889,  lng: -76.3650 } },
  { name: 'Moquegua',    region: 'Moquegua',     point: { lat: -17.1944, lng: -70.9347 } },
]

export function findCity(name: string): City | undefined {
  return PERU_CITIES.find((c) => c.name === name)
}

export const CARGO_TYPE_LABELS = {
  general: 'Carga general',
  fragile: 'Frágil',
  refrigerated: 'Refrigerada',
  hazardous: 'Materiales peligrosos',
  oversized: 'Sobredimensionada',
  livestock: 'Animales vivos',
} as const

// Tipos de vehículo para el perfil de flota del transportista (Feature 1.1)
export type VehicleType =
  | 'pickup'
  | 'van'
  | 'truck_small'
  | 'truck_medium'
  | 'truck_large'
  | 'trailer'
  | 'refrigerated'

export const VEHICLE_TYPE_LABELS: Record<VehicleType, string> = {
  pickup: 'Camioneta / Pickup',
  van: 'Furgoneta',
  truck_small: 'Camión ligero (≤3.5 t)',
  truck_medium: 'Camión mediano (3.5–10 t)',
  truck_large: 'Camión pesado (>10 t)',
  trailer: 'Tráiler / Semirremolque',
  refrigerated: 'Furgón refrigerado',
}

export const VEHICLE_TYPES = Object.keys(VEHICLE_TYPE_LABELS) as VehicleType[]
