import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ ok: true, db: 'connected' });
  } catch (error) {
    console.error('Error en healthcheck de base de datos:', error);
    return NextResponse.json(
      { ok: false, db: 'error', message: 'No se pudo conectar a la base de datos.' },
      { status: 500 }
    );
  }
}
