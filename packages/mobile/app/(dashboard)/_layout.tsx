import { Tabs } from 'expo-router'
import { Text } from 'react-native'
import { SignOutButton } from '@/components/sign-out-button'

function TabIcon({ icon, focused }: { icon: string; focused: boolean }) {
  return <Text className={focused ? 'text-brand-600' : 'text-gray-400'}>{icon}</Text>
}

export default function DashboardLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: true,
        headerRight: () => <SignOutButton />,
        headerTitleStyle: { fontSize: 16, fontWeight: '600' },
        tabBarStyle: { borderTopWidth: 1, borderTopColor: '#e5e7eb' },
        tabBarActiveTintColor: '#2563eb',
        tabBarInactiveTintColor: '#9ca3af',
      }}
    >
      <Tabs.Screen
        name="dashboard/index"
        options={{
          title: 'Inicio',
          tabBarIcon: ({ focused }) => <TabIcon icon="📊" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="shipments"
        options={{
          title: 'Envíos',
          headerShown: false, // el Stack interno maneja sus propios headers
          tabBarIcon: ({ focused }) => <TabIcon icon="📦" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="marketplace/index"
        options={{
          title: 'Marketplace',
          tabBarIcon: ({ focused }) => <TabIcon icon="🏪" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="costs/index"
        options={{
          title: 'Cotizador',
          tabBarIcon: ({ focused }) => <TabIcon icon="💰" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="documents/index"
        options={{
          title: 'Docs',
          tabBarIcon: ({ focused }) => <TabIcon icon="📄" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="reputation/index"
        options={{
          title: 'Rep.',
          tabBarIcon: ({ focused }) => <TabIcon icon="⭐" focused={focused} />,
        }}
      />
    </Tabs>
  )
}
