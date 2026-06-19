import React, { useState } from 'react'
import { TextInput, View, Text, type TextInputProps } from 'react-native'
import { cn } from '@/lib/utils'

export interface InputProps extends TextInputProps {
  label?: string
  error?: string
  containerClassName?: string
}

export function Input({
  className,
  label,
  error,
  containerClassName,
  onFocus,
  onBlur,
  ...props
}: InputProps) {
  const [isFocused, setIsFocused] = useState(false)

  return (
    <View className={cn('w-full', containerClassName)}>
      {label ? (
        <Text className="mb-1 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
          {label}
        </Text>
      ) : null}
      
      <TextInput
        onFocus={(e) => {
          setIsFocused(true)
          onFocus?.(e)
        }}
        onBlur={(e) => {
          setIsFocused(false)
          onBlur?.(e)
        }}
        placeholderTextColor="#94a3b8"
        className={cn(
          'h-10 w-full rounded-lg border bg-slate-50/50 px-4 text-slate-800 placeholder-slate-400 text-xs font-medium transition-all duration-150',
          isFocused ? 'border-brand-500 bg-white' : 'border-slate-200/80',
          error && 'border-red-500 bg-red-50/20',
          className
        )}
        {...props}
      />

      {error ? (
        <Text className="mt-1 text-[11px] font-medium text-red-500">
          {error}
        </Text>
      ) : null}
    </View>
  )
}
