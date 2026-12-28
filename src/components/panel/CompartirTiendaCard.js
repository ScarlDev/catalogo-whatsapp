'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { copiarTextoSeguro } from '@/lib/clipboard';
import { Button, ButtonLink } from '@/components/ui/Button';
import { IconCheck, IconCopy, IconDownload, IconQr, IconWhatsApp } from '@/components/ui/Icons';

export default function CompartirTiendaCard({ nombreNegocio, slug, appUrl = '' }) {
  const baseInicial = appUrl ? appUrl.replace(/\/+$/, '') : '';
  const [urlPublica, setUrlPublica] = useState(
    baseInicial ? `${baseInicial}/tienda/${slug}` : `/tienda/${slug}`
  );
  const [estadoCopia, setEstadoCopia] = useState(''); // '', 'ok', 'error'
  const [mostrarQr, setMostrarQr] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setUrlPublica(`${window.location.origin}/tienda/${slug}`);
    }
  }, [slug]);

  useEffect(() => {
    if (!mostrarQr || !urlPublica.startsWith('http')) return;
    QRCode.toDataURL(urlPublica, {
      width: 512,
      margin: 2,
      color: { dark: '#1C1917', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [mostrarQr, urlPublica]);

  async function copiarLink() {
    const ok = await copiarTextoSeguro(urlPublica);
    setEstadoCopia(ok ? 'ok' : 'error');
    setTimeout(() => setEstadoCopia(''), 2500);
  }

  const textoCompartir = encodeURIComponent(
    `¡Hola! Mira nuestro catálogo online de ${nombreNegocio} y haz tu pedido directo por WhatsApp:\n${urlPublica}`
  );
  const whatsappShareUrl = `https://wa.me/?text=${textoCompartir}`;

  const rutaTienda = `/tienda/${slug}`;
  const origenPublico = urlPublica.endsWith(rutaTienda)
    ? urlPublica.slice(0, urlPublica.length - rutaTienda.length)
    : '';

  return (
    <section className="surface-card p-5">
      <div>
        <h2 className="font-display text-base font-bold text-ink">Comparte tu catálogo</h2>
        <p className="mt-0.5 text-xs text-ink-muted">
          Pega tu enlace en WhatsApp, Instagram, TikTok o imprime el código QR para tu mostrador.
        </p>
      </div>

      <div className="mt-3.5 flex items-center gap-2 rounded-[10px] border border-border-subtle bg-canvas px-3 py-1.5">
        <span
          title={urlPublica}
          className="min-w-0 flex-1 truncate font-mono text-xs text-ink sm:text-sm"
        >
          {origenPublico && (
            <span className="hidden text-ink-muted sm:inline">{origenPublico}</span>
          )}
          <strong className="font-semibold text-ink">{rutaTienda}</strong>
        </span>
        <Button
          type="button"
          variant="ink"
          size="sm"
          onClick={copiarLink}
          className="shrink-0"
        >
          {estadoCopia === 'ok' ? (
            <>
              <IconCheck className="h-3.5 w-3.5" />
              <span>Copiado</span>
            </>
          ) : (
            <>
              <IconCopy className="h-3.5 w-3.5" />
              <span>Copiar</span>
            </>
          )}
        </Button>
      </div>

      <p className="sr-only" aria-live="polite">
        {estadoCopia === 'ok'
          ? 'Enlace de la tienda copiado al portapapeles.'
          : estadoCopia === 'error'
            ? 'No se pudo copiar automáticamente; selecciona el enlace manualmente.'
            : ''}
      </p>

      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <ButtonLink
          href={whatsappShareUrl}
          external
          target="_blank"
          rel="noreferrer"
          variant="whatsapp"
          size="md"
          fullWidth
        >
          <IconWhatsApp className="h-4 w-4 shrink-0" />
          <span>Compartir por WhatsApp</span>
        </ButtonLink>
        <Button
          type="button"
          variant="secondary"
          size="md"
          fullWidth
          onClick={() => setMostrarQr((v) => !v)}
          aria-expanded={mostrarQr}
        >
          <IconQr className="h-4 w-4 shrink-0" />
          <span>{mostrarQr ? 'Ocultar código QR' : 'Ver código QR'}</span>
        </Button>
      </div>

      {mostrarQr && (
        <div className="mt-4 flex flex-col items-center border-t border-border-subtle pt-5 text-center">
          {qrDataUrl ? (
            <>
              <img
                src={qrDataUrl}
                alt={`Código QR del catálogo ${nombreNegocio}`}
                width={192}
                height={192}
                className="h-48 w-48 rounded-[12px] border border-border-subtle bg-surface p-2.5 shadow-xs"
              />
              <p className="mt-2.5 max-w-xs text-xs leading-relaxed text-ink-secondary">
                Imprímelo y colócalo en tu mostrador o empaques para que escaneen tu catálogo.
              </p>
              <ButtonLink
                href={qrDataUrl}
                external
                download={`qr-${slug}.png`}
                variant="ink"
                size="sm"
                className="mt-3"
              >
                <IconDownload className="h-4 w-4" />
                <span>Descargar QR (PNG)</span>
              </ButtonLink>
            </>
          ) : (
            <p className="text-xs text-ink-muted">Generando código QR...</p>
          )}
        </div>
      )}
    </section>
  );
}
