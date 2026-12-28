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
    <div className="min-h-screen bg-canvas pb-24 sm:pb-12">
      <a href="#contenido-panel" className="skip-link">
        Ir al contenido del panel
      </a>

      <PanelNav nombreNegocio={negocio.nombre} slug={negocio.slug} />

      {/* Aviso de vigencia: prioritario si pausado/por vencer, compacto durante prueba gratis */}
      {!resumen.vigente ? (
        <div role="alert" className="border-b border-warning-border bg-warning-bg">
          <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 text-sm text-warning-ink sm:px-6">
            <span className="leading-snug">
              <strong>Tu catálogo está pausado.</strong> Tus datos siguen guardados; renueva (
              <span className="tabular-nums">{precioPlan}/mes</span>) {textoPago} para volver a
              recibir pedidos.
            </span>
            {urlRenovarPlan ? (
              <a
                href={urlRenovarPlan}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-[10px] bg-warning-cta px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-warning-cta-hover"
              >
                Activar {textoPago}
              </a>
            ) : (
              <span className="text-xs font-semibold text-warning-ink">
                Contacta a soporte para reactivar tu plan
              </span>
            )}
          </div>
        </div>
      ) : resumen.estadoEfectivo === 'activo' && resumen.diasRestantes <= 5 ? (
        <div role="status" className="border-b border-warning-border bg-warning-bg">
          <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs text-warning-ink sm:px-6 sm:text-sm">
            <span>
              Tu plan mensual vence en{' '}
              <strong className="tabular-nums">
                {resumen.diasRestantes} {resumen.diasRestantes === 1 ? 'día' : 'días'}
              </strong>
              . Renueva a tiempo para no pausar tu tienda.
            </span>
            {urlRenovarPlan && (
              <a
                href={urlRenovarPlan}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-[10px] bg-warning-cta px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-warning-cta-hover"
              >
                Renovar {textoPago}
              </a>
            )}
          </div>
        </div>
      ) : resumen.estadoEfectivo === 'prueba' ? (
        <div className="border-b border-border-subtle bg-surface-subtle">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-1.5 text-xs text-ink-secondary sm:px-6">
            <span className="min-w-0 leading-snug">
              <strong className="font-semibold text-ink">Prueba gratis:</strong>{' '}
              <span className="tabular-nums">
                {resumen.diasRestantes} {resumen.diasRestantes === 1 ? 'día' : 'días'}
              </span>{' '}
              restantes <span className="hidden sm:inline">(luego {precioPlan}/mes)</span>
            </span>
            {urlRenovarPlan && (
              <a
                href={urlRenovarPlan}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-10 shrink-0 items-center rounded-[8px] border border-brand-border bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand-hover transition-colors hover:bg-brand-border/40"
              >
                Activar {textoPago}
              </a>
            )}
          </div>
        </div>
      ) : null}

      <main id="contenido-panel" className="mx-auto max-w-4xl px-4 py-5 sm:px-6 sm:py-6">
        {children}
      </main>
    </div>
  );
}
