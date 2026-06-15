import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const PRIOR   = 3.5
const MIN_REVIEWS = 10

// Recalcula el rating Bayesiano desde TODAS las reviews de la organización.
// Misma fórmula que el trigger SQL update_org_rating (fuente de verdad):
// composite_i = puntualidad·0.40 + rating·0.60
serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })

  const { reviewed_org_id } = await req.json()

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  )

  const { data: reviews } = await supabase
    .from('reviews')
    .select('punctuality, rating')
    .eq('reviewed_org_id', reviewed_org_id)

  const scores = (reviews ?? []).map((r) => r.punctuality * 0.40 + r.rating * 0.60)
  const sum = scores.reduce((acc, s) => acc + s, 0)
  const newRating = (MIN_REVIEWS * PRIOR + sum) / (MIN_REVIEWS + scores.length)

  await supabase
    .from('organizations')
    .update({ rating: Math.round(newRating * 100) / 100 })
    .eq('id', reviewed_org_id)

  return new Response(JSON.stringify({ new_rating: newRating }), {
    headers: { ...CORS, 'Content-Type': 'application/json' },
  })
})
