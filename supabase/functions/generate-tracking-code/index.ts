import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })

  const prefix = 'LGX'
  const timestamp = Date.now().toString(36).toUpperCase()
  const random = Math.random().toString(36).slice(2, 6).toUpperCase()
  const code = `${prefix}-${timestamp}-${random}`

  return new Response(JSON.stringify({ tracking_code: code }), {
    headers: { ...CORS, 'Content-Type': 'application/json' },
  })
})
