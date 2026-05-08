import type { Metadata } from 'next';
import { Newsreader, Manrope, JetBrains_Mono } from 'next/font/google';
import { ClerkProvider } from '@clerk/nextjs';
import { Cursor } from '@/components/cursor';
import './globals.css';

const newsreader = Newsreader({
  variable: '--font-serif',
  subsets: ['latin'],
  display: 'swap',
  style: ['normal', 'italic'],
  weight: ['200', '300', '400', '500', '600', '700'],
});
const manrope = Manrope({
  variable: '--font-sans',
  subsets: ['latin'],
  display: 'swap',
  weight: ['200', '300', '400', '500', '600', '700', '800'],
});
const jetbrains = JetBrains_Mono({
  variable: '--font-mono',
  subsets: ['latin'],
  display: 'swap',
  weight: ['300', '400', '500'],
});

export const metadata: Metadata = {
  title: { default: 'Elysium Labs', template: '%s — Elysium Labs' },
  description: "AI venture studio. We don't write checks — we co-found.",
};

const BYPASS = process.env.DEV_BYPASS_AUTH === '1';

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const html = (
    <html
      lang="en"
      className={`${newsreader.variable} ${manrope.variable} ${jetbrains.variable}`}
    >
      <body>
        <Cursor />
        {children}
      </body>
    </html>
  );

  // ClerkProvider hits the Clerk API on every request. In bypass mode we skip
  // it so the app runs without valid Clerk keys / a real session.
  return BYPASS ? html : <ClerkProvider>{html}</ClerkProvider>;
}
