import type { Metadata } from 'next'
import { Lato } from 'next/font/google'
import './globals.css'
import { Toaster } from '@/components/ui/sonner'

const lato = Lato({
  subsets: ['latin'],
  weight: ['300', '400', '700', '900'],
  variable: '--font-lato',
})

export const metadata: Metadata = {
  title: { default: 'LOGYX', template: '%s | LOGYX' },
  description: 'Sistema Operativo Logístico para PYMEs',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${lato.variable}`}>
      <body className="min-h-screen bg-background font-sans antialiased">
        {children}
        <Toaster />
      </body>
    </html>
  )
}
