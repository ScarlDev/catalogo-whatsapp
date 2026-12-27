import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { estaVigente, diasRestantesPrueba } from '@/lib/plan';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { session, error } = await requireAuth();
  if (error) return error;

  return NextResponse.json({
    usuario: session.usuario,
    negocio: session.negocio,
    vigencia: session.negocio
      ? {
          vigente: estaVigente(session.negocio),
          diasRestantesPrueba: diasRestantesPrueba(session.negocio),
        }
      : null,
  });
}
