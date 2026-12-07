/**
 * 🔒 ROOT LAYOUT — DO NOT EDIT AFTER INITIAL SETUP
 * Loads the project typefaces and mounts the auth provider and app shell.
 * Display = Barlow Condensed (headings, buttons). Body = IBM Plex Sans.
 * Data = IBM Plex Mono (BDT, kWh). Bangla = Hind Siliguri, as a fallback in
 * every stack, so Bangla text renders properly inside English UI.
 */
import { Barlow_Condensed, IBM_Plex_Sans, IBM_Plex_Mono, Hind_Siliguri } from 'next/font/google';
import { AuthProvider } from '@/context/AuthContext';
import { LanguageProvider } from '@/i18n/LanguageProvider';
import './globals.css';
import AppShell from '@/components/AppShell';

const barlow = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
});
const plexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-sans',
  display: 'swap',
});
const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});
const hind = Hind_Siliguri({
  subsets: ['bengali'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-bangla',
  display: 'swap',
});

export const metadata = {
  title: 'ParkShare & Charge',
  description: 'Rent a parking space by the hour and charge your EV while you are there.',
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${barlow.variable} ${plexSans.variable} ${plexMono.variable} ${hind.variable}`}
    >
      <body>
        <LanguageProvider>
          <AuthProvider>
            <AppShell>{children}</AppShell>
          </AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
