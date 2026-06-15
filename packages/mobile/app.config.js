// Inyecta configuración dinámica en expoConfig.extra desde variables de entorno.
// Expo carga automáticamente packages/mobile/.env al ejecutar `expo start`.
// El anon key de Supabase es público (protegido por RLS), por eso puede vivir
// en el cliente; el service_role NUNCA debe ir aquí.
const appJson = require('./app.json')

module.exports = () => ({
  owner: 'tomashacks2',
  ...appJson.expo,
  plugins: [...appJson.expo.plugins, 'expo-image-picker'],
  extra: {
    ...appJson.expo.extra,
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
    supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
  },
})
