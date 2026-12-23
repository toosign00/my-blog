import createMDX from '@next/mdx';
import type { NextConfig } from 'next';

const withMDX = createMDX({
  options: {
    remarkPlugins: ['remarkGfm'],
  },
});

const securityHeaders = [
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

// Static CSP: nonces would force every prerendered page to render dynamically, so
// Next's inline bootstrap scripts need 'unsafe-inline'. Production only, because the
// dev server needs eval and HMR websockets.
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://giscus.app",
  "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://giscus.app",
  "font-src 'self' https://cdn.jsdelivr.net",
  // Link preview thumbnails and favicons come from arbitrary sites.
  "img-src 'self' data: https:",
  `connect-src 'self' https://files.toosign.me${process.env.NEXT_PUBLIC_POSTHOG_KEY ? ' https://us.i.posthog.com' : ''}`,
  "media-src 'self' https://files.toosign.me",
  'frame-src https://giscus.app',
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ');

const staticAssetCacheHeaders = [
  {
    key: 'Cache-Control',
    value: 'public, max-age=604800, must-revalidate',
  },
  {
    key: 'Vercel-CDN-Cache-Control',
    value: 'public, max-age=2592000',
  },
];

const imageCdnCacheHeader = {
  key: 'Vercel-CDN-Cache-Control',
  value: 'public, max-age=2592000',
};

const nextConfig: NextConfig = {
  ...(process.env.E2E_TEST === '1' && { distDir: '.next-e2e' }),
  agentRules: false,
  poweredByHeader: false,
  trailingSlash: false,
  transpilePackages: ['react-activity-calendar'],
  async headers() {
    const isProd = process.env.NODE_ENV === 'production';
    return [
      {
        source: '/console/:path*',
        headers: [
          { key: 'Cache-Control', value: 'private, no-store' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      },
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
      ...(isProd
        ? [
            {
              source: '/(.*)',
              headers: [{ key: 'Content-Security-Policy', value: contentSecurityPolicy }],
            },
            {
              source: '/favicon.svg',
              headers: staticAssetCacheHeaders,
            },
            {
              source: '/assets/:path*',
              headers: staticAssetCacheHeaders,
            },
            {
              source: '/covers/:path*',
              headers: staticAssetCacheHeaders,
            },
            {
              source: '/_next/image',
              headers: [imageCdnCacheHeader],
            },
          ]
        : []),
    ];
  },
  pageExtensions: ['js', 'jsx', 'mdx', 'ts', 'tsx'],
  experimental: {
    ...(process.env.E2E_TEST === '1' && { testProxy: true }),
    mdxRs: {
      mdxType: 'gfm',
    },
  },
  images: {
    minimumCacheTTL: 604800,
    qualities: [75, 100],
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
      },
      {
        protocol: 'https',
        hostname: 'files.toosign.me',
      },
    ],
  },
};

export default withMDX(nextConfig);
