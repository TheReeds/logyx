import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })

  const { to_email, requester_name, carrier_name, offered_price, request_id } = await req.json()

  const RESEND_KEY = Deno.env.get('RESEND_API_KEY')
  if (!RESEND_KEY) {
    return new Response(JSON.stringify({ error: 'RESEND_API_KEY not set' }), { status: 500, headers: CORS })
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: 'LOGYX <notificaciones@logyx.pe>',
      to: [to_email],
      subject: `Nueva oferta de ${carrier_name} para tu solicitud`,
      html: `
        <h2>Tienes una nueva oferta</h2>
        <p><strong>${carrier_name}</strong> ha ofertado <strong>S/ ${offered_price}</strong>
        para tu solicitud de transporte.</p>
        <p><a href="${Deno.env.get('NEXT_PUBLIC_APP_URL')}/shipments/${request_id}">
          Ver oferta en LOGYX →
        </a></p>
      `,
    }),
  })

  return new Response(JSON.stringify({ ok: res.ok }), {
    headers: { ...CORS, 'Content-Type': 'application/json' },
  })
})
