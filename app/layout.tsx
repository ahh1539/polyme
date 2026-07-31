import type { Metadata } from 'next';
import { Fredoka, Nunito } from 'next/font/google';
import { AudioProvider } from '@/components/audio/AudioProvider';
import { AppProviders } from '@/components/providers/AppProviders';
import { SettingsEntry } from '@/components/settings/SettingsEntry';
import './globals.css';

const fredoka = Fredoka({
  variable: '--font-fredoka',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
});

const nunito = Nunito({
  variable: '--font-nunito',
  subsets: ['latin'],
  weight: ['400', '600', '700', '800'],
});

export const metadata: Metadata = {
  title: 'PolyMe',
  description: 'Build your blocky self. Break reality.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${fredoka.variable} ${nunito.variable} h-full antialiased`}
    >
      <body className="relative flex min-h-full flex-col font-sans text-[var(--poly-ink)]">
        <AppProviders>
          <AudioProvider>
            {children}
            <SettingsEntry />
          </AudioProvider>
        </AppProviders>
      </body>
    </html>
  );
}
