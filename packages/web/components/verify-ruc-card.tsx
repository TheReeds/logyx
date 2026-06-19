'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { ShieldCheck, ArrowRight } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

/** Banner de verificación de RUC; se muestra solo si la org aún no está verificada. */
export function VerifyRucCard({ ruc }: { ruc: string }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)

  async function verify() {
    setBusy(true)
    const supabase = createClient()
    const { error } = await supabase.rpc('verify_ruc')
    setBusy(false)
    if (error) {
      toast.error('No se pudo verificar', { description: error.message })
      return
    }
    toast.success('RUC verificado', { description: 'Tu organización ahora aparece como verificada.' })
    router.refresh()
  }

  return (
    <Card className="mb-6 border-blue-100 bg-[#f0f6ff]">
      <CardContent className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-primary">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-800">Verifica tu RUC ({ruc})</p>
            <p className="text-xs text-slate-500 mt-0.5">
              Las organizaciones verificadas generan más confianza y reciben mejores ofertas en el marketplace.
            </p>
          </div>
        </div>
        <Button
          onClick={verify}
          disabled={busy}
          className="rounded-lg bg-primary hover:bg-primary/95 text-white font-semibold text-xs px-5 py-2.5 flex items-center gap-2"
        >
          {busy ? 'Verificando…' : 'Verificar ahora'}
          <ArrowRight className="h-3.5 w-3.5" />
        </Button>
      </CardContent>
    </Card>
  )
}
