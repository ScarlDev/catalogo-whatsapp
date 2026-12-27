import './globals.css';
import { getAppUrl } from '@/lib/env';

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
    <html lang="es">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
