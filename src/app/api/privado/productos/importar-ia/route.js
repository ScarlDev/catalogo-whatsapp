import { NextResponse } from 'next/server';
import { requireNegocioSession } from '@/lib/auth';
import { estaVigente } from '@/lib/plan';
import { verificarRateLimit } from '@/lib/rate-limit';
import { ALLOWED_MIME_TO_EXT, MAX_IMAGE_BYTES } from '@/lib/upload';

export const dynamic = 'force-dynamic';

const VENTANA_IA_MS = 15 * 60 * 1000; // 15 minutos
const MAX_IMPORTACIONES_VENTANA = 8;
const MAX_PRODUCTOS_POR_IMPORT = 50;

function detectarTipoPorFirma(buffer) {
  if (!buffer || buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return 'image/png';
  }
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

function normalizarListaProductos(lista) {
  if (!Array.isArray(lista)) return [];
  const salida = [];
  for (const item of lista) {
    if (!item || typeof item !== 'object') continue;
    const nombre = String(item.nombre || '').trim().slice(0, 100);
    const precioRaw = String(item.precio ?? '').replace(/[^\d.,]/g, '').replace(',', '.');
    const precioNum = Number(precioRaw);
    if (!nombre || !Number.isFinite(precioNum) || precioNum < 0 || precioNum > 99999.99) continue;

    salida.push({
      nombre,
      precio: precioNum.toFixed(2),
      descripcion: String(item.descripcion || '').trim().slice(0, 400),
      categoria: String(item.categoria || '').trim().slice(0, 60),
    });

    if (salida.length >= MAX_PRODUCTOS_POR_IMPORT) break;
  }
  return salida;
}

/**
 * Parser local de respaldo para listas de texto pegadas desde WhatsApp cuando
 * todavía no se ha configurado GEMINI_API_KEY.
 */
function parsearTextoLocal(texto) {
  const lineas = String(texto || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let categoriaActual = '';
  const productos = [];

  for (const linea of lineas) {
    // Busca un precio al final de la línea: ej. "1/4 Pollo - S/ 18.50" o "Inca Kola 1.5L 9.50"
    const match = linea.match(
      /^[-•*\s]*(.+?)[\s\-–—:]+(?:S\/|US\$|\$|Bs\.?)?\s*(\d{1,5}(?:[.,]\d{1,2})?)\s*$/i
    );
    if (match) {
      const nombre = match[1].replace(/[.\-–—:]+$/, '').trim().slice(0, 100);
      const precioNum = Number(match[2].replace(',', '.'));
      if (nombre.length >= 2 && Number.isFinite(precioNum) && precioNum >= 0) {
        productos.push({
          nombre,
          precio: precioNum.toFixed(2),
          descripcion: '',
          categoria: categoriaActual,
        });
      }
      if (productos.length >= MAX_PRODUCTOS_POR_IMPORT) break;
    } else if (linea.length <= 50 && !/\d/.test(linea)) {
      // Línea corta sin números suele ser encabezado de categoría (ej. "POLLOS A LA BRASA")
      categoriaActual = linea.replace(/[*:#_]/g, '').trim().slice(0, 60);
    }
  }

  return productos;
}

async function analizarConGemini({ texto, imagenBase64, mimeType }) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;

  const prompt = [
    'Eres un asistente que digitaliza cartas y menús de restaurantes, pollerías y negocios de comida en Latinoamérica.',
    'Extrae todos los productos con su nombre, precio numérico (solo número con 2 decimales, sin símbolo de moneda), descripción corta opcional y categoría.',
    'Devuelve ÚNICAMENTE un objeto JSON válido con la estructura exacta:',
    '{"productos":[{"nombre":"...","precio":"18.50","descripcion":"...","categoria":"..."}]}',
    `Máximo ${MAX_PRODUCTOS_POR_IMPORT} productos. Si un producto no tiene descripción o categoría clara, usa cadena vacía "". No inventes precios.`,
  ].join('\n');

  const parts = [{ text: prompt }];
  if (texto) {
    parts.push({ text: `Texto de la carta o lista de precios:\n${texto}` });
  }
  if (imagenBase64 && mimeType) {
    parts.push({
      inlineData: {
        mimeType,
        data: imagenBase64,
      },
    });
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      apiKey
    )}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json',
        },
      }),
      signal: AbortSignal.timeout(25000),
    }
  );

  if (!res.ok) {
    const detalle = await res.text().catch(() => '');
    throw new Error(`Error consultando Gemini (${res.status}): ${detalle.slice(0, 200)}`);
  }

  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const parsed = JSON.parse(rawText);
  return normalizarListaProductos(parsed?.productos);
}

export async function POST(request) {
  const { session, error } = await requireNegocioSession();
  if (error) return error;

  if (!estaVigente(session.negocio)) {
    return NextResponse.json(
      { error: 'Tu catálogo está pausado. Activa o renueva tu plan para importar productos.' },
      { status: 403 }
    );
  }

  const limite = verificarRateLimit(`importar-ia:negocio:${session.negocioId}`, {
    maxIntentos: MAX_IMPORTACIONES_VENTANA,
    ventanaMs: VENTANA_IA_MS,
  });
  if (!limite.permitido) {
    return NextResponse.json(
      {
        error:
          'Has realizado varias importaciones seguidas. Espera unos minutos antes de volver a intentar.',
      },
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
    return NextResponse.json({ error: 'Formato de solicitud inválido.' }, { status: 400 });
  }

  const texto = String(formData.get('texto') || '').trim().slice(0, 8000);
  const file = formData.get('file');
  const tieneArchivo = file && typeof file.arrayBuffer === 'function' && file.size > 0;

  if (!texto && !tieneArchivo) {
    return NextResponse.json(
      { error: 'Sube una foto de tu carta o pega tu lista de precios en texto.' },
      { status: 400 }
    );
  }

  let imagenBase64 = null;
  let mimeType = null;

  if (tieneArchivo) {
    if (file.size > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        { error: 'La imagen supera los 5 MB. Toma una foto más liviana.' },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const mimeDetectado = detectarTipoPorFirma(buffer);
    mimeType = mimeDetectado || file.type;
    if (!mimeDetectado || !ALLOWED_MIME_TO_EXT[mimeType]) {
      return NextResponse.json(
        { error: 'Solo se permiten fotos JPG, PNG o WebP válidas.' },
        { status: 400 }
      );
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        {
          error:
            'La lectura de fotos con IA aún no está activada en este servidor (falta GEMINI_API_KEY). Mientras tanto puedes pegar tu carta en texto.',
        },
        { status: 503 }
      );
    }

    imagenBase64 = buffer.toString('base64');
  }

  try {
    if (process.env.GEMINI_API_KEY) {
      const productos = await analizarConGemini({ texto, imagenBase64, mimeType });
      if (!productos || productos.length === 0) {
        return NextResponse.json(
          {
            error:
              'No logramos detectar productos con precio. Prueba con una foto más nítida o pega la lista en texto.',
          },
          { status: 422 }
        );
      }
      return NextResponse.json({ productos, proveedor: 'gemini' });
    }

    const productos = parsearTextoLocal(texto);
    if (productos.length === 0) {
      return NextResponse.json(
        {
          error:
            'No detectamos líneas con formato "Nombre - Precio" (ej. 1/4 Pollo a la Brasa - 18.50).',
        },
        { status: 422 }
      );
    }

    return NextResponse.json({ productos, proveedor: 'texto' });
  } catch (err) {
    console.error('Error en importar-ia:', err);
    return NextResponse.json(
      { error: 'No se pudo analizar la carta en este momento. Inténtalo nuevamente.' },
      { status: 500 }
    );
  }
}
