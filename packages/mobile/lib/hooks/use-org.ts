import { useEffect, useState } from 'react'
import type { OrganizationType } from '@logyx/shared/types/domain'
import { supabase } from '@/lib/supabase/client'

export interface OrgInfo {
  id: string
  name: string
  type: OrganizationType
  ruc: string
  verified: boolean
}

// Caché de módulo: la org no cambia durante la sesión
let cached: OrgInfo | null = null

export function useOrg() {
  const [org, setOrg] = useState<OrgInfo | null>(cached)
  const [loading, setLoading] = useState(cached === null)

  useEffect(() => {
    if (cached) return
    let active = true

    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        if (active) setLoading(false)
        return
      }
      const { data: profile } = await supabase
        .from('profiles')
        .select('organization_id')
        .eq('id', user.id)
        .single()
      if (!profile) {
        if (active) setLoading(false)
        return
      }
      const { data } = await supabase
        .from('organizations')
        .select('id, name, type, ruc, verified')
        .eq('id', profile.organization_id)
        .single()
      if (active) {
        cached = (data as OrgInfo | null) ?? null
        setOrg(cached)
        setLoading(false)
      }
    }

    load()
    return () => {
      active = false
    }
  }, [])

  return { org, loading }
}

export function clearOrgCache() {
  cached = null
}
