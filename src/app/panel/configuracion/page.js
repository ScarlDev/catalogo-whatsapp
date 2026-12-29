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
import Badge from '@/components/ui/Badge';
import { ButtonLink } from '@/components/ui/Button';
import { IconWhatsApp } from '@/components/ui/Icons';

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
      ? resumen.diasRestantes <= 5
        ? { texto: `Por vencer · ${resumen.diasRestantes} d`, tone: 'warning' }
        : { texto: `Plan activo · ${resumen.diasRestantes} d`, tone: 'success' }
      : resumen.estadoEfectivo === 'prueba'
        ? { texto: `Prueba gratis · ${resumen.diasRestantes} d`, tone: 'info' }
        : { texto: 'Catálogo pausado', tone: 'warning' };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
          Configuración de tu tienda
        </h1>
        <p className="mt-0.5 text-sm text-ink-secondary">
          Edita cómo ven los clientes tu catálogo, revisa tu suscripción y protege tu cuenta.
        </p>
      </div>

      {/* Tarjeta de estado del plan y cupo */}
      <section className="surface-card p-5">
        <div className="flex flex-col gap-3.5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base font-bold text-ink">Tu plan y suscripción</h2>
              <Badge tone={badgeEstado.tone} dot>
                {badgeEstado.texto}
              </Badge>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
              {resumen.vigente
                ? `Vigente hasta el ${formatearFechaLarga(resumen.venceEn)}. Tarifa mensual: ${precioPlan}/mes sin comisiones por venta.`
                : `Tu periodo venció el ${formatearFechaLarga(resumen.venceEn)}. Tus productos e historial siguen guardados.`}
            </p>
            {urlRenovar && (
              <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                {esPeru ? 'Coordina tu pago por Yape o Plin con soporte.' : 'Consulta con soporte cómo pagar desde tu país.'}
                {' '}Actualizamos tu plan después de verificar el pago.
              </p>
            )}
          </div>

          {urlRenovar && (
            <ButtonLink
              href={urlRenovar}
              external
              target="_blank"
              rel="noreferrer"
              variant={resumen.vigente ? 'whatsapp' : 'warning'}
              size="md"
              className="w-full shrink-0 sm:w-auto"
            >
              <IconWhatsApp className="h-4 w-4 shrink-0" />
              <span>
                {resumen.estadoEfectivo === 'activo'
                  ? esPeru
                    ? 'Renovar por Yape'
                    : 'Renovar por WhatsApp'
                  : esPeru
                    ? 'Activar por Yape'
                    : 'Activar por WhatsApp'}
              </span>
            </ButtonLink>
          )}
        </div>

        <div className="mt-4 border-t border-border-subtle pt-4">
          <div className="flex items-center justify-between text-xs sm:text-sm">
            <span className="font-medium text-ink-secondary">Cupo de productos</span>
            <span className="tabular-nums font-bold text-ink">
              {totalProductos} / {limiteProductos}
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={totalProductos}
            aria-valuemin={0}
            aria-valuemax={limiteProductos}
            aria-label="Cupo de productos utilizado"
            className="mt-2 h-2 w-full overflow-hidden rounded-full bg-surface-subtle"
          >
            <div
              className={`h-full rounded-full transition-all ${
                porcentajeUso >= 90 ? 'bg-warning-cta' : 'bg-brand'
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
