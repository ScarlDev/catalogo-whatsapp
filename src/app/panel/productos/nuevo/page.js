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
import { ButtonLink } from '@/components/ui/Button';
import { IconArrowLeft } from '@/components/ui/Icons';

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
            className="inline-flex min-h-10 items-center gap-1 rounded-[8px] px-1 text-sm font-semibold text-brand-hover hover:underline"
          >
            <IconArrowLeft className="h-4 w-4" />
            <span>Volver a productos</span>
          </Link>
          <h1 className="font-display mt-1 text-2xl font-bold tracking-tight text-ink">
            Nuevo producto
          </h1>
        </div>

        <div className="rounded-[14px] border border-warning-border bg-warning-bg p-6 text-warning-ink">
          <h2 className="font-display text-lg font-bold">
            {!vigente
              ? 'Tu catálogo está pausado'
              : `Alcanzaste el límite de ${limiteProductos} productos`}
          </h2>
          <p className="mt-2 text-sm leading-relaxed">
            {!vigente
              ? `Tus productos e historial siguen guardados. Activa o renueva tu plan (${precioPlan}/mes) para agregar nuevos productos y volver a recibir pedidos.`
              : negocio.plan === 'prueba'
                ? `Durante el periodo de prueba puedes subir hasta ${limiteProductos} productos (actualmente tienes ${totalProductos}). Activa el plan mensual (${precioPlan}/mes) para ampliar el límite hasta 500 productos.`
                : `Tienes ${totalProductos} de ${limiteProductos} productos en tu catálogo. Elimina algún producto que ya no vendas o contáctanos por soporte para ampliar tu cupo.`}
          </p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            {urlSoporte && (
              <ButtonLink
                href={urlSoporte}
                external
                target="_blank"
                rel="noreferrer"
                variant="warning"
                size="md"
              >
                {esPeru ? 'Activar plan por Yape' : 'Activar plan por WhatsApp'}
              </ButtonLink>
            )}
            <ButtonLink href="/panel/productos" variant="secondary" size="md">
              Volver a mis productos
            </ButtonLink>
          </div>
        </div>
      </div>
    );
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
          Nuevo producto
        </h1>
      </div>

      <ProductoForm
        modo="crear"
        categoriasIniciales={categorias}
        simboloMoneda={negocio.simboloMoneda}
      />
    </div>
  );
}
