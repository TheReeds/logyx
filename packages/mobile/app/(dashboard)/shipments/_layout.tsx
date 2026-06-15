import { Stack } from 'expo-router'
import { SignOutButton } from '@/components/sign-out-button'

export default function ShipmentsLayout() {
  return (
    <Stack screenOptions={{ headerTitleStyle: { fontSize: 16, fontWeight: '600' } }}>
      <Stack.Screen
        name="index"
        options={{ title: 'Envíos', headerRight: () => <SignOutButton /> }}
      />
      <Stack.Screen name="new" options={{ title: 'Nueva solicitud' }} />
      <Stack.Screen name="[id]" options={{ title: 'Detalle de solicitud' }} />
    </Stack>
  )
}
