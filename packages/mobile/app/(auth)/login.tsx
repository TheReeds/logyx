import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native'
import { useRouter } from 'expo-router'
import { supabase } from '@/lib/supabase/client'
import { signInWithGoogle } from '@/lib/auth/google'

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
      className="flex-1 bg-gray-50"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View className="flex-1 items-center justify-center px-6">
        <Text className="mb-2 text-4xl font-bold text-brand-600">LOGYX</Text>
        <Text className="mb-8 text-sm text-gray-500">Tu plataforma logística</Text>

        <View className="w-full space-y-4">
          <TextInput
            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm"
            placeholder="Correo electrónico"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />
          <TextInput
            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm"
            placeholder="Contraseña"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          {error && <Text className="text-sm text-red-500">{error}</Text>}

          <TouchableOpacity
            className="w-full rounded-xl bg-brand-600 py-3"
            onPress={handleLogin}
            disabled={loading}
          >
            <Text className="text-center text-sm font-semibold text-white">
              {loading ? 'Ingresando…' : 'Iniciar sesión'}
            </Text>
          </TouchableOpacity>

          <View className="flex-row items-center gap-3">
            <View className="h-px flex-1 bg-gray-200" />
            <Text className="text-xs text-gray-400">o</Text>
            <View className="h-px flex-1 bg-gray-200" />
          </View>

          <TouchableOpacity
            className="w-full rounded-xl border border-gray-300 bg-white py-3"
            onPress={handleGoogle}
            disabled={googleLoading}
          >
            <Text className="text-center text-sm font-medium text-gray-700">
              {googleLoading ? 'Conectando…' : 'Continuar con Google'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.push('/register')}>
            <Text className="text-center text-sm text-gray-500">
              ¿No tienes cuenta?{' '}
              <Text className="font-medium text-brand-600">Regístrate</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  )
}
