'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { GoogleButton, OrDivider } from '@/components/auth/google-button'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function LoginForm() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      setError('Correo o contraseña incorrectos')
      setLoading(false)
      return
    }

    router.push('/shipments')
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="email" className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
          Correo electrónico
        </Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          placeholder="ejemplo@empresa.com"
          onChange={(e) => setEmail(e.target.value)}
          className="h-10 border border-slate-200 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-300 focus:bg-white focus:border-primary focus:ring-primary/20 transition-all duration-150 rounded-lg text-slate-800 placeholder-slate-400 font-medium"
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="password" className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
            Contraseña
          </Label>
        </div>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          placeholder="••••••••"
          onChange={(e) => setPassword(e.target.value)}
          className="h-10 border border-slate-200 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-300 focus:bg-white focus:border-primary focus:ring-primary/20 transition-all duration-150 rounded-lg text-slate-800 placeholder-slate-400 font-medium"
        />
      </div>

      {error && (
        <p className="text-xs font-medium text-destructive mt-1 bg-destructive/5 border border-destructive/10 px-3 py-2 rounded-lg">
          {error}
        </p>
      )}

      <Button type="submit" disabled={loading} className="w-full h-10 font-semibold bg-primary hover:bg-primary/95 hover:shadow-md text-white rounded-lg transition-all duration-150 mt-2">
        {loading ? 'Ingresando…' : 'Iniciar sesión'}
      </Button>

      <div className="py-1">
        <OrDivider />
      </div>
      
      <GoogleButton />

      <p className="text-center text-xs text-slate-500 mt-4 pt-1 font-medium">
        ¿No tienes cuenta?{' '}
        <Link href="/register" className="font-semibold text-primary hover:text-primary/80 transition-colors">
          Regístrate
        </Link>
      </p>
    </form>
  )
}
