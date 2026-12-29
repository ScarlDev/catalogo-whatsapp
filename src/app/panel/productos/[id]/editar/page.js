import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import prisma from '@/lib/prisma';
import { obtenerSesionActual } from '@/lib/auth';
import ProductoForm from '@/components/panel/ProductoForm';
import { IconArrowLeft } from '@/components/ui/Icons';

export const dynamic = 'force-dynamic';

export default async function EditarProductoPage({ params }) {
  const session = await obtenerSesionActual();
  if (!session || !session.negocio) redirect('/login?next=/panel/productos');

  const { id } = await params;

  const [producto, categorias] = await Promise.all([
    prisma.producto.findFirst({
      where: { id, negocioId: session.negocioId },
      include: {
        gruposOpciones: {
          orderBy: { orden: 'asc' },
          include: { opciones: { orderBy: { orden: 'asc' } } },
        },
      },
    }),
    prisma.categoria.findMany({
      where: { negocioId: session.negocioId },
      orderBy: [{ orden: 'asc' }, { createdAt: 'asc' }],
      select: { id: true, nombre: true },
    }),
  ]);

  if (!producto) {
    notFound();
  }

  return (
    <div className="space-y-4">
      <div>
        <Link
          href="/panel/productos"
          className="inline-flex min-h-10 items-center gap-1 rounded-[8px] px-1 text-sm font-semibold text-brand-hover hover:underline"
        >
          <IconArrowLeft className="h-4 w-4" />
          <span>Volver a productos</span>
        </Link>
        <h1 className="font-display mt-1 text-2xl font-bold tracking-tight text-ink">
          Editar producto
        </h1>
      </div>

      <ProductoForm
        modo="editar"
        productoInicial={{
          id: producto.id,
          nombre: producto.nombre,
          precio: Number(producto.precio).toFixed(2),
          fotoUrl: producto.fotoUrl,
          fotoPublicId: producto.fotoPublicId,
          categoriaId: producto.categoriaId,
          descripcion: producto.descripcion,
          activo: producto.activo,
          gruposOpciones: (producto.gruposOpciones || []).map((g) => ({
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
        }}
        categoriasIniciales={categorias}
        simboloMoneda={session.negocio.simboloMoneda}
      />
    </div>
  );
}
