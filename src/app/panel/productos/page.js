import { redirect } from 'next/navigation';
import prisma from '@/lib/prisma';
import { obtenerSesionActual } from '@/lib/auth';
import { estaVigente, obtenerLimiteProductos } from '@/lib/plan';
import ProductosManager from '@/components/panel/ProductosManager';

export const dynamic = 'force-dynamic';

export default async function PanelProductosPage() {
  const session = await obtenerSesionActual();
  if (!session || !session.negocio) redirect('/login?next=/panel/productos');

  const [productos, categorias] = await Promise.all([
    prisma.producto.findMany({
      where: { negocioId: session.negocioId },
      orderBy: [{ orden: 'asc' }, { createdAt: 'desc' }],
      include: { categoria: { select: { id: true, nombre: true } } },
    }),
    prisma.categoria.findMany({
      where: { negocioId: session.negocioId },
      orderBy: [{ orden: 'asc' }, { createdAt: 'asc' }],
    }),
  ]);

  const productosSerializados = productos.map((p) => ({
    id: p.id,
    categoriaId: p.categoriaId,
    categoria: p.categoria,
    nombre: p.nombre,
    descripcion: p.descripcion,
    precio: Number(p.precio).toFixed(2),
    fotoUrl: p.fotoUrl,
    fotoPublicId: p.fotoPublicId,
    activo: p.activo,
    orden: p.orden,
  }));

  const categoriasSerializadas = categorias.map((c) => ({
    id: c.id,
    nombre: c.nombre,
    orden: c.orden,
  }));

  return (
    <ProductosManager
      productosIniciales={productosSerializados}
      categoriasIniciales={categoriasSerializadas}
      simboloMoneda={session.negocio.simboloMoneda}
      limiteProductos={obtenerLimiteProductos(session.negocio)}
      catalogoVigente={estaVigente(session.negocio)}
    />
  );
}
