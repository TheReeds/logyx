import React from 'react'
import { TouchableOpacity, Text, ActivityIndicator, type TouchableOpacityProps } from 'react-native'
import { cn } from '@/lib/utils'

export interface ButtonProps extends TouchableOpacityProps {
  variant?: 'primary' | 'outline' | 'ghost'
  loading?: boolean
  children?: React.ReactNode
  textClassName?: string
}

export function Button({
  className,
  variant = 'primary',
  loading = false,
  disabled,
  children,
  textClassName,
  ...props
}: ButtonProps) {
  const isPrimary = variant === 'primary'
  const isOutline = variant === 'outline'
  const isGhost = variant === 'ghost'

  return (
    <TouchableOpacity
      disabled={disabled || loading}
      activeOpacity={0.7}
      className={cn(
        'h-10 w-full rounded-lg flex items-center justify-center flex-row px-4 transition-all duration-150',
        isPrimary && 'bg-brand-600 hover:bg-brand-700 shadow-sm',
        isOutline && 'border border-slate-200 bg-white hover:bg-slate-50 shadow-sm',
        isGhost && 'bg-transparent hover:bg-slate-100',
        (disabled || loading) && 'opacity-60',
        className
      )}
      {...props}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={isPrimary ? '#ffffff' : '#4b5563'}
          className="mr-2"
        />
      ) : null}
      
      {typeof children === 'string' ? (
        <Text
          className={cn(
            'text-xs font-semibold text-center',
            isPrimary && 'text-white',
            isOutline && 'text-slate-700',
            isGhost && 'text-slate-600',
            textClassName
          )}
        >
          {children}
        </Text>
      ) : (
        children
      )}
    </TouchableOpacity>
  )
}
