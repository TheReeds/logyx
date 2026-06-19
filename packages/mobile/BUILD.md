# Build APK for Android

## Prerrequisitos

- `pnpm install` en la raíz del monorepo
- Tokens de EAS configurados (`EXPO_TOKEN` o `eas login`)
- Las env vars `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_ANON_KEY` deben estar subidas como EAS secrets (ya están)

## Development APK (requiere Metro corriendo)

```sh
pnpm --filter @logyx/mobile exec eas build --platform android --profile development
```

Resultado: APK con expo-dev-client. Al abrirlo muestra pantalla "Development Server". Escaneá el QR de `pnpm expo start --tunnel` para cargar el JS.

## Preview APK (standalone, no necesita Metro)

```sh
pnpm --filter @logyx/mobile exec eas build --platform android --profile preview
```

Resultado: APK completo con JS embebido. Abre directo.

## Enlaces útiles

- [EAS Build Dashboard](https://expo.dev/accounts/tomashacks2/projects/logyx/builds)
- [Supabase Dashboard](https://supabase.com/dashboard/project/ilbroerteanqdwgbxtdy)

## Si el build falla

1. Revisar los logs en el link que muestra `eas build`
2. Errores comunes:
   - **Gradle fail**: falta algún peer dep (`babel-preset-expo`, `react-native-worklets`)
   - **Env vars no encontradas**: subir a EAS con `eas env:create --scope project --name X --value Y --environment preview --visibility plaintext`
   - **React version mismatch**: `pnpm --filter @logyx/mobile add react@X` (match con react-native-renderer)
