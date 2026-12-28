import { ImageResponse } from 'next/og';

export const alt = 'CatálogoWhatsApp: tu catálogo online con pedidos a WhatsApp';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div style={{
        display: 'flex', width: '100%', height: '100%', alignItems: 'center',
        justifyContent: 'space-between', padding: 64, background: '#FAF8F5', color: '#1C1917',
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', width: 620 }}>
          <div style={{ display: 'flex', alignItems: 'center', fontSize: 34, fontWeight: 700 }}>
            <svg width="56" height="56" viewBox="0 0 64 64" style={{ marginRight: 16 }}>
              <rect width="64" height="64" rx="18" fill="#B83B0A" />
              <g transform="translate(11 11) scale(1.75)" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4.5 9.5 6 5a1.5 1.5 0 0 1 1.4-1h9.2A1.5 1.5 0 0 1 18 5l1.5 4.5M6 13.5V19a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-5.5" />
                <path d="M4 9.5h16V11a2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0zM9.75 16.75l1.5 1.5L14.5 15" />
              </g>
            </svg>
            Catálogo<span style={{ color: '#B83B0A' }}>WhatsApp</span>
          </div>
          <div style={{ fontSize: 66, fontWeight: 700, lineHeight: 1.08, marginTop: 30 }}>
            Tu catálogo online. Pedidos a WhatsApp.
          </div>
          <div style={{ fontSize: 27, color: '#57534E', marginTop: 24 }}>
            Comparte un enlace y recibe pedidos ordenados.
          </div>
          <div style={{ fontSize: 24, fontWeight: 700, color: '#962E07', marginTop: 32 }}>
            14 días gratis · Sin tarjeta · 0% comisiones
          </div>
        </div>
        <div style={{
          display: 'flex', flexDirection: 'column', width: 365, padding: 28,
          border: '2px solid #E6E0D8', borderRadius: 24, background: '#FFFFFF',
        }}>
          <div style={{ fontSize: 23, fontWeight: 700 }}>Tu tienda online</div>
          <div style={{
            display: 'flex', flexDirection: 'column', gap: 12, marginTop: 24, padding: 22,
            border: '2px solid #A7DFBE', borderRadius: 16, background: '#ECFDF3', fontSize: 22,
          }}>
            <strong style={{ color: '#115E3A' }}>Nuevo pedido · PED-014</strong>
            <span>2 × Pollo a la brasa</span>
            <span>1 × Chicha morada</span>
            <strong>Total: S/ 46.50</strong>
          </div>
          <div style={{ color: '#57534E', fontSize: 19, marginTop: 20 }}>Directo a tu WhatsApp</div>
        </div>
      </div>
    ),
    size
  );
}
