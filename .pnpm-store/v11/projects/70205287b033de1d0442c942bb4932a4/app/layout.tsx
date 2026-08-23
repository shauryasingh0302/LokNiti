import type { Metadata } from 'next';
import { DM_Sans, Manrope } from 'next/font/google';
import './globals.css';
const body = DM_Sans({ variable: '--font-body', subsets: ['latin'] });
const display = Manrope({ variable: '--font-display', subsets: ['latin'] });
export const metadata: Metadata = {
  title: 'LokNiti — Jan se samadhan tak',
  description: 'A collaboration platform turning local challenges into verified, funded solutions.',
  openGraph: {
    title: 'LokNiti — Jan se samadhan tak',
    description: 'Citizens, universities, and industry solving Jharkhand’s local challenges together.',
    images: [{ url: '/og.png', width: 1536, height: 1024, alt: 'LokNiti community innovation network' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'LokNiti — Jan se samadhan tak',
    description: 'From local challenges to verified, funded solutions.',
    images: ['/og.png'],
  },
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body className={`${body.variable} ${display.variable}`}>{children}</body></html>; }
