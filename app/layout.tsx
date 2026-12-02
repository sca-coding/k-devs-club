import './globals.css';
import type { Metadata } from 'next';
import { Space_Grotesk } from 'next/font/google';
import { Toaster } from 'sonner';
import { MediaProtection } from '@/components/media-protection';

const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], weight: ['300', '400', '500', '600', '700'] });

export const metadata: Metadata = {
  title: 'K{devs} — KIIT Coding Club',
  description: 'From cursor to creator. KIIT Koding club community — workshops, hackathons, and real-world projects.',
  icons: {
    icon: '/Kdevs.png',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={spaceGrotesk.className}>
      <head>
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" />
      </head>
      <body className="min-h-screen bg-main text-white antialiased">
        {children}
        <MediaProtection />
        <Toaster theme="dark" position="bottom-right" richColors />
      </body>
    </html>
  );
}
