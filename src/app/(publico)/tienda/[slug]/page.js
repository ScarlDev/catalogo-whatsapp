import Link from 'next/link';
import { notFound } from 'next/navigation';
import prisma from '@/lib/prisma';
import { estaVigente } from '@/lib/plan';
import { getAppUrl } from '@/lib/env';
import CatalogoTienda from '@/components/tienda/CatalogoTienda';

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

  return {
    title: titulo,
    description: descripcion,
    openGraph: {
      title: titulo,
      description: descripcion,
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
        },
      },
    },
  });

  if (!negocio || !negocio.activo) {
    notFound();
  }

  if (!estaVigente(negocio)) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 text-center">
        <div className="rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
          <h1 className="text-2xl font-bold text-slate-900">{negocio.nombre}</h1>
          <p className="mt-2 text-sm text-slate-600">
            Este catálogo está temporalmente pausado y no está recibiendo pedidos en este momento.
          </p>
          <p className="mt-5 text-xs text-slate-400">
            ¿Eres el dueño de esta tienda?{' '}
            <Link href="/login" className="font-semibold text-emerald-700 hover:underline">
              Ingresa a tu panel para reactivarla
            </Link>
          </p>
        </div>
      </main>
    );
  }

  const negocioPublico = {
    nombre: negocio.nombre,
    slug: negocio.slug,
    whatsapp: negocio.whatsapp,
    logoUrl: negocio.logoUrl,
    descripcionCorta: negocio.descripcionCorta,
    metodosPagoTexto: negocio.metodosPagoTexto,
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
  }));

  return (
    <CatalogoTienda
      negocio={negocioPublico}
      categorias={negocio.categorias}
      productos={productosPublicos}
    />
  );
}
