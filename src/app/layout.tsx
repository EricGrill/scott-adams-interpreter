import type { Metadata } from 'next';
import { IBM_Plex_Mono } from 'next/font/google';
import './globals.css';

const mono = IBM_Plex_Mono({
  weight: ['400', '700'],
  subsets: ['latin'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'SAA VM - Scott Adams Adventure Virtual Machine',
  description: 'A modern interpreter for classic Scott Adams text adventures. Load your own .DAT or .SAO game files.',
  keywords: ['text adventure', 'interactive fiction', 'scott adams', 'retro gaming', 'interpreter'],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={mono.className}>{children}</body>
    </html>
  );
}
