import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Lets studios open at <slug>.localhost during development.
  allowedDevOrigins: ['*.localhost'],
}

export default nextConfig
