import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

type CargoType = 'general' | 'fragile' | 'refrigerated' | 'hazardous' | 'oversized' | 'livestock'

const CARGO_RATE: Record<CargoType, number> = {
  general:      0.85,
  fragile:      1.20,
  refrigerated: 1.80,
  hazardous:    2.50,
  oversized:    1.60,
  livestock:    1.40,
}

interface CostInput {
  origin:      { lat: number; lng: number }
  destination: { lat: number; lng: number }
  weight_kg:   number
  cargo_type:  CargoType
}

interface CostResult {
  distance_km:    number
  base_cost:      number
  toll_estimate:  number
  fuel_surcharge: number
  handling_fee:   number
  total_estimate: number
  breakdown:      Record<string, number>
}

function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return Math.round(2 * R * Math.asin(Math.sqrt(h)) * 10) / 10
}

function estimateTolls(distanceKm: number): number {
  if (distanceKm < 100) return 0
  if (distanceKm < 300) return 18
  if (distanceKm < 500) return 26
  if (distanceKm < 800) return 44
  return 58
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS })
  }

  try {
    const input: CostInput = await req.json()

    const distanceKm   = haversineKm(input.origin, input.destination)
    const rate         = CARGO_RATE[input.cargo_type] ?? CARGO_RATE.general
    const weightTons   = input.weight_kg / 1000
    const baseCost     = Math.round(distanceKm * weightTons * rate * 100) / 100
    const tollEstimate = estimateTolls(distanceKm)
    const fuelSurcharge = Math.round(baseCost * 0.15 * 100) / 100
    const handlingFee  = input.weight_kg >= 1000 ? 50 : 20
    const totalEstimate = Math.round((baseCost + tollEstimate + fuelSurcharge + handlingFee) * 100) / 100

    const result: CostResult = {
      distance_km:    distanceKm,
      base_cost:      baseCost,
      toll_estimate:  tollEstimate,
      fuel_surcharge: fuelSurcharge,
      handling_fee:   handlingFee,
      total_estimate: totalEstimate,
      breakdown: { baseCost, tollEstimate, fuelSurcharge, handlingFee },
    }

    return new Response(JSON.stringify(result), {
      headers: { ...CORS, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 400,
      headers: { ...CORS, 'Content-Type': 'application/json' },
    })
  }
})
