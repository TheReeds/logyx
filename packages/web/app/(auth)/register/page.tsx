import type { Metadata } from 'next'
import { RegisterForm } from './register-form'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export const metadata: Metadata = { title: 'Crear cuenta' }

export default function RegisterPage() {
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#070C18] px-4 overflow-hidden py-10">
      {/* Premium ambient glows */}
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-indigo-500/5 rounded-full blur-[140px] pointer-events-none" />
      
      {/* Decorative corporate grid lines background */}
      <div className="absolute inset-0 opacity-[0.03] bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

      <div className="relative w-full max-w-[420px] z-10">
        <div className="mb-8 flex flex-col items-center justify-center">
          <div className="logyx-brand-container">
            {/* Background design */}
            <div className="logyx-brand-backdrop">
              <div className="logyx-brand-backdrop-grid" />
              <div className="logyx-brand-backdrop-line" />
            </div>

            {/* Logo text */}
            <div className="logyx-brand-text">
              <span className="logyx-brand-lo">LO</span>
              <span className="logyx-brand-gyx">GYX</span>
              <span className="logyx-brand-dot animate-pulse" />
            </div>
          </div>
          <p className="mt-3 text-[10px] font-semibold tracking-[0.15em] text-slate-400 uppercase">
            Plataforma Logística Inteligente
          </p>
        </div>

        <Card className="border border-slate-200/80 bg-white shadow-[0_8px_30px_rgb(0,0,0,0.12)] rounded-2xl overflow-hidden p-1.5">
          <CardHeader className="pt-6 px-6 pb-4">
            <CardTitle className="text-xl font-semibold text-slate-900 tracking-tight">Crear cuenta</CardTitle>
            <CardDescription className="text-xs font-medium text-slate-500 mt-1">Completa tus datos para registrarte</CardDescription>
          </CardHeader>
          <CardContent className="px-6 pb-6 pt-0">
            <RegisterForm />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
