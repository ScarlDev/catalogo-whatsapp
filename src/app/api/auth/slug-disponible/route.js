import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { validarSlug } from '@/lib/slug';
import { obtenerIpCliente, verificarRateLimit } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const ip = obtenerIpCliente(request);
  const limite = verificarRateLimit(`auth:slug:${ip}`, { maxPorMinuto: 60 });
  if (!limite.permitido) {
    return NextResponse.json(
      { disponible: false, slug: '', error: 'Demasiadas consultas seguidas. Espera unos segundos.' },
      {
        status: 429,
        headers: { 'Retry-After': String(limite.reintentarEnSegundos) },
      }
    );
  }

  const { searchParams } = new URL(request.url);
  const rawSlug = searchParams.get('slug') || '';

  const resultado = validarSlug(rawSlug);
  if (!resultado.valido) {
    return NextResponse.json({
      disponible: false,
      slug: resultado.slug,
      error: resultado.error,
    });
  }

  try {
    const existente = await prisma.negocio.findUnique({
      where: { slug: resultado.slug },
      select: { id: true },
    });

    if (existente) {
      return NextResponse.json({
        disponible: false,
        slug: resultado.slug,
        error: 'Este link ya está en uso. Prueba con otro.',
      });
    }

    return NextResponse.json({
      disponible: true,
      slug: resultado.slug,
      error: null,
    });
  } catch (error) {
    console.error('Error verificando disponibilidad de slug:', error);
    return NextResponse.json(
      { disponible: false, slug: resultado.slug, error: 'No se pudo verificar el link.' },
      { status: 500 }
    );
  }
}
