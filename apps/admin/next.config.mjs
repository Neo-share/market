/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@repo/shared', '@repo/trpc', '@repo/db'],
  serverExternalPackages: ['@prisma/client', 'bcryptjs'],
  async rewrites() {
    const apiUrl = process.env.API_INTERNAL_URL ?? 'http://localhost:3001'
    return [
      { source: '/api/trpc/:path*', destination: `${apiUrl}/trpc/:path*` },
      { source: '/api/healthz', destination: `${apiUrl}/healthz` },
    ]
  },
}

export default nextConfig
