import Link from 'next/link';
import { notFound } from 'next/navigation';
import prisma from '@/lib/prisma';
import { estaVigente } from '@/lib/plan';
import { getAppUrl } from '@/lib/env';
import CatalogoTienda from '@/components/tienda/CatalogoTienda';
import BrandMark from '@/components/ui/BrandMark';
import Badge from '@/components/ui/Badge';
import { ButtonLink } from '@/components/ui/Button';

export const dynamic = 'force-dynamic';

function resolverUrlAbsoluta(url) {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  const base = getAppUrl();
  return `${base}${url.startsWith('/') ? url : `/${url}`}`;
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const slugLimpio = String(slug || '').trim().toLowerCase();

  const negocio = await prisma.negocio.findUnique({
    where: { slug: slugLimpio },
    select: {
      nombre: true,
      activo: true,
      descripcionCorta: true,
      logoUrl: true,
      metodosPagoTexto: true,
      productos: {
        where: { activo: true, fotoUrl: { not: null } },
        orderBy: [{ orden: 'asc' }, { createdAt: 'asc' }],
        take: 1,
        select: { fotoUrl: true },
      },
    },
  });

  if (!negocio || !negocio.activo) {
    return {
      title: 'Tienda no encontrada — CatálogoWhatsApp',
      description: 'Este catálogo no existe o no está disponible.',
    };
  }

  const titulo = `${negocio.nombre} — Catálogo online`;
  const descripcion =
    negocio.descripcionCorta ||
    `Haz tu pedido en ${negocio.nombre} y envíalo directo por WhatsApp.${
      negocio.metodosPagoTexto ? ` ${negocio.metodosPagoTexto}.` : ''
    }`;
  const imagenCandidata = negocio.logoUrl || negocio.productos[0]?.fotoUrl || null;
  const imagenOg = resolverUrlAbsoluta(imagenCandidata);

  const rutaTienda = `/tienda/${slugLimpio}`;

  return {
    title: titulo,
    description: descripcion,
    alternates: {
      canonical: rutaTienda,
    },
    openGraph: {
      title: titulo,
      description: descripcion,
      url: rutaTienda,
      type: 'website',
      ...(imagenOg ? { images: [{ url: imagenOg, alt: negocio.nombre }] } : {}),
    },
    twitter: {
      card: imagenOg ? 'summary_large_image' : 'summary',
      title: titulo,
      description: descripcion,
      ...(imagenOg ? { images: [imagenOg] } : {}),
    },
  };
}

export default async function TiendaPublicaPage({ params }) {
  const { slug } = await params;
  const slugLimpio = String(slug || '').trim().toLowerCase();

  const negocio = await prisma.negocio.findUnique({
    where: { slug: slugLimpio },
    select: {
      id: true,
      nombre: true,
      slug: true,
      whatsapp: true,
      logoUrl: true,
      descripcionCorta: true,
      metodosPagoTexto: true,
      yapeNumero: true,
      yapeTitular: true,
      yapeQrUrl: true,
      aceptaDelivery: true,
      aceptaRecojo: true,
      costoDelivery: true,
      direccionLocal: true,
      abiertoAhora: true,
      horarioTexto: true,
      moneda: true,
      simboloMoneda: true,
      pais: true,
      plan: true,
      pruebaTerminaEn: true,
      suscripcionTerminaEn: true,
      activo: true,
      categorias: {
        orderBy: [{ orden: 'asc' }, { createdAt: 'asc' }],
        select: { id: true, nombre: true, orden: true },
      },
      productos: {
        where: { activo: true },
        orderBy: [{ orden: 'asc' }, { createdAt: 'asc' }],
        select: {
          id: true,
          categoriaId: true,
          nombre: true,
          descripcion: true,
          precio: true,
          fotoUrl: true,
          orden: true,
          gruposOpciones: {
            orderBy: { orden: 'asc' },
            select: {
              id: true,
              nombre: true,
              obligatorio: true,
              seleccionMultiple: true,
              maxSelecciones: true,
              opciones: {
                orderBy: { orden: 'asc' },
                select: {
                  id: true,
                  nombre: true,
                  precioExtra: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!negocio || !negocio.activo) {
    notFound();
  }

  if (!estaVigente(negocio)) {
    return (
      <div className="flex min-h-screen flex-col bg-canvas">
        <header className="border-b border-border-subtle bg-surface">
          <div className="mx-auto flex max-w-lg items-center justify-center px-4 py-2.5">
            <BrandMark href="/" size="sm" />
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-5 py-10 text-center">
          <div className="surface-card w-full p-7 sm:p-8">
            <Badge tone="warning" dot>
              Catálogo pausado
            </Badge>
            <h1 className="font-display mt-3 text-2xl font-bold text-ink">{negocio.nombre}</h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
              Este catálogo está temporalmente pausado y no está recibiendo pedidos en este momento.
            </p>
            <div className="mt-6 border-t border-border-subtle pt-5">
              <p className="text-xs text-ink-muted">¿Eres el dueño de esta tienda?</p>
              <ButtonLink href="/login" variant="primary" size="md" fullWidth className="mt-3">
                Ingresar a mi panel para reactivarla
              </ButtonLink>
              <Link
                href="/"
                className="mt-2 inline-flex min-h-11 items-center justify-center px-3 text-xs font-semibold text-ink-secondary hover:text-ink hover:underline"
              >
                Volver a CatálogoWhatsApp
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const negocioPublico = {
    nombre: negocio.nombre,
    slug: negocio.slug,
    whatsapp: negocio.whatsapp,
    logoUrl: negocio.logoUrl,
    descripcionCorta: negocio.descripcionCorta,
    metodosPagoTexto: negocio.metodosPagoTexto,
    yapeNumero: negocio.yapeNumero,
    yapeTitular: negocio.yapeTitular,
    yapeQrUrl: negocio.yapeQrUrl,
    aceptaDelivery: negocio.aceptaDelivery,
    aceptaRecojo: negocio.aceptaRecojo,
    costoDelivery:
      negocio.costoDelivery !== null && negocio.costoDelivery !== undefined
        ? Number(negocio.costoDelivery).toFixed(2)
        : null,
    direccionLocal: negocio.direccionLocal,
    abiertoAhora: negocio.abiertoAhora,
    horarioTexto: negocio.horarioTexto,
    moneda: negocio.moneda,
    simboloMoneda: negocio.simboloMoneda,
    pais: negocio.pais,
  };

  const productosPublicos = negocio.productos.map((p) => ({
    id: p.id,
    categoriaId: p.categoriaId,
    nombre: p.nombre,
    descripcion: p.descripcion,
    precio: Number(p.precio).toFixed(2),
    fotoUrl: p.fotoUrl,
    orden: p.orden,
    gruposOpciones: (p.gruposOpciones || []).map((g) => ({
      id: g.id,
      nombre: g.nombre,
      obligatorio: g.obligatorio,
      seleccionMultiple: g.seleccionMultiple,
      maxSelecciones: g.maxSelecciones,
      opciones: (g.opciones || []).map((o) => ({
        id: o.id,
        nombre: o.nombre,
        precioExtra: Number(o.precioExtra).toFixed(2),
      })),
    })),
  }));

  return (
    <CatalogoTienda
      negocio={negocioPublico}
      categorias={negocio.categorias}
      productos={productosPublicos}
    />
  );
}
