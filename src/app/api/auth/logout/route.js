import { NextResponse } from 'next/server';
import { limpiarCookieSesion } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  const fetchSite = request.headers.get('sec-fetch-site');
  if (fetchSite === 'cross-site') {
    return NextResponse.json({ error: 'Solicitud de origen no permitido.' }, { status: 403 });
  }

  const response = NextResponse.json({ ok: true });
  return limpiarCookieSesion(response);
}
