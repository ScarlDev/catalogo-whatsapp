import { redirect } from 'next/navigation';
import prisma from '@/lib/prisma';
import { obtenerSesionActual } from '@/lib/auth';
import { obtenerLimiteProductos, obtenerResumenVigencia } from '@/lib/plan';
import {
  esSoporteWhatsappValido,
  getPrecioPlanParaPais,
  getSoporteWhatsapp,
} from '@/lib/env';
import { construirUrlWhatsapp } from '@/lib/whatsapp';
import ConfiguracionForm from '@/components/panel/ConfiguracionForm';
import CambiarPasswordCard from '@/components/panel/CambiarPasswordCard';

export const dynamic = 'force-dynamic';

function formatearFechaLarga(iso) {
  if (!iso) return '—';
  try {
    return new Intl.DateTimeFormat('es-PE', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export default async function PanelConfiguracionPage() {
  const session = await obtenerSesionActual();
  if (!session || !session.negocio) redirect('/login?next=/panel/configuracion');

  const { negocio } = session;
  const totalProductos = await prisma.producto.count({ where: { negocioId: negocio.id } });
  const resumen = obtenerResumenVigencia(negocio);
  const limiteProductos = obtenerLimiteProductos(negocio);
  const porcentajeUso = Math.min(100, Math.round((totalProductos / Math.max(1, limiteProductos)) * 100));

  const esPeru = (negocio.pais || 'PE').toUpperCase() === 'PE';
  const precioPlan = getPrecioPlanParaPais(negocio.pais);
  const soporteWhatsapp = getSoporteWhatsapp();
  const urlRenovar = esSoporteWhatsappValido(soporteWhatsapp)
    ? construirUrlWhatsapp(
        soporteWhatsapp,
        esPeru
          ? `Hola, quiero activar o renovar el plan mensual (${precioPlan}/mes) por Yape para mi tienda: ${negocio.slug}`
          : `Hola, quiero activar o renovar el plan mensual (${precioPlan}/mes) para mi tienda: ${negocio.slug} (${negocio.pais})`
      )
    : null;

  const badgeEstado =
    resumen.estadoEfectivo === 'activo'
      ? { texto: `Plan mensual activo · ${resumen.diasRestantes} d`, cls: 'bg-emerald-100 text-emerald-800' }
      : resumen.estadoEfectivo === 'prueba'
        ? { texto: `Prueba gratis · ${resumen.diasRestantes} d`, cls: 'bg-blue-100 text-blue-800' }
        : { texto: 'Catálogo pausado', cls: 'bg-amber-100 text-amber-900' };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Configuración de tu tienda</h1>
        <p className="text-xs text-slate-500">
          Edita cómo ven los clientes tu catálogo, revisa tu plan y gestiona tu contraseña.
        </p>
      </div>

      {/* Tarjeta de estado del plan y cupo */}
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">Tu plan y suscripción</h2>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeEstado.cls}`}>
                {badgeEstado.texto}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              {resumen.vigente
                ? `Vigente hasta el ${formatearFechaLarga(resumen.venceEn)}. Renovación mensual: ${precioPlan}/mes sin comisiones por venta.`
                : `Tu periodo venció el ${formatearFechaLarga(resumen.venceEn)}. Tus productos e historial siguen intactos.`}
            </p>
          </div>

          {urlRenovar && (
            <a
              href={urlRenovar}
              target="_blank"
              rel="noreferrer"
              className="shrink-0 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              {resumen.estadoEfectivo === 'activo'
                ? esPeru
                  ? 'Renovar por Yape'
                  : 'Renovar por WhatsApp'
                : esPeru
                  ? 'Activar por Yape'
                  : 'Activar por WhatsApp'}
            </a>
          )}
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600">Cupo de productos</span>
            <span className="font-bold text-slate-900">
              {totalProductos} / {limiteProductos}
            </span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all ${
                porcentajeUso >= 90 ? 'bg-amber-500' : 'bg-emerald-600'
              }`}
              style={{ width: `${porcentajeUso}%` }}
            />
          </div>
        </div>
      </section>

      <ConfiguracionForm negocioInicial={negocio} />

      <CambiarPasswordCard />
    </div>
  );
}
