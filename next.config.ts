const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true',
});

const isDev = process.env.NODE_ENV === 'development';
// Static pages cannot carry a per-request nonce, so inline scripts stay allowed.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval' https://va.vercel-scripts.com" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data: https:",
  "font-src 'self' data:",
  `connect-src 'self' blob: data: https:${isDev ? ' ws:' : ''}`,
  "media-src 'self' blob: https:",
  "worker-src 'self' blob:",
  'frame-src https://www.youtube-nocookie.com',
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ');

const nextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: contentSecurityPolicy },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
    ];
  },
  async redirects() {
    // Keep local OAuth state cookies on the same host as the callback.
    const url = process.env.AUTH_URL && new URL(process.env.AUTH_URL);
    if (!url || url.hostname !== 'localhost') return [];
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: '127[.]0[.]0[.]1' }],
        destination: url.origin + '/:path*',
        permanent: false,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'cdn.anihub.in.ua',
        pathname: '/file/media-bucket-anihub/media/anime/**',
      },
      {
        protocol: 'https',
        hostname: 'cdn.noitatnemucod.net',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'cdn.myanimelist.net',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'myanimelist.net',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 's4.anilist.co',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'anilist.co',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'artworks.thetvdb.com',
        pathname: '/**',
      },
    ],
    imageSizes: [
      16, 32, 48, 64, 96, 128, 160, 192, 224, 232, 240, 256, 288, 320, 384,
    ],
    qualities: [52, 55, 58, 60, 62, 65, 68, 70, 72, 75, 80, 82, 85, 90, 92, 95],
    formats: ['image/avif', 'image/webp'],
    // Catalog art URLs are content-addressed, so keep resized copies for 30 days.
    minimumCacheTTL: 60 * 60 * 24 * 30,
    unoptimized:
      process.env.NEXT_IMAGE_UNOPTIMIZED === 'true' ||
      (process.env.NODE_ENV === 'development' &&
        process.env.NEXT_IMAGE_OPTIMIZE_IN_DEV !== 'true'),
  },
};

module.exports = withBundleAnalyzer(nextConfig);
