import type { Metadata, Viewport } from 'next';
import { Alex_Brush, Cinzel, Cormorant_Garamond, Great_Vibes, Jost } from 'next/font/google';
import { wedding } from '@/data/wedding';
import './globals.css';

const alexBrush = Alex_Brush({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-alexbrush',
  display: 'swap',
});

// Guest names: closest match to the lettering on the printed card
const greatVibes = Great_Vibes({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-greatvibes',
  display: 'swap',
});

// Trajan-style capitals, as used for the "&" on the printed card
const cinzel = Cinzel({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-cinzel',
  display: 'swap',
});

const cormorant =Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
  display: 'swap',
});

const jost = Jost({
  subsets: ['latin'],
  weight: ['300', '400', '500'],
  variable: '--font-jost',
  display: 'swap',
});

const names = `${wedding.bride.name} & ${wedding.groom.name}`;

export const metadata: Metadata = {
  title: `${names} — Wedding Invitation`,
  description: `You are invited to celebrate the wedding of ${names}.`,
  openGraph: {
    title: `${names} — Wedding Invitation`,
    description: `Join us on ${wedding.dateLabel} at ${wedding.venue.name}.`,
    images: [wedding.coverImage],
  },
};

export const viewport: Viewport = {
  themeColor: '#fdf2f4',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${alexBrush.variable} ${greatVibes.variable} ${cinzel.variable} ${cormorant.variable} ${jost.variable}`}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
