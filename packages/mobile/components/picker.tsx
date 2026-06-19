import { useState } from 'react'
import { FlatList, Modal, Text, TouchableOpacity, View } from 'react-native'
import { Label } from './ui/label'

export interface PickerOption {
  value: string
  label: string
}

/** Selector tipo <select>: campo que abre un modal con la lista de opciones. */
export function Picker({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: PickerOption[]
  onChange: (value: string) => void
}) {
  const [open, setOpen] = useState(false)
  const selected = options.find((o) => o.value === value)

  return (
    <View className="w-full">
      <Label className="mb-1.5 block">{label}</Label>
      <TouchableOpacity
        activeOpacity={0.7}
        className={`w-full h-10 rounded-lg border ${
          open ? 'border-brand-500 bg-white' : 'border-slate-200/80 bg-slate-50/50'
        } px-4 flex-row items-center justify-between transition-all`}
        onPress={() => setOpen(true)}
      >
        <Text className="text-xs font-semibold text-slate-700">{selected?.label ?? 'Seleccionar…'}</Text>
        <Text className="text-xs font-semibold text-slate-400">▼</Text>
      </TouchableOpacity>

      <Modal visible={open} animationType="slide" transparent onRequestClose={() => setOpen(false)}>
        <View className="flex-1 justify-end bg-black/40">
          <View className="max-h-[60%] rounded-t-2xl bg-white pb-8">
            <View className="flex-row items-center justify-between border-b border-slate-100 px-5 py-4">
              <Text className="text-sm font-semibold text-slate-800">{label}</Text>
              <TouchableOpacity onPress={() => setOpen(false)}>
                <Text className="text-xs font-semibold text-brand-600">Cerrar</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={options}
              keyExtractor={(item) => item.value}
              renderItem={({ item }) => (
                <TouchableOpacity
                  className={`border-b border-slate-50 px-5 py-4 ${item.value === value ? 'bg-brand-50/40' : ''}`}
                  onPress={() => {
                    onChange(item.value)
                    setOpen(false)
                  }}
                >
                  <Text
                    className={`text-xs ${item.value === value ? 'font-semibold text-brand-700' : 'text-slate-800 font-medium'}`}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </View>
  )
}
