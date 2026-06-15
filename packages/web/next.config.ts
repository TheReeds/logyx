import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  output: 'standalone',
  transpilePackages: ['@logyx/shared'],
  typedRoutes: true,
}

export default nextConfig
