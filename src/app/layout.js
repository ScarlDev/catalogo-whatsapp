import './globals.css';
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from 'next/font/google';
import { getAppUrl } from '@/lib/env';

const fontDisplay = Bricolage_Grotesque({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const fontSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#FAF8F5',
};

export function generateMetadata() {
  let metadataBase;
  try {
    metadataBase = new URL(getAppUrl());
  } catch {
    metadataBase = new URL('http://localhost:3000');
  }

  return {
    metadataBase,
    title: 'CatálogoWhatsApp — Tu catálogo online con pedidos a WhatsApp',
    description:
      'Crea tu catálogo online en minutos desde tu celular y recibe pedidos ordenados directamente en tu WhatsApp. Prueba gratis por 14 días.',
  };
}

export default function RootLayout({ children }) {
  return (
    <html lang="es" className={`${fontSans.variable} ${fontDisplay.variable}`}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
