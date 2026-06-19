import { Tabs } from 'expo-router'
import { SignOutButton } from '@/components/sign-out-button'
import { Feather } from '@expo/vector-icons'
import React from 'react'

function TabIcon({
  name,
  focused,
}: {
  name: React.ComponentProps<typeof Feather>['name']
  focused: boolean
}) {
  return <Feather name={name} size={18} color={focused ? '#2563eb' : '#9ca3af'} />
}

export default function DashboardLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: true,
        headerRight: () => <SignOutButton />,
        headerTitleStyle: { fontSize: 14, fontFamily: 'font-sans', fontWeight: '600' },
        tabBarStyle: { borderTopWidth: 1, borderTopColor: '#e2e8f0', paddingTop: 6 },
        tabBarActiveTintColor: '#2563eb',
        tabBarInactiveTintColor: '#9ca3af',
        tabBarLabelStyle: { fontSize: 10, fontWeight: '500' },
      }}
    >
      <Tabs.Screen
        name="dashboard/index"
        options={{
          title: 'Inicio',
          tabBarIcon: ({ focused }) => <TabIcon name="bar-chart-2" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="shipments"
        options={{
          title: 'Envíos',
          headerShown: false,
          tabBarIcon: ({ focused }) => <TabIcon name="package" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="marketplace/index"
        options={{
          title: 'Marketplace',
          tabBarIcon: ({ focused }) => <TabIcon name="globe" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="costs/index"
        options={{
          title: 'Cotizador',
          tabBarIcon: ({ focused }) => <TabIcon name="dollar-sign" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="messages/index"
        options={{
          title: 'Mensajes',
          tabBarIcon: ({ focused }) => <TabIcon name="message-square" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="documents/index"
        options={{
          title: 'Docs',
          tabBarIcon: ({ focused }) => <TabIcon name="file-text" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="reputation/index"
        options={{
          title: 'Rep.',
          tabBarIcon: ({ focused }) => <TabIcon name="award" focused={focused} />,
        }}
      />
      {/* Pantallas accesibles desde el dashboard, sin botón propio en la tab bar */}
      <Tabs.Screen name="fleet" options={{ href: null, title: 'Mi flota' }} />
      <Tabs.Screen name="notifications" options={{ href: null, title: 'Notificaciones' }} />
      <Tabs.Screen name="operator" options={{ href: null, title: 'Operaciones' }} />
      <Tabs.Screen name="returns" options={{ href: null, title: 'Cargas de retorno' }} />
    </Tabs>
  )
}
