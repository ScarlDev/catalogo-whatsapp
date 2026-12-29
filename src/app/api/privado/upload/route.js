import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireNegocioSession } from '@/lib/auth';
import { estaVigente } from '@/lib/plan';
import { verificarRateLimit } from '@/lib/rate-limit';
import { esPublicIdDeNegocio } from '@/lib/validators';
import { ALLOWED_MIME_TO_EXT, MAX_IMAGE_BYTES, eliminarImagen, subirImagen } from '@/lib/upload';

export const dynamic = 'force-dynamic';

const VENTANA_UPLOAD_MS = 10 * 60 * 1000; // 10 minutos
const MAX_UPLOADS_VENTANA = 20;

function detectarTipoPorFirma(buffer) {
  if (!buffer || buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'image/png';
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

export async function POST(request) {
  const { session, error } = await requireNegocioSession();
  if (error) return error;

  if (!estaVigente(session.negocio)) {
    return NextResponse.json(
      { error: 'Tu catálogo está pausado. Activa o renueva tu plan para subir nuevas imágenes.' },
      { status: 403 }
    );
  }

  const limite = verificarRateLimit(`upload:negocio:${session.negocioId}`, {
    maxIntentos: MAX_UPLOADS_VENTANA,
    ventanaMs: VENTANA_UPLOAD_MS,
  });
  if (!limite.permitido) {
    return NextResponse.json(
      { error: 'Has subido muchas imágenes en poco tiempo. Espera unos minutos e intenta nuevamente.' },
      {
        status: 429,
        headers: { 'Retry-After': String(limite.reintentarEnSegundos) },
      }
    );
  }

  let formData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: 'Formato de subida inválido.' }, { status: 400 });
  }

  const file = formData.get('file');
  const tipoSolicitado = formData.get('tipo');
  const tipo =
    tipoSolicitado === 'logos' || tipoSolicitado === 'pagos' ? tipoSolicitado : 'productos';

  if (!file || typeof file.arrayBuffer !== 'function') {
    return NextResponse.json({ error: 'Debes seleccionar una imagen.' }, { status: 400 });
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return NextResponse.json(
      { error: 'La imagen pesa más de 5 MB. Intenta con una foto más liviana.' },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const mimeDetectado = detectarTipoPorFirma(buffer);
  const mimeType = mimeDetectado || file.type;

  if (!mimeDetectado || !ALLOWED_MIME_TO_EXT[mimeType]) {
    return NextResponse.json(
      { error: 'Solo se permiten imágenes JPG, PNG o WebP válidas.' },
      { status: 400 }
    );
  }

  try {
    const resultado = await subirImagen({
      buffer,
      mimeType,
      negocioId: session.negocioId,
      tipo,
    });

    return NextResponse.json(resultado, { status: 201 });
  } catch (err) {
    console.error('Error subiendo imagen:', err);
    return NextResponse.json(
      { error: err.message || 'No se pudo subir la imagen.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  const { session, error } = await requireNegocioSession();
  if (error) return error;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Solicitud JSON inválida.' }, { status: 400 });
  }

  const publicId = typeof body?.publicId === 'string' ? body.publicId.trim() : '';
  if (!publicId || !esPublicIdDeNegocio(publicId, session.negocioId)) {
    return NextResponse.json(
      { error: 'Identificador de imagen no válido para este negocio.' },
      { status: 400 }
    );
  }

  // Solo permite limpiar archivos temporales que aún no están guardados en BD
  const [enProducto, enLogo] = await Promise.all([
    prisma.producto.findFirst({
      where: { negocioId: session.negocioId, fotoPublicId: publicId },
      select: { id: true },
    }),
    prisma.negocio.findFirst({
      where: {
        id: session.negocioId,
        OR: [{ logoPublicId: publicId }, { yapeQrPublicId: publicId }],
      },
      select: { id: true },
    }),
  ]);

  if (enProducto || enLogo) {
    return NextResponse.json({ ok: true, omitido: true });
  }

  await eliminarImagen(publicId, session.negocioId);
  return NextResponse.json({ ok: true });
}
