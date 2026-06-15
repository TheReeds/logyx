import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'

/**
 * Usuario autenticado + perfil + organización, para server components.
 *
 * Envuelto en React `cache()`: el layout y la página de un mismo request
 * comparten una única ejecución (un solo getUser + un solo query), en vez de
 * repetir los round-trips a Supabase por cada componente de servidor.
 *
 * `profiles` y `organizations` se traen en UN solo query vía embed.
 */
export const getUserOrg = cache(async () => {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { supabase, user: null, profile: null, org: null }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, full_name, organization_id, organizations(id, name, type, ruc, rating)')
    .eq('id', user.id)
    .single()

  const org = profile?.organizations ?? null

  return { supabase, user, profile, org }
})
