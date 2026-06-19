import React from 'react'
import { View, Text, type ViewProps, type TextProps } from 'react-native'
import { cn } from '@/lib/utils'

export function Card({ className, ...props }: ViewProps) {
  return (
    <View
      className={cn(
        'rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-[0_4px_20px_rgba(0,0,0,0.05)]',
        className
      )}
      {...props}
    />
  )
}

export function CardHeader({ className, ...props }: ViewProps) {
  return <View className={cn('pt-5 px-5 pb-3', className)} {...props} />
}

export function CardTitle({ className, ...props }: TextProps) {
  return (
    <Text
      className={cn('text-lg font-semibold text-slate-900 tracking-tight', className)}
      {...props}
    />
  )
}

export function CardDescription({ className, ...props }: TextProps) {
  return (
    <Text
      className={cn('text-xs font-medium text-slate-400 mt-0.5', className)}
      {...props}
    />
  )
}

export function CardContent({ className, ...props }: ViewProps) {
  return <View className={cn('px-5 pb-5 pt-0', className)} {...props} />
}
