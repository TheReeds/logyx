import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

// Accesibles sin sesión; las GUEST_ONLY además expulsan a usuarios ya autenticados
const GUEST_ONLY_ROUTES = ['/login', '/register']
const PUBLIC_ROUTES = [...GUEST_ONLY_ROUTES, '/onboarding', '/auth']

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env['NEXT_PUBLIC_SUPABASE_URL']!,
    process.env['NEXT_PUBLIC_SUPABASE_ANON_KEY']!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          )
        },
      },
    },
  )

  // getSession() lee la sesión de la cookie SIN llamar a la red (a diferencia de
  // getUser(), que revalida contra el Auth API y añade ~170ms a cada request).
  // Aquí solo se usa para redirigir; el acceso a datos sigue validado con
  // getUser() en los server components y protegido por RLS en la BD.
  const { data: { session } } = await supabase.auth.getSession()
  const user = session?.user
  const path = request.nextUrl.pathname

  if (!user && !PUBLIC_ROUTES.some((r) => path.startsWith(r))) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  if (user && GUEST_ONLY_ROUTES.some((r) => path.startsWith(r))) {
    return NextResponse.redirect(new URL('/shipments', request.url))
  }

  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api/).*)'],
}
