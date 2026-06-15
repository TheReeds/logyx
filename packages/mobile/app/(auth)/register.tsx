import { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native'
import { useRouter } from 'expo-router'
import { supabase } from '@/lib/supabase/client'

type OrgType = 'pyme' | 'carrier' | 'operator'

const ORG_TYPE_LABELS: Record<OrgType, string> = {
  pyme: 'Empresa (PYME)',
  carrier: 'Transportista',
  operator: 'Operador Logístico',
}

export default function RegisterScreen() {
  const router = useRouter()
  const [step, setStep] = useState<'account' | 'org'>('account')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [orgName, setOrgName] = useState('')
  const [ruc, setRuc] = useState('')
  const [orgType, setOrgType] = useState<OrgType>('pyme')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  async function handleSubmit() {
    setError(null)

    if (step === 'account') {
      if (!fullName || !email || password.length < 8) {
        setError('Completa todos los campos (contraseña mínimo 8 caracteres)')
        return
      }
      setStep('org')
      return
    }

    if (!orgName || ruc.length !== 11) {
      setError('Completa el nombre de la empresa y un RUC de 11 dígitos')
      return
    }

    setLoading(true)
    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName, org_name: orgName, org_type: orgType, ruc },
      },
    })

    setLoading(false)

    if (signUpError) {
      setError(signUpError.message)
      return
    }

    // Con confirmación de email activa no hay sesión todavía
    if (data.session) {
      router.replace('/shipments')
    } else {
      setDone(true)
    }
  }

  if (done) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 px-6">
        <Text className="mb-4 text-5xl">📬</Text>
        <Text className="text-2xl font-bold text-gray-900">¡Cuenta creada!</Text>
        <Text className="mt-2 text-center text-sm text-gray-500">
          Revisa tu correo para confirmar tu cuenta y empieza a usar LOGYX.
        </Text>
        <TouchableOpacity className="mt-6" onPress={() => router.replace('/login')}>
          <Text className="text-sm font-medium text-brand-600">Ir a iniciar sesión</Text>
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-gray-50"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerClassName="flex-grow items-center justify-center px-6 py-10"
        keyboardShouldPersistTaps="handled"
      >
        <Text className="mb-2 text-4xl font-bold text-brand-600">LOGYX</Text>
        <Text className="mb-8 text-sm text-gray-500">
          {step === 'account' ? 'Crea tu cuenta' : '¿Cómo usarás LOGYX?'}
        </Text>

        <View className="w-full space-y-4">
          {step === 'account' ? (
            <>
              <TextInput
                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm"
                placeholder="Nombre completo"
                value={fullName}
                onChangeText={setFullName}
              />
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
                placeholder="Contraseña (mínimo 8 caracteres)"
                secureTextEntry
                value={password}
                onChangeText={setPassword}
              />
            </>
          ) : (
            <>
              {(Object.entries(ORG_TYPE_LABELS) as [OrgType, string][]).map(([value, label]) => (
                <TouchableOpacity
                  key={value}
                  className={`w-full rounded-xl border px-4 py-3 ${
                    orgType === value ? 'border-brand-500 bg-brand-50' : 'border-gray-300 bg-white'
                  }`}
                  onPress={() => setOrgType(value)}
                >
                  <Text
                    className={`text-sm ${orgType === value ? 'font-semibold text-brand-700' : 'text-gray-700'}`}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              ))}
              <TextInput
                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm"
                placeholder="Nombre de la empresa"
                value={orgName}
                onChangeText={setOrgName}
              />
              <TextInput
                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm"
                placeholder="RUC (11 dígitos)"
                keyboardType="number-pad"
                maxLength={11}
                value={ruc}
                onChangeText={(v) => setRuc(v.replace(/\D/g, ''))}
              />
            </>
          )}

          {error && <Text className="text-sm text-red-500">{error}</Text>}

          <TouchableOpacity
            className="w-full rounded-xl bg-brand-600 py-3"
            onPress={handleSubmit}
            disabled={loading}
          >
            <Text className="text-center text-sm font-semibold text-white">
              {loading ? 'Creando cuenta…' : step === 'account' ? 'Continuar' : 'Crear cuenta'}
            </Text>
          </TouchableOpacity>

          {step === 'account' ? (
            <TouchableOpacity onPress={() => router.replace('/login')}>
              <Text className="text-center text-sm text-gray-500">
                ¿Ya tienes cuenta? <Text className="font-medium text-brand-600">Inicia sesión</Text>
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={() => setStep('account')}>
              <Text className="text-center text-sm text-gray-500">← Volver</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
