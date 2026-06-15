import { Text, TouchableOpacity, View } from 'react-native'

/** Selector de estrellas 1–5. Si onChange es undefined, es solo lectura. */
export function StarRating({
  value,
  onChange,
  size = 'md',
}: {
  value: number
  onChange?: (v: number) => void
  size?: 'sm' | 'md'
}) {
  const cls = size === 'sm' ? 'text-base' : 'text-3xl'
  return (
    <View className="flex-row gap-1">
      {[1, 2, 3, 4, 5].map((n) => {
        const star = (
          <Text className={`${cls} ${n <= value ? 'text-amber-400' : 'text-gray-300'}`}>★</Text>
        )
        return onChange ? (
          <TouchableOpacity key={n} onPress={() => onChange(n)} accessibilityLabel={`${n} estrellas`}>
            {star}
          </TouchableOpacity>
        ) : (
          <View key={n}>{star}</View>
        )
      })}
    </View>
  )
}
