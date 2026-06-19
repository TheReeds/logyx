import { useState } from 'react'
import { View, Text, KeyboardAvoidingView, Platform, ScrollView } from 'react-native'
import { useRouter } from 'expo-router'
import { supabase } from '@/lib/supabase/client'
import { signInWithGoogle } from '@/lib/auth/google'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

export default function LoginScreen() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)

  async function handleLogin() {
    setLoading(true)
    setError(null)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      setError('Correo o contraseña incorrectos')
    } else {
      router.replace('/shipments')
    }
    setLoading(false)
  }

  async function handleGoogle() {
    setGoogleLoading(true)
    setError(null)
    try {
      const session = await signInWithGoogle()
      if (session) router.replace('/shipments')
    } catch {
      setError('No se pudo conectar con Google. Intenta de nuevo.')
    } finally {
      setGoogleLoading(false)
    }
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-[#070C18]"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Background Grid Accent */}
      <View className="absolute inset-0 opacity-10 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] bg-[size:16px_16px] pointer-events-none" />
      
      <ScrollView
        contentContainerClassName="flex-grow justify-center px-5 py-10"
        keyboardShouldPersistTaps="handled"
      >
        <View className="w-full max-w-md mx-auto">
          {/* Centralized Brand Logo */}
          <View className="mb-8 items-center justify-center">
            <View className="flex-row items-center gap-1.5 bg-slate-900/60 px-5 py-2.5 rounded-2xl border border-slate-800/80 shadow-md">
              <Text className="text-xl font-bold tracking-widest text-slate-100">LO</Text>
              <Text className="text-xl font-bold tracking-widest text-brand-400">GYX</Text>
              <View className="h-1.5 w-1.5 rounded-full bg-brand-500 shadow-md" />
            </View>
            <Text className="mt-2.5 text-[9px] font-semibold tracking-[0.15em] text-slate-400 uppercase">
              Plataforma Logística Inteligente
            </Text>
          </View>

          {/* Premium Card Form */}
          <Card className="shadow-lg border border-slate-200/85">
            <CardHeader className="pt-6 px-5 pb-4">
              <CardTitle className="text-lg font-semibold text-slate-900 tracking-tight">Iniciar sesión</CardTitle>
              <CardDescription className="text-xs font-medium text-slate-500 mt-1">
                Ingresa con tu cuenta empresarial
              </CardDescription>
            </CardHeader>
            
            <CardContent className="px-5 pb-6 pt-0 space-y-4">
              <Input
                label="Correo electrónico"
                placeholder="ejemplo@empresa.com"
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
              />
              
              <Input
                label="Contraseña"
                placeholder="••••••••"
                secureTextEntry
                value={password}
                onChangeText={setPassword}
              />

              {error && (
                <View className="bg-red-50/50 border border-red-200/50 rounded-lg p-2.5 mt-1">
                  <Text className="text-[11px] font-semibold text-red-600 leading-snug">
                    {error}
                  </Text>
                </View>
              )}

              <Button
                onPress={handleLogin}
                loading={loading}
                className="mt-2 h-10"
              >
                Iniciar sesión
              </Button>

              {/* Or Divider */}
              <View className="flex-row items-center gap-3 py-1">
                <View className="h-px flex-1 bg-slate-100" />
                <Text className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">o</Text>
                <View className="h-px flex-1 bg-slate-100" />
              </View>

              <Button
                variant="outline"
                onPress={handleGoogle}
                loading={googleLoading}
                className="h-10 border-slate-200"
              >
                Continuar con Google
              </Button>

              <View className="mt-4 pt-1 flex-row justify-center">
                <Text className="text-center text-xs text-slate-500 font-medium">
                  ¿No tienes cuenta?{' '}
                </Text>
                <Button
                  variant="ghost"
                  onPress={() => router.push('/register')}
                  className="h-auto w-auto px-0 bg-transparent"
                  textClassName="text-brand-600 font-semibold"
                >
                  Regístrate
                </Button>
              </View>
            </CardContent>
          </Card>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
