import { redirect } from 'next/navigation';
import { obtenerSesionActual } from '@/lib/auth';
import { obtenerResumenVigencia } from '@/lib/plan';
import { construirUrlWhatsapp } from '@/lib/whatsapp';
import {
  esSoporteWhatsappValido,
  getPrecioPlanParaPais,
  getSoporteWhatsapp,
} from '@/lib/env';
import PanelNav from '@/components/panel/PanelNav';

export const dynamic = 'force-dynamic';

export default async function PanelLayout({ children }) {
  const session = await obtenerSesionActual();

  if (!session) {
    redirect('/login?next=/panel');
  }

  if (session.rol === 'superadmin' && !session.negocio) {
    redirect('/admin');
  }

  const { negocio } = session;
  const resumen = obtenerResumenVigencia(negocio);
  const soporteWhatsapp = getSoporteWhatsapp();
  const esPeru = (negocio.pais || 'PE').toUpperCase() === 'PE';
  const precioPlan = getPrecioPlanParaPais(negocio.pais);
  const tieneSoporteWhatsapp = esSoporteWhatsappValido(soporteWhatsapp);
  const textoPago = esPeru ? 'por Yape' : 'por WhatsApp';
  const urlRenovarPlan = tieneSoporteWhatsapp
    ? construirUrlWhatsapp(
        soporteWhatsapp,
        esPeru
          ? `Hola, quiero activar o renovar el plan mensual (${precioPlan}/mes) por Yape para mi tienda: ${negocio.slug}`
          : `Hola, quiero activar o renovar el plan mensual (${precioPlan}/mes) para mi tienda: ${negocio.slug} (${negocio.pais})`
      )
    : null;

  return (
    <div className="min-h-screen bg-slate-50 pb-28 sm:pb-10">
      <PanelNav nombreNegocio={negocio.nombre} slug={negocio.slug} />

      {/* Banner de vigencia: pausado, prueba gratis o renovación próxima */}
      {!resumen.vigente ? (
        <div className="border-b border-amber-200 bg-amber-50">
          <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm text-amber-900">
            <span>
              <strong>Tu catálogo está pausado.</strong> Tus datos siguen guardados; renueva (
              {precioPlan}/mes) {textoPago} para volver a recibir pedidos.
            </span>
            {urlRenovarPlan ? (
              <a
                href={urlRenovarPlan}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
              >
                Activar {textoPago}
              </a>
            ) : (
              <span className="text-xs font-semibold text-amber-800">
                Contacta a soporte para reactivar tu plan
              </span>
            )}
          </div>
        </div>
      ) : resumen.estadoEfectivo === 'prueba' ? (
        <div className="border-b border-emerald-200 bg-emerald-50">
          <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs text-emerald-900 sm:text-sm">
            <span>
              Prueba gratis activa: te quedan{' '}
              <strong>
                {resumen.diasRestantes} {resumen.diasRestantes === 1 ? 'día' : 'días'}
              </strong>{' '}
              (luego {precioPlan}/mes).
            </span>
            {urlRenovarPlan && (
              <a
                href={urlRenovarPlan}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                Activar {textoPago}
              </a>
            )}
          </div>
        </div>
      ) : resumen.estadoEfectivo === 'activo' && resumen.diasRestantes <= 5 ? (
        <div className="border-b border-sky-200 bg-sky-50">
          <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs text-sky-900 sm:text-sm">
            <span>
              Tu plan mensual vence en{' '}
              <strong>
                {resumen.diasRestantes} {resumen.diasRestantes === 1 ? 'día' : 'días'}
              </strong>
              . Renueva a tiempo para no pausar tu catálogo.
            </span>
            {urlRenovarPlan && (
              <a
                href={urlRenovarPlan}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-sky-600 px-3 py-1 text-xs font-semibold text-white hover:bg-sky-700"
              >
                Renovar {textoPago}
              </a>
            )}
          </div>
        </div>
      ) : null}

      <main className="mx-auto max-w-4xl px-4 py-6">{children}</main>
    </div>
  );
}
