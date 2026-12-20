import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Build the whole site as static HTML into ./out so Cloudflare can serve it
  output: 'export',
  // Folder-style URLs (/about/ -> /about/index.html) work best with static hosting
  trailingSlash: true,
  images: {
    // Next's image optimizer needs a server, which a static site doesn't have
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },
}

export default nextConfig
