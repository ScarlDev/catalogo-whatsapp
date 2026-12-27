import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import prisma from '@/lib/prisma';
import { obtenerSesionActual } from '@/lib/auth';
import ProductoForm from '@/components/panel/ProductoForm';

export const dynamic = 'force-dynamic';

export default async function EditarProductoPage({ params }) {
  const session = await obtenerSesionActual();
  if (!session || !session.negocio) redirect('/login?next=/panel/productos');

  const { id } = await params;

  const [producto, categorias] = await Promise.all([
    prisma.producto.findFirst({
      where: { id, negocioId: session.negocioId },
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
          className="text-xs font-semibold text-emerald-700 hover:underline"
        >
          ← Volver a productos
        </Link>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Editar producto</h1>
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
        }}
        categoriasIniciales={categorias}
        simboloMoneda={session.negocio.simboloMoneda}
      />
    </div>
  );
}
