import { Header } from '../components/CoreLayout/Header/Header';
import { MobileNav } from '../components/CoreLayout/MobileNav/MobileNav';
import { Footer } from '../components/CoreLayout/Footer/Footer';
import { Inter } from 'next/font/google';
import '../style/main.scss';
import { Suspense } from 'react';
import { InitialLoader } from '@/components/ui/InitialLoader/InitialLoader';
import { AppToaster } from '@/components/ui/AppToaster';
import { ProfileCache } from '@/features/profile/ui/ProfileCache';
import { SyncWorker } from '@/features/profile/ui/sync/AutoSync';
import { AuthContent, AuthProvider } from '@/context/AuthContext';
import { ThemeProvider } from '@/features/theme/ThemeProvider';
import { THEME_BOOTSTRAP_SCRIPT } from '@/features/theme/theme';
import { I18nProvider } from '@/i18n/I18nProvider';
import type { Viewport } from 'next';
import { QueryProvider } from '@/components/providers/query-provider';
import { AuthQueryBridge } from '@/components/providers/auth-query-bridge';
import { getSiteMetadataUrl } from '@/lib/site-metadata-url';
import { TabTitle } from '@/components/providers/TabTitle';
import { pageMetadata, SITE_DESCRIPTION } from '@/config/page-meta';
import { Analytics } from '@vercel/analytics/react';

/** Do not import `@/lib/env` in root layout — `EnvSchema.parse` fails on `next build` without all secrets on Vercel. */
const siteUrl = getSiteMetadataUrl();

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0b0e18' },
    { media: '(prefers-color-scheme: light)', color: '#0b0e18' },
  ],
};

const home = pageMetadata('home').title as string;

export const metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: 'Aniway',
  title: {
    default: home,
    template: '%s · Aniway',
  },
  description: SITE_DESCRIPTION,
  keywords: [
    'Aniway',
    'аніме',
    'каталог аніме',
    'аніме українською',
    'календар серій',
  ],
  authors: [{ name: 'Pavlo Chudyn', url: 'https://github.com/pavlochudyn' }],
  creator: 'Pavlo Chudyn',
  openGraph: {
    type: 'website',
    locale: 'uk_UA',
    siteName: 'Aniway',
  },
  // Link previews reuse the title and description of each page.
  twitter: { card: 'summary_large_image' },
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

const inter = Inter({ subsets: ['latin', 'cyrillic'], variable: '--av-font' });
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      className={inter.variable}
      lang="en"
      data-theme="dark"
      data-way-motion="on"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP_SCRIPT }} />
        <link rel="dns-prefetch" href="https://s4.anilist.co" />
        <link rel="dns-prefetch" href="https://artworks.thetvdb.com" />
      </head>
      <body
        className={`${inter.className} ${inter.variable}`}
        suppressHydrationWarning
      >
        <Suspense fallback={<InitialLoader />}>
          <QueryProvider>
            <I18nProvider>
              <Suspense fallback={null}>
                <TabTitle />
              </Suspense>
              <ThemeProvider>
                <AuthProvider>
                  <SyncWorker />
                  <AuthQueryBridge />
                  <div className="layout">
                    <Header />
                    <main className="main">
                      <ProfileCache>
                        <AuthContent>{children}</AuthContent>
                      </ProfileCache>
                    </main>
                    <Suspense fallback={null}>
                      <Footer />
                    </Suspense>
                    <MobileNav />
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
