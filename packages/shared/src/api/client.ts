import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '../types/database.ts'

export type { Database }
export type LogyxClient = SupabaseClient<Database>

// Used in Expo / browser environments (reads from env at call time)
export function createBrowserClient(url: string, anonKey: string): LogyxClient {
  return createClient<Database>(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  })
}
