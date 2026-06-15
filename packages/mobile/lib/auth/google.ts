import * as WebBrowser from 'expo-web-browser'
import * as Linking from 'expo-linking'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase/client'

WebBrowser.maybeCompleteAuthSession()

// logyx://auth/callback — debe estar en Redirect URLs del dashboard de Supabase
const redirectTo = Linking.createURL('auth/callback')

// RN no implementa URL/URLSearchParams de forma completa: parseo manual
function parseAuthParams(url: string): Record<string, string> {
  const raw = url.split('#')[1] ?? url.split('?')[1] ?? ''
  return Object.fromEntries(
    raw
      .split('&')
      .filter(Boolean)
      .map((pair) => {
        const [key, value = ''] = pair.split('=')
        return [decodeURIComponent(key ?? ''), decodeURIComponent(value)]
      }),
  )
}

/** Abre el flujo OAuth de Google en el navegador del sistema y devuelve la
 *  sesión resultante, o null si el usuario canceló. */
export async function signInWithGoogle(): Promise<Session | null> {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: true },
  })
  if (error || !data.url) throw error ?? new Error('No se obtuvo URL de OAuth')

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo)
  if (result.type !== 'success') return null

  const params = parseAuthParams(result.url)

  // Flujo PKCE: ?code=
  if (params['code']) {
    const { data: exchanged, error: exchangeError } =
      await supabase.auth.exchangeCodeForSession(params['code'])
    if (exchangeError) throw exchangeError
    return exchanged.session
  }

  // Flujo implícito: #access_token=…&refresh_token=…
  if (params['access_token'] && params['refresh_token']) {
    const { data: set, error: setError } = await supabase.auth.setSession({
      access_token: params['access_token'],
      refresh_token: params['refresh_token'],
    })
    if (setError) throw setError
    return set.session
  }

  return null
}
