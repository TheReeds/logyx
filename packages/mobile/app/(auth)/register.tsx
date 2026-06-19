import { useState } from 'react'
import {
  View,
  Text,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native'
import { useRouter } from 'expo-router'
import { supabase } from '@/lib/supabase/client'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'

type OrgType = 'pyme' | 'carrier' | 'operator'

const ORG_TYPE_LABELS: Record<OrgType, string> = {
  pyme: 'Empresa (PYME)',
  carrier: 'Transportista',
  operator: 'Operador Logístico',
}

const ORG_TYPE_DESCS: Record<OrgType, string> = {
  pyme: 'Publica cargas y solicita cotizaciones de envío',
  carrier: 'Oferta camiones, realiza traslados y gana dinero',
  operator: 'Gestiona la consolidación y aduanas de terceros',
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
      <View className="flex-1 items-center justify-center bg-[#070C18] px-6">
        <View className="absolute inset-0 opacity-10 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] bg-[size:16px_16px] pointer-events-none" />
        
        <View className="w-full max-w-md text-center items-center justify-center">
          <View className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-500 shadow-sm">
            <Text className="text-2xl">📬</Text>
          </View>
          <Text className="text-2xl font-bold text-white tracking-tight">¡Cuenta creada!</Text>
          <Text className="mt-3 text-center text-sm text-slate-400 leading-relaxed font-medium">
            Revisa tu correo electrónico para confirmar tu cuenta y empieza a usar LOGYX.
          </Text>
          
          <Button
            onPress={() => router.replace('/login')}
            className="mt-6 bg-white/10 border border-white/5 hover:bg-white/15 px-4 h-10 w-auto rounded-full"
            textClassName="text-slate-100 font-semibold"
          >
            Ir a iniciar sesión
          </Button>
        </View>
      </View>
    )
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-[#070C18]"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View className="absolute inset-0 opacity-10 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] bg-[size:16px_16px] pointer-events-none" />

      <ScrollView
        contentContainerClassName="flex-grow justify-center px-5 py-10"
        keyboardShouldPersistTaps="handled"
      >
        <View className="w-full max-w-md mx-auto">
          {/* Centralized Brand Logo */}
          <View className="mb-6 items-center justify-center">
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
            <CardHeader className="pt-5 px-5 pb-4">
              {/* Step Progress Dots */}
              <View className="flex-row items-center gap-3 mb-4">
                <View className="flex-1">
                  <View className={`h-1.5 rounded-full transition-all ${step === 'account' ? 'bg-brand-500' : 'bg-emerald-500'}`} />
                  <Text className="block text-[9px] font-semibold text-slate-400 mt-1 uppercase tracking-wider">Cuenta</Text>
                </View>
                <View className="flex-1">
                  <View className={`h-1.5 rounded-full transition-all ${step === 'org' ? 'bg-brand-500' : 'bg-slate-100'}`} />
                  <Text className="block text-[9px] font-semibold text-slate-400 mt-1 uppercase tracking-wider">Empresa</Text>
                </View>
              </View>
              
              <CardTitle className="text-lg font-semibold text-slate-900 tracking-tight">Crear cuenta</CardTitle>
              <CardDescription className="text-xs font-medium text-slate-500 mt-1">
                {step === 'account' ? 'Completa tus datos para registrarte' : 'Configura tu tipo de organización'}
              </CardDescription>
            </CardHeader>
            
            <CardContent className="px-5 pb-6 pt-0 space-y-4">
              {step === 'account' ? (
                <>
                  <Input
                    label="Nombre completo"
                    placeholder="Juan Pérez"
                    value={fullName}
                    onChangeText={setFullName}
                  />
                  
                  <Input
                    label="Correo electrónico"
                    placeholder="juan@empresa.com"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    value={email}
                    onChangeText={setEmail}
                  />

                  <Input
                    label="Contraseña"
                    placeholder="Mínimo 8 caracteres"
                    secureTextEntry
                    value={password}
                    onChangeText={setPassword}
                  />
                </>
              ) : (
                <>
                  <View className="space-y-1.5">
                    <Label className="mb-1 block">¿Cómo usarás LOGYX?</Label>
                    <View className="space-y-2">
                      {(Object.entries(ORG_TYPE_LABELS) as [OrgType, string][]).map(([value, label]) => (
                        <Button
                          key={value}
                          variant={orgType === value ? 'primary' : 'outline'}
                          onPress={() => setOrgType(value)}
                          className={`h-auto py-3 px-4 flex-col items-start border rounded-xl ${
                            orgType === value ? 'border-brand-500 bg-brand-50/20' : 'border-slate-200 bg-white'
                          }`}
                        >
                          <Text className={`text-xs font-semibold ${orgType === value ? 'text-slate-900' : 'text-slate-700'}`}>
                            {label}
                          </Text>
                          <Text className="text-[10px] text-slate-400 mt-0.5 font-normal text-left">
                            {ORG_TYPE_DESCS[value]}
                          </Text>
                        </Button>
                      ))}
                    </View>
                  </View>

                  <Input
                    label="Nombre de la empresa"
                    placeholder="LOGYX S.A.C."
                    value={orgName}
                    onChangeText={setOrgName}
                  />

                  <Input
                    label="RUC (11 dígitos)"
                    placeholder="10XXXXXXXXX"
                    keyboardType="number-pad"
                    maxLength={11}
                    value={ruc}
                    onChangeText={(v) => setRuc(v.replace(/\D/g, ''))}
                  />
                </>
              )}

              {error && (
                <View className="bg-red-50/50 border border-red-200/50 rounded-lg p-2.5 mt-1">
                  <Text className="text-[11px] font-semibold text-red-600 leading-snug">
                    {error}
                  </Text>
                </View>
              )}

              <Button
                onPress={handleSubmit}
                loading={loading}
                className="mt-2 h-10"
              >
                {loading ? 'Creando cuenta…' : step === 'account' ? 'Continuar' : 'Crear cuenta'}
              </Button>

              {step === 'org' && (
                <Button
                  variant="ghost"
                  onPress={() => setStep('account')}
                  className="h-10"
                  textClassName="text-slate-400 font-semibold"
                >
                  ← Regresar al paso anterior
                </Button>
              )}

              {step === 'account' && (
                <View className="mt-4 pt-1 flex-row justify-center">
                  <Text className="text-center text-xs text-slate-500 font-medium">
                    ¿Ya tienes cuenta?{' '}
                  </Text>
                  <Button
                    variant="ghost"
                    onPress={() => router.replace('/login')}
                    className="h-auto w-auto px-0 bg-transparent"
                    textClassName="text-brand-600 font-semibold"
                  >
                    Inicia sesión
                  </Button>
                </View>
              )}
            </CardContent>
          </Card>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
