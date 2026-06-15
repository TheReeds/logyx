import { useState } from 'react'
import { FlatList, Modal, Text, TouchableOpacity, View } from 'react-native'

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
    <View>
      <Text className="mb-1 text-sm font-medium text-gray-700">{label}</Text>
      <TouchableOpacity
        className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3"
        onPress={() => setOpen(true)}
      >
        <Text className="text-sm text-gray-900">{selected?.label ?? 'Seleccionar…'}</Text>
      </TouchableOpacity>

      <Modal visible={open} animationType="slide" transparent onRequestClose={() => setOpen(false)}>
        <View className="flex-1 justify-end bg-black/40">
          <View className="max-h-[70%] rounded-t-2xl bg-white pb-8">
            <View className="flex-row items-center justify-between border-b border-gray-100 px-5 py-4">
              <Text className="text-base font-semibold text-gray-900">{label}</Text>
              <TouchableOpacity onPress={() => setOpen(false)}>
                <Text className="text-sm font-medium text-brand-600">Cerrar</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={options}
              keyExtractor={(item) => item.value}
              renderItem={({ item }) => (
                <TouchableOpacity
                  className={`border-b border-gray-50 px-5 py-3.5 ${item.value === value ? 'bg-brand-50' : ''}`}
                  onPress={() => {
                    onChange(item.value)
                    setOpen(false)
                  }}
                >
                  <Text
                    className={`text-sm ${item.value === value ? 'font-semibold text-brand-700' : 'text-gray-900'}`}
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
