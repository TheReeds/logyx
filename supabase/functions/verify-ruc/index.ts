import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const WEIGHTS = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2]

// Dígito verificador del RUC (Módulo 11) — misma lógica que el RPC SQL y el shared.
function checksumOk(ruc: string): boolean {
  if (!/^\d{11}$/.test(ruc)) return false
  const d = ruc.split('').map(Number)
  const sum = WEIGHTS.reduce((acc, w, i) => acc + w * d[i], 0)
  let chk = 11 - (sum % 11)
  if (chk === 10) chk = 0
  if (chk === 11) chk = 1
  return chk === d[10]
}

// Verificación de RUC: checksum + (si hay token) lookup contra el padrón SUNAT.
// El usuario debe enviar su JWT; verificamos que el RUC sea el de SU organización.
serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })

  const authHeader = req.headers.get('Authorization') ?? ''
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { global: { headers: { Authorization: authHeader } } },
  )

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return new Response(JSON.stringify({ error: 'No autenticado' }), { status: 401, headers: CORS })

  const { data: profile } = await supabase.from('profiles').select('organization_id').eq('id', user.id).single()
  const { data: org } = await supabase
    .from('organizations')
    .select('id, ruc')
    .eq('id', profile?.organization_id)
    .single()
  if (!org) return new Response(JSON.stringify({ error: 'Organización no encontrada' }), { status: 404, headers: CORS })

  if (!checksumOk(org.ruc)) {
    return new Response(JSON.stringify({ verified: false, reason: 'checksum' }), { headers: { ...CORS, 'Content-Type': 'application/json' } })
  }

  // Lookup opcional contra el padrón (apis.net.pe u otro). Si no hay token,
  // la verificación queda en checksum (igual que el RPC verify_ruc).
  let legalName: string | null = null
  let active = true
  const token = Deno.env.get('RUC_API_TOKEN')
  const apiUrl = Deno.env.get('RUC_API_URL') // p.ej. https://api.apis.net.pe/v2/sunat/ruc?numero=
  if (token && apiUrl) {
    try {
      const res = await fetch(`${apiUrl}${org.ruc}`, { headers: { Authorization: `Bearer ${token}` } })
      if (res.ok) {
        const data = await res.json()
        legalName = data?.razonSocial ?? data?.nombre ?? null
        active = (data?.estado ?? 'ACTIVO').toUpperCase().startsWith('ACTIVO')
      }
    } catch (_) {
      // si el padrón falla, caemos a verificación por checksum
    }
  }

  if (!active) {
    return new Response(JSON.stringify({ verified: false, reason: 'inactivo' }), { headers: { ...CORS, 'Content-Type': 'application/json' } })
  }

  await supabase
    .from('organizations')
    .update({ verified: true, verified_at: new Date().toISOString() })
    .eq('id', org.id)

  return new Response(JSON.stringify({ verified: true, legalName }), {
    headers: { ...CORS, 'Content-Type': 'application/json' },
  })
})
