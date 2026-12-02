import type { NextConfig } from 'next';

/**
 * The browser only ever talks to this portal's origin. Administrative API calls are proxied to the backend,
 * so the session cookie is set on the portal origin, is HttpOnly, and is never readable by page scripts.
 */
const backendOrigin = process.env.ADMIN_API_ORIGIN ?? 'http://localhost:3000';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async rewrites() {
    return [{ source: '/admin/api/:path*', destination: `${backendOrigin}/admin/api/:path*` }];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};

export default nextConfig;
