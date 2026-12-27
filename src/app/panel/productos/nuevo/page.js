import Link from 'next/link';
import { redirect } from 'next/navigation';
import prisma from '@/lib/prisma';
import { obtenerSesionActual } from '@/lib/auth';
import { estaVigente, obtenerLimiteProductos } from '@/lib/plan';
import {
  esSoporteWhatsappValido,
  getPrecioPlanParaPais,
  getSoporteWhatsapp,
} from '@/lib/env';
import { construirUrlWhatsapp } from '@/lib/whatsapp';
import ProductoForm from '@/components/panel/ProductoForm';

export const dynamic = 'force-dynamic';

export default async function NuevoProductoPage() {
  const session = await obtenerSesionActual();
  if (!session || !session.negocio) redirect('/login?next=/panel/productos/nuevo');

  const { negocio } = session;
  const vigente = estaVigente(negocio);
  const limiteProductos = obtenerLimiteProductos(negocio);

  const [categorias, totalProductos] = await Promise.all([
    prisma.categoria.findMany({
      where: { negocioId: session.negocioId },
      orderBy: [{ orden: 'asc' }, { createdAt: 'asc' }],
      select: { id: true, nombre: true },
    }),
    prisma.producto.count({ where: { negocioId: session.negocioId } }),
  ]);

  const limiteAlcanzado = totalProductos >= limiteProductos;

  if (!vigente || limiteAlcanzado) {
    const soporteWhatsapp = getSoporteWhatsapp();
    const esPeru = (negocio.pais || 'PE').toUpperCase() === 'PE';
    const precioPlan = getPrecioPlanParaPais(negocio.pais);
    const urlSoporte = esSoporteWhatsappValido(soporteWhatsapp)
      ? construirUrlWhatsapp(
          soporteWhatsapp,
          esPeru
            ? `Hola, quiero activar o renovar el plan mensual (${precioPlan}/mes) por Yape para mi tienda: ${negocio.slug}`
            : `Hola, quiero activar o renovar el plan mensual (${precioPlan}/mes) para mi tienda: ${negocio.slug}`
        )
      : null;

    return (
      <div className="space-y-4">
        <div>
          <Link
            href="/panel/productos"
            className="text-xs font-semibold text-emerald-700 hover:underline"
          >
            ← Volver a productos
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Nuevo producto</h1>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-950 shadow-sm">
          <h2 className="text-base font-bold">
            {!vigente
              ? 'Tu catálogo está pausado'
              : `Alcanzaste el límite de ${limiteProductos} productos`}
          </h2>
          <p className="mt-1.5 text-sm text-amber-900">
            {!vigente
              ? `Tus productos e historial siguen guardados. Activa o renueva tu plan (${precioPlan}/mes) para agregar nuevos productos y volver a recibir pedidos.`
              : negocio.plan === 'prueba'
                ? `Durante el periodo de prueba puedes subir hasta ${limiteProductos} productos (actualmente tienes ${totalProductos}). Activa el plan mensual (${precioPlan}/mes) para ampliar el límite hasta 500 productos.`
                : `Tienes ${totalProductos} de ${limiteProductos} productos en tu catálogo. Elimina algún producto que ya no vendas o contáctanos por soporte para ampliar tu cupo.`}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {urlSoporte && (
              <a
                href={urlSoporte}
                target="_blank"
                rel="noreferrer"
                className="rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-700"
              >
                {esPeru ? 'Activar plan por Yape' : 'Activar plan por WhatsApp'}
              </a>
            )}
            <Link
              href="/panel/productos"
              className="rounded-xl border border-amber-300 bg-white px-4 py-2.5 text-sm font-semibold text-amber-900 hover:bg-amber-100/50"
            >
              Volver a mis productos
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <Link
            href="/panel/productos"
            className="text-xs font-semibold text-emerald-700 hover:underline"
          >
            ← Volver a productos
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Nuevo producto</h1>
        </div>
      </div>

      <ProductoForm
        modo="crear"
        categoriasIniciales={categorias}
        simboloMoneda={negocio.simboloMoneda}
      />
    </div>
  );
}
