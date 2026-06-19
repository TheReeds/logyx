'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { Route } from 'next'
import { Bell } from 'lucide-react'
import { formatDateTime } from '@logyx/shared/utils/format'
import { NOTIFICATION_ICONS } from '@logyx/shared/utils/notifications'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

interface NotificationRow {
  id: string
  type: string
  title: string
  body: string | null
  link: string | null
  read: boolean
  created_at: string
}

export function NotificationBell({ orgId }: { orgId: string }) {
  const router = useRouter()
  const [items, setItems] = useState<NotificationRow[]>([])
  const unread = items.filter((n) => !n.read).length

  const load = useCallback(async () => {
    const supabase = createClient()
    const { data } = await supabase
      .from('notifications')
      .select('id, type, title, body, link, read, created_at')
      .order('created_at', { ascending: false })
      .limit(20)
    setItems(data ?? [])
  }, [])

  useEffect(() => {
    load()
    const supabase = createClient()
    const channel = supabase
      .channel('notifications')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `organization_id=eq.${orgId}` },
        () => load(),
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [orgId, load])

  async function markAllRead() {
    const supabase = createClient()
    await supabase.from('notifications').update({ read: true }).eq('read', false)
    setItems((prev) => prev.map((n) => ({ ...n, read: true })))
  }

  async function open(n: NotificationRow) {
    if (!n.read) {
      const supabase = createClient()
      await supabase.from('notifications').update({ read: true }).eq('id', n.id)
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)))
    }
    if (n.link) router.push(n.link as Route)
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button 
          type="button"
          className="relative h-9 w-9 flex items-center justify-center rounded-full border border-slate-200/60 bg-white shadow-sm hover:bg-slate-50 hover:border-slate-300 text-slate-600 hover:text-primary transition-all duration-200"
        >
          <Bell className="h-4.5 w-4.5" />
          {unread > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-destructive text-[9px] font-bold text-destructive-foreground px-1 border-2 border-white shadow-sm animate-pulse">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0 border border-slate-200/80 shadow-lg rounded-2xl overflow-hidden bg-white mt-1">
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 backdrop-blur-sm px-4 py-3">
          <span className="text-xs font-semibold text-slate-700">Notificaciones</span>
          {unread > 0 && (
            <button 
              type="button" 
              onClick={markAllRead} 
              className="text-xs font-medium text-primary hover:text-primary/80 transition-colors"
            >
              Marcar todas leídas
            </button>
          )}
        </div>
        <div className="max-h-96 overflow-y-auto divide-y divide-slate-100/60">
          {items.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted-foreground font-medium">
              No tienes nuevas notificaciones.
            </div>
          ) : (
            items.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => open(n)}
                className={cn(
                  'flex w-full gap-3 px-4 py-3.5 text-left hover:bg-slate-50 transition-colors duration-150',
                  !n.read ? 'bg-blue-50/25 hover:bg-blue-50/40' : 'bg-white',
                )}
              >
                <span className="text-base shrink-0 select-none">{NOTIFICATION_ICONS[n.type] ?? '🔔'}</span>
                <span className="flex-1 min-w-0">
                  <span className="block text-xs font-semibold text-slate-800 leading-snug truncate">{n.title}</span>
                  {n.body && <span className="block text-[11px] text-muted-foreground mt-0.5 leading-relaxed">{n.body}</span>}
                  <span className="block text-[9px] font-normal text-slate-400 mt-1 uppercase tracking-wide">{formatDateTime(n.created_at)}</span>
                </span>
                {!n.read && (
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary border border-white shadow-sm" />
                )}
              </button>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
