import fs from 'fs/promises';
import path from 'path';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const MIME_BY_EXT = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

export async function GET(_request, { params }) {
  const { negocioId, filename } = await params;

  if (
    !/^[a-zA-Z0-9_-]{3,64}$/.test(negocioId || '') ||
    !/^[a-zA-Z0-9._-]{3,128}$/.test(filename || '') ||
    filename.includes('..')
  ) {
    return NextResponse.json({ error: 'Archivo no válido.' }, { status: 400 });
  }

  const ext = path.extname(filename).toLowerCase();
  const contentType = MIME_BY_EXT[ext];
  if (!contentType) {
    return NextResponse.json({ error: 'Tipo de archivo no permitido.' }, { status: 400 });
  }

  const ruta = path.join(process.cwd(), '.uploads', negocioId, filename);

  try {
    const buffer = await fs.readFile(ruta);
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Imagen no encontrada.' }, { status: 404 });
  }
}
