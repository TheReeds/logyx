import { Text, TouchableOpacity } from 'react-native'
import { useRouter } from 'expo-router'
import { supabase } from '@/lib/supabase/client'
import { clearOrgCache } from '@/lib/hooks/use-org'

export function SignOutButton() {
  const router = useRouter()

  async function handleSignOut() {
    await supabase.auth.signOut()
    clearOrgCache()
    router.replace('/login')
  }

  return (
    <TouchableOpacity className="pr-4" onPress={handleSignOut}>
      <Text className="text-sm text-gray-500">Salir</Text>
    </TouchableOpacity>
  )
}
