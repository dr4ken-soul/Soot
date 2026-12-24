import type { Metadata, Viewport } from 'next';
import { Newsreader, Inter, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';
import RegisterSW from '@/components/RegisterSW';

const newsreader = Newsreader({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-newsreader', display: 'swap' });
const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const plexMono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-plex-mono', display: 'swap' });

export const metadata: Metadata = {
  title: 'Soot',
  description: 'Satellite estimates of flaring at sites worldwide, from 2012 to 2025.',
  manifest: '/manifest.webmanifest',
  applicationName: 'Soot',
  appleWebApp: { capable: true, title: 'Soot', statusBarStyle: 'black-translucent' },
  icons: {
    icon: [
      { url: '/icons/soot-icon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon.ico', sizes: '48x48' },
    ],
    apple: '/icons/soot-icon-180.png',
  },
};

export const viewport: Viewport = {
  themeColor: '#0E1110',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={`${newsreader.variable} ${inter.variable} ${plexMono.variable}`}>
      <body className="bg-ground font-body text-ink-dark antialiased">
        {children}
        <RegisterSW />
      </body>
    </html>
  );
}
