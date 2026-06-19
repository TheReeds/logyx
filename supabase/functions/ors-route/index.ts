// Feature 4.1 — Proxy de rutas reales (OpenRouteService).
// Mantiene la API key fuera del cliente (web bundle / red). Web y mobile invocan
// esta función con las coordenadas; devuelve distancia, duración y geometría de
// la ruta para dibujarla en el mapa. Perfil driving-hgv = vehículo pesado de carga.
//
// La key se lee de la variable de entorno ORS_API_KEY (recomendado: secret del
// proyecto). El fallback embebido permite operar sin configurar el secret.
import "jsr:@supabase/functions-js/edge-runtime.d.ts"

const ORS_KEY =
  Deno.env.get("ORS_API_KEY") ??
  "eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6IjJiM2YxOWE3ZDE1YTQyYWJhYjEwOTNmNWQyMTE4Yjg3IiwiaCI6Im11cm11cjY0In0="

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
}

interface Point {
  lat: number
  lng: number
}

function json(obj: unknown, status = 200): Response {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  })
}

async function callOrs(profile: string, origin: Point, destination: Point): Promise<Response> {
  return await fetch(`https://api.openrouteservice.org/v2/directions/${profile}/geojson`, {
    method: "POST",
    headers: { Authorization: ORS_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({
      coordinates: [
        [origin.lng, origin.lat],
        [destination.lng, destination.lat],
      ],
    }),
  })
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors })
  try {
    const { origin, destination } = (await req.json()) as { origin?: Point; destination?: Point }
    if (!origin?.lat || !origin?.lng || !destination?.lat || !destination?.lng) {
      return json({ error: "Se requieren origin y destination con lat/lng" }, 400)
    }

    // driving-hgv (camión) y, si falla el ruteo, driving-car como respaldo
    let res = await callOrs("driving-hgv", origin, destination)
    if (!res.ok) res = await callOrs("driving-car", origin, destination)
    if (!res.ok) {
      return json({ error: "No se pudo calcular la ruta", detail: await res.text() }, 502)
    }

    const data = await res.json()
    const feat = data.features?.[0]
    const summary = feat?.properties?.summary ?? {}
    const geometry: [number, number][] = (feat?.geometry?.coordinates ?? []).map(
      (c: [number, number]) => [c[1], c[0]],
    ) // ORS devuelve [lng,lat]; Leaflet usa [lat,lng]

    return json({
      distance_km: Math.round((summary.distance ?? 0) / 100) / 10,
      duration_min: Math.round((summary.duration ?? 0) / 60),
      geometry,
    })
  } catch (e) {
    return json({ error: String(e) }, 500)
  }
})
