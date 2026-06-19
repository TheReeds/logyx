'use client'

import { NotificationBell } from '@/components/notification-bell'
import { Globe, ChevronDown } from 'lucide-react'

export function Header({ orgId }: { orgId: string | null }) {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200/50 bg-[#F8FAFC]/80 backdrop-blur-md px-6 shadow-[0_1px_3px_rgba(0,0,0,0.01)]">
      {/* Left side: Empty (as we do not put the search input) */}
      <div />

      {/* Right side: Notifications + Language Selector */}
      <div className="flex items-center gap-4">
        {orgId && <NotificationBell orgId={orgId} />}
        
        <div className="h-4 w-px bg-slate-200" />
        
        <button
          type="button"
          className="flex items-center gap-1.5 rounded-full border border-slate-200/60 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:border-primary/40 hover:text-primary hover:bg-slate-50 transition-all duration-200"
        >
          <Globe className="h-3.5 w-3.5 text-slate-500" />
          <span>ES</span>
          <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
        </button>
      </div>
    </header>
  )
}
