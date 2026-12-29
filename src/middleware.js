import { NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { getPublicHttpsOrigin } from '@/lib/env';

const SESSION_COOKIE_NAME = 'catalogo_session';

async function verificarJwtEdge(token) {
  const secret = process.env.AUTH_SECRET;
  if (!token || !secret || secret.length < 16) return null;

  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret));
    if (!payload?.sub) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function middleware(request) {
  const { pathname, search } = request.nextUrl;
  if (process.env.NODE_ENV === 'production') {
    const protocolo = request.headers.get('x-forwarded-proto')?.split(',').at(-1)?.trim();
    const origenHttps = protocolo === 'http' ? getPublicHttpsOrigin() : null;
    if (origenHttps) {
      const destino = new URL(origenHttps);
      destino.pathname = pathname;
      destino.search = search;
      return NextResponse.redirect(destino, 308);
    }
  }

  const esAdmin = pathname === '/admin' || pathname.startsWith('/admin/');
  const esPanel = pathname === '/panel' || pathname.startsWith('/panel/');
  if (!esPanel && !esAdmin) return NextResponse.next();

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const payload = await verificarJwtEdge(token);

  if (!payload) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (esAdmin && payload.rol !== 'superadmin') {
    return NextResponse.redirect(new URL('/panel', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/:path*'],
};
