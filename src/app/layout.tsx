import type { Metadata } from 'next';
import {
  Plus_Jakarta_Sans,
  Inter,
  Noto_Nastaliq_Urdu,
} from 'next/font/google';
import './globals.css';
import { AppProviders } from '@/shared/components/ui';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const notoNastaliqUrdu = Noto_Nastaliq_Urdu({
  subsets: ['arabic'],
  weight: ['400', '700'],
  variable: '--font-urdu',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Karobar Jadeed — White-Label Restaurant QR Menu, KDS & POS SaaS',
  description:
    'Enterprise-grade, multi-tenant White-Label Restaurant QR Menu, Kitchen Display System (KDS), Counter POS & Owner Analytics platform by Karobar Jadeed.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${inter.variable} ${notoNastaliqUrdu.variable}`}
    >
      <body className={`${plusJakartaSans.className} font-sans antialiased`}>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
