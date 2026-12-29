import { z } from 'zod';
import { normalizarWhatsapp, validarTelefonoWhatsapp } from '@/lib/whatsapp';
import { generarSlug, validarSlug } from '@/lib/slug';

const emailSchema = z
  .string({ required_error: 'Ingresa tu correo electrónico.' })
  .trim()
  .toLowerCase()
  .email('Ingresa un correo electrónico válido.')
  .max(120, 'El correo es demasiado largo.');

const passwordSchema = z
  .string({ required_error: 'Ingresa una contraseña.' })
  .min(8, 'La contraseña debe tener al menos 8 caracteres.')
  .max(72, 'La contraseña no puede superar los 72 caracteres.');

export const MONEDAS_SOPORTADAS = [
  { codigo: 'PEN', simbolo: 'S/', pais: 'PE', nombre: 'Sol peruano (S/)' },
  { codigo: 'USD', simbolo: '$', pais: 'US', nombre: 'Dólar ($)' },
  { codigo: 'MXN', simbolo: '$', pais: 'MX', nombre: 'Peso mexicano ($)' },
  { codigo: 'COP', simbolo: '$', pais: 'CO', nombre: 'Peso colombiano ($)' },
  { codigo: 'CLP', simbolo: '$', pais: 'CL', nombre: 'Peso chileno ($)' },
  { codigo: 'ARS', simbolo: '$', pais: 'AR', nombre: 'Peso argentino ($)' },
  { codigo: 'BOB', simbolo: 'Bs', pais: 'BO', nombre: 'Boliviano (Bs)' },
];

export function buscarMonedaSoportada(codigo) {
  if (!codigo) return null;
  const norm = String(codigo).trim().toUpperCase();
  return MONEDAS_SOPORTADAS.find((m) => m.codigo === norm) || null;
}

export function esPublicIdDeNegocio(publicId, negocioId) {
  if (publicId === null || publicId === undefined || publicId === '') return true;
  if (!negocioId || typeof negocioId !== 'string') return false;

  const str = String(publicId).trim();
  const safeNegocioId = negocioId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!safeNegocioId || str.length > 255) return false;
  if (str.includes('..') || /[\s"'<>\\]/.test(str)) return false;

  if (str.startsWith(`local:${safeNegocioId}/`)) {
    const filename = str.slice(`local:${safeNegocioId}/`.length);
    return /^[a-zA-Z0-9._-]{3,128}$/.test(filename);
  }

  if (str.startsWith(`catalogo-whatsapp/${safeNegocioId}/`)) {
    const resto = str.slice(`catalogo-whatsapp/${safeNegocioId}/`.length);
    return /^(productos|logos|pagos)\/[a-zA-Z0-9/_-]{1,180}$/.test(resto);
  }

  return false;
}

export function esUrlImagenSegura(valor, negocioId = null) {
  if (valor === null || valor === undefined || valor === '') return true;
  const str = String(valor).trim();
  if (str.length > 500) return false;
  if (str.includes('..') || /[\s"'<>]/.test(str)) return false;

  const matchLocal = str.match(/^\/api\/uploads\/([a-zA-Z0-9_-]{3,64})\/([a-zA-Z0-9._-]{3,128})$/);
  if (matchLocal) {
    if (negocioId && matchLocal[1] !== negocioId) return false;
    return true;
  }
  if (/^\/demo\/[a-zA-Z0-9._-]{3,128}$/.test(str)) {
    return true;
  }

  try {
    const parsed = new URL(str);
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'res.cloudinary.com') {
      return false;
    }
    if (negocioId && !parsed.pathname.includes(`/catalogo-whatsapp/${negocioId}/`)) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function crearUrlImagenOpcionalSchema(negocioId = null) {
  return z
    .string()
    .trim()
    .max(500, 'La URL de imagen es demasiado larga.')
    .refine((v) => esUrlImagenSegura(v, negocioId), {
      message: 'URL de imagen no permitida. Sube la foto desde el selector.',
    })
    .nullable()
    .optional()
    .transform((v) => (v === '' ? null : v));
}

function crearPublicIdOpcionalSchema(negocioId = null) {
  return z
    .string()
    .trim()
    .max(255)
    .refine((v) => !negocioId || esPublicIdDeNegocio(v, negocioId), {
      message: 'Identificador de imagen no permitido para este negocio.',
    })
    .nullable()
    .optional()
    .transform((v) => (v === '' ? null : v));
}

const urlImagenOpcionalSchema = crearUrlImagenOpcionalSchema(null);
const urlImagenCrearSchema = urlImagenOpcionalSchema.transform((v) => (v === undefined ? null : v));

export const registroSchema = z
  .object({
    nombreUsuario: z
      .string({ required_error: 'Ingresa tu nombre.' })
      .trim()
      .min(2, 'Tu nombre debe tener al menos 2 caracteres.')
      .max(80, 'Tu nombre es demasiado largo.'),
    email: emailSchema,
    password: passwordSchema,
    nombreNegocio: z
      .string({ required_error: 'Ingresa el nombre de tu negocio.' })
      .trim()
      .min(2, 'El nombre del negocio debe tener al menos 2 caracteres.')
      .max(80, 'El nombre del negocio es demasiado largo.'),
    slug: z.string().trim().optional().default(''),
    moneda: z.string().trim().toUpperCase().optional().default('PEN'),
    whatsapp: z
      .string({ required_error: 'Ingresa tu número de WhatsApp.' })
      .trim()
      .min(8, 'Ingresa un número de WhatsApp válido.'),
  })
  .superRefine((data, ctx) => {
    const monedaInfo = buscarMonedaSoportada(data.moneda);
    if (!monedaInfo) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['moneda'],
        message: 'Selecciona una moneda soportada.',
      });
    }

    const slugCandidato = data.slug ? data.slug.toLowerCase() : generarSlug(data.nombreNegocio);
    const resultadoSlug = validarSlug(slugCandidato);

    if (!resultadoSlug.valido) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['slug'],
        message: resultadoSlug.error,
      });
    }

    const paisEfectivo = monedaInfo?.pais || 'PE';
    const validacionTel = validarTelefonoWhatsapp(data.whatsapp, paisEfectivo);
    if (!validacionTel.valido) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['whatsapp'],
        message: validacionTel.error,
      });
    }
  })
  .transform((data) => {
    const monedaInfo = buscarMonedaSoportada(data.moneda) || MONEDAS_SOPORTADAS[0];
    return {
      ...data,
      moneda: monedaInfo.codigo,
      simboloMoneda: monedaInfo.simbolo,
      pais: monedaInfo.pais,
      slug: (data.slug ? data.slug.toLowerCase() : generarSlug(data.nombreNegocio)).trim(),
      whatsapp: normalizarWhatsapp(data.whatsapp, monedaInfo.pais),
    };
  });

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string({ required_error: 'Ingresa tu contraseña.' })
    .min(1, 'Ingresa tu contraseña.')
    .max(72),
});

export const olvidePasswordSchema = z.object({
  email: emailSchema,
});

export const restablecerPasswordSchema = z.object({
  token: z
    .string({ required_error: 'Token de recuperación faltante.' })
    .trim()
    .min(20, 'El enlace de recuperación no es válido.'),
  password: passwordSchema,
});

export const cambiarPasswordSchema = z
  .object({
    passwordActual: z
      .string({ required_error: 'Ingresa tu contraseña actual.' })
      .min(1, 'Ingresa tu contraseña actual.')
      .max(72),
    passwordNueva: passwordSchema,
  })
  .refine((data) => data.passwordActual !== data.passwordNueva, {
    path: ['passwordNueva'],
    message: 'La nueva contraseña debe ser diferente a la actual.',
  });

export function crearActualizarNegocioSchema(paisActual = 'PE', negocioId = null) {
  return z
    .object({
      nombre: z
        .string()
        .trim()
        .min(2, 'El nombre del negocio debe tener al menos 2 caracteres.')
        .max(80, 'El nombre del negocio es demasiado largo.')
        .optional(),
      slug: z.string().trim().optional(),
      whatsapp: z.string().trim().optional(),
      logoUrl: crearUrlImagenOpcionalSchema(negocioId),
      logoPublicId: crearPublicIdOpcionalSchema(negocioId),
      descripcionCorta: z.string().trim().max(180, 'Máximo 180 caracteres.').nullable().optional(),
      metodosPagoTexto: z.string().trim().max(120, 'Máximo 120 caracteres.').nullable().optional(),
      yapeNumero: z
        .string()
        .trim()
        .max(30, 'Máximo 30 caracteres.')
        .nullable()
        .optional()
        .transform((v) => (v === '' ? null : v)),
      yapeTitular: z
        .string()
        .trim()
        .max(80, 'Máximo 80 caracteres.')
        .nullable()
        .optional()
        .transform((v) => (v === '' ? null : v)),
      yapeQrUrl: crearUrlImagenOpcionalSchema(negocioId),
      yapeQrPublicId: crearPublicIdOpcionalSchema(negocioId),
      aceptaDelivery: z.boolean().optional(),
      aceptaRecojo: z.boolean().optional(),
      costoDelivery: z
        .preprocess((val) => {
          if (val === '' || val === null || val === undefined) return null;
          if (typeof val === 'string') return Number(val.replace(',', '.'));
          return Number(val);
        }, z.number().finite().min(0, 'El costo de delivery no puede ser negativo.').max(9999, 'Costo de delivery demasiado alto.').nullable())
        .optional()
        .transform((v) => (v === undefined ? undefined : v === null ? null : v.toFixed(2))),
      direccionLocal: z
        .string()
        .trim()
        .max(180, 'Máximo 180 caracteres.')
        .nullable()
        .optional()
        .transform((v) => (v === '' ? null : v)),
      abiertoAhora: z.boolean().optional(),
      horarioTexto: z
        .string()
        .trim()
        .max(120, 'Máximo 120 caracteres.')
        .nullable()
        .optional()
        .transform((v) => (v === '' ? null : v)),
      moneda: z.string().trim().toUpperCase().min(3).max(5).optional(),
      simboloMoneda: z.string().trim().min(1).max(5).optional(),
      pais: z.string().trim().toUpperCase().min(2).max(5).optional(),
    })
    .superRefine((data, ctx) => {
      let monedaInfo = null;
      if (data.moneda !== undefined) {
        monedaInfo = buscarMonedaSoportada(data.moneda);
        if (!monedaInfo) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['moneda'],
            message: 'La moneda seleccionada no está soportada.',
          });
        }
      } else {
        if (data.pais !== undefined && !MONEDAS_SOPORTADAS.some((m) => m.pais === data.pais)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['pais'],
            message: 'El país seleccionado no está soportado.',
          });
        }
        if (
          data.simboloMoneda !== undefined &&
          !MONEDAS_SOPORTADAS.some((m) => m.simbolo === data.simboloMoneda)
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['simboloMoneda'],
            message: 'El símbolo de moneda no está soportado.',
          });
        }
      }

      if (data.slug !== undefined) {
        const resSlug = validarSlug(data.slug);
        if (!resSlug.valido) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['slug'],
            message: resSlug.error,
          });
        }
      }

      if (data.aceptaDelivery === false && data.aceptaRecojo === false) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['aceptaDelivery'],
          message: 'Debes habilitar al menos Delivery o Recojo en local.',
        });
      }

      if (data.whatsapp !== undefined) {
        const paisEfectivo = monedaInfo?.pais || data.pais || paisActual;
        const validacionTel = validarTelefonoWhatsapp(data.whatsapp, paisEfectivo);
        if (!validacionTel.valido) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['whatsapp'],
            message: validacionTel.error,
          });
        }
      }
    })
    .transform((data) => {
      const monedaInfo = data.moneda !== undefined ? buscarMonedaSoportada(data.moneda) : null;
      const paisEfectivo = monedaInfo?.pais || data.pais || paisActual;
      return {
        ...data,
        ...(monedaInfo
          ? {
              moneda: monedaInfo.codigo,
              simboloMoneda: monedaInfo.simbolo,
              pais: monedaInfo.pais,
            }
          : {}),
        ...(data.slug !== undefined ? { slug: data.slug.toLowerCase() } : {}),
        ...(data.whatsapp !== undefined
          ? { whatsapp: normalizarWhatsapp(data.whatsapp, paisEfectivo) }
          : {}),
      };
    });
}

export const actualizarNegocioSchema = crearActualizarNegocioSchema('PE');

export const categoriaSchema = z.object({
  nombre: z
    .string({ required_error: 'Ingresa un nombre para la categoría.' })
    .trim()
    .min(1, 'Ingresa un nombre para la categoría.')
    .max(60, 'Máximo 60 caracteres.'),
  orden: z.coerce.number().int().min(0).max(9999).optional(),
});

export const actualizarCategoriaSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(1, 'Ingresa un nombre para la categoría.')
    .max(60, 'Máximo 60 caracteres.')
    .optional(),
  orden: z.coerce.number().int().min(0).max(9999).optional(),
});

const precioSchema = z
  .union([z.number(), z.string()])
  .transform((val) => {
    const limpio = String(val).replace(',', '.').trim();
    return Number(limpio);
  })
  .refine((n) => n >= 0.01, {
    message: 'Ingresa un precio mayor a 0 (ej. 18.50).',
  })
  .refine((n) => Number.isFinite(n) && n <= 999999.99, {
    message: 'Ingresa un precio válido (ej. 18.50).',
  })
  .transform((n) => n.toFixed(2));

const opcionProductoSchema = z.object({
  nombre: z
    .string({ required_error: 'Ingresa el nombre de la opción.' })
    .trim()
    .min(1, 'Ingresa el nombre de la opción.')
    .max(60, 'Máximo 60 caracteres.'),
  precioExtra: z
    .preprocess((val) => {
      if (val === '' || val === null || val === undefined) return 0;
      if (typeof val === 'string') return Number(val.replace(',', '.'));
      return Number(val);
    }, z.number().finite().min(0, 'El precio extra no puede ser negativo.').max(9999))
    .transform((n) => n.toFixed(2)),
});

const grupoOpcionesSchema = z.object({
  nombre: z
    .string({ required_error: 'Ingresa el nombre del grupo.' })
    .trim()
    .min(1, 'Ingresa el nombre del grupo.')
    .max(60, 'Máximo 60 caracteres.'),
  obligatorio: z.boolean().optional().default(false),
  seleccionMultiple: z.boolean().optional().default(false),
  maxSelecciones: z
    .preprocess((val) => {
      if (val === '' || val === null || val === undefined) return null;
      return Number(val);
    }, z.number().int().min(1).max(20).nullable())
    .optional()
    .default(null),
  opciones: z
    .array(opcionProductoSchema)
    .min(1, 'Cada grupo debe tener al menos una opción.')
    .max(20, 'Máximo 20 opciones por grupo.'),
});

export function crearProductoSchemaPorNegocio(negocioId = null) {
  return z.object({
    nombre: z
      .string({ required_error: 'Ingresa el nombre del producto.' })
      .trim()
      .min(1, 'Ingresa el nombre del producto.')
      .max(100, 'Máximo 100 caracteres.'),
    precio: precioSchema,
    descripcion: z
      .string()
      .trim()
      .max(400, 'Máximo 400 caracteres.')
      .nullable()
      .optional()
      .transform((v) => (v === '' ? null : v ?? null)),
    categoriaId: z
      .string()
      .trim()
      .nullable()
      .optional()
      .transform((v) => (v === '' ? null : v ?? null)),
    fotoUrl: crearUrlImagenOpcionalSchema(negocioId).transform((v) => (v === undefined ? null : v)),
    fotoPublicId: crearPublicIdOpcionalSchema(negocioId).transform((v) => (v === undefined ? null : v)),
    activo: z.boolean().optional().default(true),
    orden: z.coerce.number().int().min(0).max(9999).optional().default(0),
    gruposOpciones: z.array(grupoOpcionesSchema).max(10, 'Máximo 10 grupos de opciones.').optional().default([]),
  });
}

export const crearProductoSchema = crearProductoSchemaPorNegocio(null);

export function actualizarProductoSchemaPorNegocio(negocioId = null) {
  return z.object({
    nombre: z.string().trim().min(1, 'El nombre no puede estar vacío.').max(100).optional(),
    precio: precioSchema.optional(),
    descripcion: z
      .string()
      .trim()
      .max(400, 'Máximo 400 caracteres.')
      .nullable()
      .optional()
      .transform((v) => (v === '' ? null : v)),
    categoriaId: z
      .string()
      .trim()
      .nullable()
      .optional()
      .transform((v) => (v === '' ? null : v)),
    fotoUrl: crearUrlImagenOpcionalSchema(negocioId),
    fotoPublicId: crearPublicIdOpcionalSchema(negocioId),
    activo: z.boolean().optional(),
    orden: z.coerce.number().int().min(0).max(9999).optional(),
    gruposOpciones: z.array(grupoOpcionesSchema).max(10, 'Máximo 10 grupos de opciones.').optional(),
  });
}

export const actualizarProductoSchema = actualizarProductoSchemaPorNegocio(null);

export const ESTADOS_PEDIDO = ['nuevo', 'confirmado', 'entregado', 'cancelado'];

export const actualizarEstadoPedidoSchema = z.object({
  estado: z.enum(['nuevo', 'confirmado', 'entregado', 'cancelado'], {
    errorMap: () => ({ message: 'Estado de pedido inválido.' }),
  }),
});

export function crearPedidoPublicoSchemaPorPais(pais = 'PE') {
  return z
    .object({
      clienteNombre: z
        .string({ required_error: 'Ingresa tu nombre.' })
        .trim()
        .min(2, 'Ingresa tu nombre completo.')
        .max(80, 'El nombre es demasiado largo.'),
      clienteTelefono: z
        .string({ required_error: 'Ingresa tu número de celular / WhatsApp.' })
        .trim()
        .min(1, 'Ingresa tu número de celular / WhatsApp.')
        .min(8, 'Ingresa un número de WhatsApp válido.')
        .regex(/^\+?[\d\s().-]+$/, 'Ingresa un número de WhatsApp válido.'),
      notaCliente: z
        .string()
        .trim()
        .max(300, 'La nota no puede superar los 300 caracteres.')
        .nullable()
        .optional()
        .transform((v) => (v === '' ? null : v ?? null)),
      tipoEntrega: z.enum(['delivery', 'recojo']).optional(),
      direccionEntrega: z
        .string()
        .trim()
        .max(220, 'La dirección no puede superar los 220 caracteres.')
        .nullable()
        .optional()
        .transform((v) => (v === '' ? null : v ?? null)),
      website: z.string().optional().default(''),
      items: z
        .array(
          z.object({
            productoId: z.string().trim().min(1, 'Producto inválido.'),
            cantidad: z.coerce
              .number()
              .int('La cantidad debe ser un número entero.')
              .min(1, 'La cantidad mínima es 1.')
              .max(99, 'La cantidad máxima por producto es 99.'),
            opcionesIds: z.array(z.string().trim().min(1).max(64)).max(30).optional().default([]),
          })
        )
        .min(1, 'Agrega al menos un producto a tu pedido.')
        .max(50, 'Máximo 50 productos distintos por pedido.'),
    })
    .superRefine((data, ctx) => {
      const validacionTel = validarTelefonoWhatsapp(data.clienteTelefono, pais);
      if (!validacionTel.valido) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['clienteTelefono'],
          message: validacionTel.error,
        });
      }
    })
    .transform((data) => {
      // Consolida ítems repetidos con las mismas opciones sumando cantidades (tope 99)
      const mapa = new Map();
      for (const item of data.items) {
        const opcionesUnicas = [...new Set(item.opcionesIds || [])].sort();
        const clave = `${item.productoId}::${opcionesUnicas.join(',')}`;
        const prev = mapa.get(clave);
        mapa.set(clave, {
          productoId: item.productoId,
          opcionesIds: opcionesUnicas,
          cantidad: Math.min(99, (prev?.cantidad || 0) + item.cantidad),
        });
      }

      return {
        clienteNombre: data.clienteNombre,
        clienteTelefono: normalizarWhatsapp(data.clienteTelefono, pais),
        notaCliente: data.notaCliente,
        tipoEntrega: data.tipoEntrega,
        direccionEntrega: data.direccionEntrega,
        website: data.website || '',
        items: Array.from(mapa.values()),
      };
    });
}

export const crearPedidoPublicoSchema = crearPedidoPublicoSchemaPorPais('PE');

export const accionAdminNegocioSchema = z.object({
  accion: z.enum(['activar_30_dias', 'extender_prueba_7_dias', 'pausar', 'activar_dias'], {
    errorMap: () => ({ message: 'Acción administrativa inválida.' }),
  }),
  dias: z.coerce.number().int().min(1).max(365).optional(),
});

export function formatearErroresZod(zodError) {
  const errores = {};
  for (const issue of zodError.issues) {
    const campo = issue.path[0] || 'general';
    if (!errores[campo]) {
      errores[campo] = issue.message;
    }
  }
  return errores;
}
