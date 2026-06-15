import type { Metadata } from 'next'
import { LoginForm } from './login-form'

export const metadata: Metadata = { title: 'Iniciar sesión' }

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-gray-900">LOGYX</h1>
          <p className="mt-2 text-sm text-gray-500">Tu plataforma logística</p>
        </div>
        <LoginForm />
      </div>
    </div>
  )
}
