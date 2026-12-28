import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { esPublicIdDeNegocio } from '@/lib/validators';

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_MIME_TO_EXT = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export function cloudinaryConfigurado() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

function aplicarTransformacionCloudinary(secureUrl) {
  if (!secureUrl || !secureUrl.includes('/image/upload/')) return secureUrl;
  return secureUrl.replace('/image/upload/', '/image/upload/f_auto,q_auto,w_800,c_limit/');
}

export async function subirImagen({ buffer, mimeType, negocioId, tipo = 'productos' }) {
  const ext = ALLOWED_MIME_TO_EXT[mimeType];
  if (!ext) {
    throw new Error('Formato no permitido. Usa JPG, PNG o WebP.');
  }

  if (buffer.length > MAX_IMAGE_BYTES) {
    throw new Error('La imagen supera el límite máximo de 5 MB.');
  }

  // 1. Subida firmada a Cloudinary cuando las credenciales están configuradas
  if (cloudinaryConfigurado()) {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;
    const timestamp = Math.floor(Date.now() / 1000);
    const folder = `catalogo-whatsapp/${negocioId}/${tipo}`;

    const paramsToSign = `folder=${folder}&timestamp=${timestamp}`;
    const signature = crypto
      .createHash('sha1')
      .update(`${paramsToSign}${apiSecret}`)
      .digest('hex');

    const formData = new FormData();
    formData.append('file', new Blob([buffer], { type: mimeType }), `upload.${ext}`);
    formData.append('api_key', apiKey);
    formData.append('timestamp', String(timestamp));
    formData.append('folder', folder);
    formData.append('signature', signature);

    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: 'POST',
      body: formData,
    });

    const data = await res.json();
    if (!res.ok || !data.secure_url) {
      throw new Error(data?.error?.message || 'Error subiendo imagen a Cloudinary.');
    }

    return {
      url: aplicarTransformacionCloudinary(data.secure_url),
      publicId: data.public_id || null,
      proveedor: 'cloudinary',
    };
  }

  // 2. Fallback local para desarrollo (cuando Cloudinary aún no tiene credenciales en .env)
  if (process.env.NODE_ENV !== 'production' || process.env.ALLOW_LOCAL_UPLOADS === 'true') {
    const safeNegocioId = String(negocioId).replace(/[^a-zA-Z0-9_-]/g, '');
    const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
    const dir = path.join(process.cwd(), '.uploads', safeNegocioId);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, filename), buffer);

    return {
      url: `/api/uploads/${safeNegocioId}/${filename}`,
      publicId: `local:${safeNegocioId}/${filename}`,
      proveedor: 'local',
    };
  }

  throw new Error(
    'Cloudinary no está configurado. Agrega CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY y CLOUDINARY_API_SECRET en .env.'
  );
}

/**
 * Elimina una imagen huérfana (en Cloudinary o en almacenamiento local `.uploads/`)
 * validando estrictamente que pertenezca al negocio autenticado (defensa contra IDOR).
 */
export async function eliminarImagen(publicId, negocioIdEsperado) {
  if (!publicId || typeof publicId !== 'string') {
    return { ok: true, omitido: true };
  }

  if (!negocioIdEsperado || !esPublicIdDeNegocio(publicId, negocioIdEsperado)) {
    console.warn('Intento bloqueado de eliminar imagen fuera del negocio:', {
      publicId,
      negocioIdEsperado,
    });
    return { ok: false, bloqueado: true };
  }

  try {
    if (publicId.startsWith('local:')) {
      const relativo = publicId.slice('local:'.length);
      const partes = relativo.split('/');
      if (partes.length !== 2) return { ok: false };
      const [negocioId, filename] = partes;
      if (
        !/^[a-zA-Z0-9_-]{3,64}$/.test(negocioId) ||
        !/^[a-zA-Z0-9._-]{3,128}$/.test(filename) ||
        filename.includes('..')
      ) {
        return { ok: false };
      }

      const ruta = path.join(process.cwd(), '.uploads', negocioId, filename);
      await fs.unlink(ruta).catch((err) => {
        if (err?.code !== 'ENOENT') throw err;
      });
      return { ok: true, proveedor: 'local' };
    }

    if (cloudinaryConfigurado()) {
      const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
      const apiKey = process.env.CLOUDINARY_API_KEY;
      const apiSecret = process.env.CLOUDINARY_API_SECRET;
      const timestamp = Math.floor(Date.now() / 1000);
      const paramsToSign = `public_id=${publicId}&timestamp=${timestamp}`;
      const signature = crypto
        .createHash('sha1')
        .update(`${paramsToSign}${apiSecret}`)
        .digest('hex');

      const formData = new FormData();
      formData.append('public_id', publicId);
      formData.append('api_key', apiKey);
      formData.append('timestamp', String(timestamp));
      formData.append('signature', signature);

    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`, {
      method: 'POST',
      body: formData,
      signal: AbortSignal.timeout(5000),
    });

      return { ok: res.ok, proveedor: 'cloudinary' };
    }

    return { ok: true, omitido: true };
  } catch (err) {
    console.warn('No se pudo eliminar imagen huérfana:', publicId, err?.message || err);
    return { ok: false };
  }
}
