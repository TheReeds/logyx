import { createClient as createSupabaseClient, type SupabaseClient } from '@supabase/supabase-js'
import * as SecureStore from 'expo-secure-store'
import Constants from 'expo-constants'
import type { Database } from '@logyx/shared/types/database'

const ExpoSecureStoreAdapter = {
  getItem: (key: string) => SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  removeItem: (key: string) => SecureStore.deleteItemAsync(key),
}

// Metro inyecta de forma estática las vars EXPO_PUBLIC_* desde packages/mobile/.env.
// Fallback a expoConfig.extra (app.config.js) por compatibilidad.
const supabaseUrl =
  process.env.EXPO_PUBLIC_SUPABASE_URL ?? (Constants.expoConfig?.extra?.['supabaseUrl'] as string)
const supabaseAnonKey =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ??
  (Constants.expoConfig?.extra?.['supabaseAnonKey'] as string)

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Faltan EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY. ' +
      'Crea packages/mobile/.env (ver .env.example) y reinicia con: pnpm --filter @logyx/mobile dev -- -c',
  )
}

// Singleton: una sola instancia para que la sesión y los listeners de auth
// sean consistentes en toda la app
let client: SupabaseClient<Database> | null = null

export function createClient(): SupabaseClient<Database> {
  client ??= createSupabaseClient<Database>(supabaseUrl, supabaseAnonKey, {
    auth: {
      storage: ExpoSecureStoreAdapter,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  })
  return client
}

export const supabase = createClient()
