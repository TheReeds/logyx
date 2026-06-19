import React from 'react'
import { Text, type TextProps } from 'react-native'
import { cn } from '@/lib/utils'

export function Label({ className, ...props }: TextProps) {
  return (
    <Text
      className={cn(
        'text-[10px] font-semibold text-slate-500 uppercase tracking-wider',
        className
      )}
      {...props}
    />
  )
}
