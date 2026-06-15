#!/bin/sh
# Primer setup del proyecto LOGYX

set -e

# Copiar .env si no existe
if [ ! -f .env.local ]; then
  cp .env.example .env.local
  echo "✓ .env.local creado — edítalo con tus credenciales de Supabase antes de continuar"
fi

# Construir imágenes
echo "→ Construyendo imágenes Docker..."
docker compose build

echo ""
echo "✓ Listo. Comandos disponibles:"
echo ""
echo "  docker compose up web          → Solo Next.js en localhost:3000"
echo "  docker compose up mobile       → Solo Expo (Metro en :8081)"
echo "  docker compose up              → Web + Mobile"
echo "  docker compose --profile local up  → Web + Mobile + Supabase local"
echo ""
echo "  Al añadir un paquete nuevo:    docker compose build"
