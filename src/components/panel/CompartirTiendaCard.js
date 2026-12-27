'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export default function CompartirTiendaCard({ nombreNegocio, slug, appUrl = '' }) {
  const baseInicial = appUrl ? appUrl.replace(/\/+$/, '') : '';
  const [urlPublica, setUrlPublica] = useState(
    baseInicial ? `${baseInicial}/tienda/${slug}` : `/tienda/${slug}`
  );
  const [copiado, setCopiado] = useState(false);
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
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [mostrarQr, urlPublica]);

  async function copiarLink() {
    try {
      await navigator.clipboard.writeText(urlPublica);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      // Fallback silencioso
    }
  }

  const textoCompartir = encodeURIComponent(
    `¡Hola! Mira nuestro catálogo online de ${nombreNegocio} y haz tu pedido directo por WhatsApp:\n${urlPublica}`
  );
  const whatsappShareUrl = `https://wa.me/?text=${textoCompartir}`;

  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900">Comparte tu catálogo</h2>
          <p className="text-xs text-slate-500">
            Pega este link en tu WhatsApp, Instagram, TikTok o Facebook.
          </p>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
        <span className="min-w-0 flex-1 truncate font-mono text-xs text-slate-800 sm:text-sm">
          {urlPublica}
        </span>
        <button
          type="button"
          onClick={copiarLink}
          className="shrink-0 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
        >
          {copiado ? '¡Copiado!' : 'Copiar'}
        </button>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <a
          href={whatsappShareUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex flex-1 items-center justify-center rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          Compartir por WhatsApp
        </a>
        <button
          type="button"
          onClick={() => setMostrarQr((v) => !v)}
          className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          {mostrarQr ? 'Ocultar QR' : 'Ver código QR'}
        </button>
      </div>

      {mostrarQr && (
        <div className="mt-4 flex flex-col items-center rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
          {qrDataUrl ? (
            <>
              <img
                src={qrDataUrl}
                alt={`QR del catálogo ${nombreNegocio}`}
                className="h-48 w-48 rounded-lg bg-white p-2 shadow-sm"
              />
              <p className="mt-2 text-xs text-slate-600">
                Imprímelo y ponlo en tu mostrador para que escaneen tu catálogo.
              </p>
              <a
                href={qrDataUrl}
                download={`qr-${slug}.png`}
                className="mt-3 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Descargar QR (PNG)
              </a>
            </>
          ) : (
            <p className="text-xs text-slate-500">Generando código QR...</p>
          )}
        </div>
      )}
    </section>
  );
}
