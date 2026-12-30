const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true',
});

const nextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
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
    unoptimized:
      process.env.NEXT_IMAGE_UNOPTIMIZED === 'true' ||
      (process.env.NODE_ENV === 'development' &&
        process.env.NEXT_IMAGE_OPTIMIZE_IN_DEV !== 'true'),
  },
};

module.exports = withBundleAnalyzer(nextConfig);
