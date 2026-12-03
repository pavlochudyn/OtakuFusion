import { Header } from '../components/CoreLayout/Header/Header';
import { Footer } from '../components/CoreLayout/Footer/Footer';
import { Montserrat, Playfair_Display, Rubik } from 'next/font/google';
import '../style/main.scss';
import { Suspense } from 'react';
import { InitialLoader } from '@/components/ui/InitialLoader/InitialLoader';
import { AppToaster } from '@/components/ui/AppToaster';
import { AuthProvider } from '@/context/AuthContext';
import { ThemeProvider } from '@/features/theme/ThemeProvider';
import { THEME_BOOTSTRAP_SCRIPT } from '@/features/theme/theme';
import { I18nProvider } from '@/i18n/I18nProvider';
import type { Viewport } from 'next';
import { QueryProvider } from '@/components/providers/query-provider';
import { AuthQueryBridge } from '@/components/providers/auth-query-bridge';
import { Analytics } from '@vercel/analytics/react';

/** Do not import `@/lib/env` in root layout — `EnvSchema.parse` fails on `next build` without all secrets on Vercel. */
const siteUrl =
  (typeof process.env.NEXT_PUBLIC_SITE_URL === 'string' &&
  process.env.NEXT_PUBLIC_SITE_URL.trim()
    ? process.env.NEXT_PUBLIC_SITE_URL.trim().replace(/\/+$/, '')
    : null) ?? 'https://otakufusion.com';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0c0c0e' },
    { media: '(prefers-color-scheme: light)', color: '#0c0c0e' },
  ],
};

export const metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: 'OtakuFusion',
  title: {
    default: 'OtakuFusion — Portfolio demo',
    template: '%s · OtakuFusion',
  },
  description:
    'Personal portfolio demo of an anime catalog, HLS player, and accounts. Not a commercial streaming service. Third-party media stays with its owners.',
  keywords: [
    'OtakuFusion',
    'portfolio',
    'Next.js',
    'HLS player',
    'anime catalog demo',
  ],
  authors: [{ name: 'Pavlo Chudyn', url: 'https://github.com/pavlochudyn' }],
  creator: 'Pavlo Chudyn',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: siteUrl,
    siteName: 'OtakuFusion',
    title: 'OtakuFusion — Portfolio demo',
    description:
      'Personal portfolio demo of an anime catalog, HLS player, and accounts. Not a commercial streaming service.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'OtakuFusion — Portfolio demo',
    description:
      'Personal portfolio demo. Not a commercial streaming service.',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
  icons: {
    icon: [{ url: '/icon.png', type: 'image/png' }],
    apple: [{ url: '/icon.png', type: 'image/png' }],
  },
};

const montserrat = Montserrat({
  weight: ['400', '700'],
  subsets: ['latin', 'cyrillic'],
});

const rubik = Rubik({
  weight: ['400', '500', '700'],
  subsets: ['latin', 'cyrillic'],
});

const playfair = Playfair_Display({
  weight: ['600', '700'],
  subsets: ['latin', 'cyrillic'],
  variable: '--font-hero-display',
});

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP_SCRIPT }} />
        <link rel="dns-prefetch" href="https://s4.anilist.co" />
        <link rel="dns-prefetch" href="https://artworks.thetvdb.com" />
      </head>
      <body
        className={`${montserrat.className} ${rubik.className} ${playfair.variable}`}
        suppressHydrationWarning
      >
        <Suspense fallback={<InitialLoader />}>
          <QueryProvider>
            <I18nProvider>
              <ThemeProvider>
                <AuthProvider>
                  <AuthQueryBridge />
                  <div className="layout">
                    <Header />
                    <main className="main">{children}</main>
                    <Footer />
                  </div>
                  <AppToaster />
                </AuthProvider>
              </ThemeProvider>
            </I18nProvider>
          </QueryProvider>
        </Suspense>
        <Analytics />
      </body>
    </html>
  );
}
