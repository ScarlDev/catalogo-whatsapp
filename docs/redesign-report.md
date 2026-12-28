# Informe Final de Rediseño Integral — CatálogoWhatsApp

Fecha de finalización: 27 de diciembre de 2026  
Documentación relacionada:
- Diagnóstico inicial: `docs/design-audit.md`
- Identidad y Design System: `docs/design-system.md`
- Plan aprobado: `docs/redesign-plan.md`

---

## 1. Resumen ejecutivo

Se completó la transformación integral de identidad visual, sistema de diseño, experiencia móvil, accesibilidad (WCAG 2.2 AA) y coherencia transversal de **CatálogoWhatsApp** respetando estrictamente el alcance funcional de la V1 y preservando intactos el esquema de base de datos, las APIs, la autenticación, el aislamiento multi-tenant, la lógica de pedidos/WhatsApp y la configuración de despliegue.

---

## 2. Problemas encontrados y resueltos

1. **Contraste insuficiente (WCAG 2.2 AA):** El verde `emerald-600` (`3.77:1`), `amber-600` (`3.19:1`), `sky-600` (`4.10:1`) y `slate-400` (`2.45:1`) fallaban contraste. Todos fueron sustituidos por tokens verificados matemáticamente por encima de `5.0:1` (y bordes de control `>= 3.5:1` según WCAG 1.4.11).
2. **Estética genérica sin identidad:** Se reemplazó la plantilla Tailwind verde/gris por una marca propia (**Mercado Cálido / Bodega Contemporánea**), separando marca (Terracota `#B83B0A`), acciones WhatsApp (verde accesible `#157347`), acento operativo (`#1E3A5F`), señal contextual Yape (`#6B21A8`/`#F5F0FA`) y estados semánticos.
3. **Controles táctiles pequeños en móvil:** Se estandarizaron botones, inputs, steppers (`40×40px`), switches (`44px`), selects (`44px`), filtros (`40px`) y barras fijas (`52px+` con `safe-area-inset-bottom`).
4. **Accesibilidad de modales y controles:** Se reemplazaron modales y `window.confirm()` por `Modal` y `ConfirmDialog` accesibles (`role="dialog"`, `aria-modal="true"`, `Escape`, scroll lock y retorno de foco), `Switch` con `role="switch"` y `aria-checked`, `aria-current="page"`, `aria-invalid`, `aria-live`, skip-links y `@media (prefers-reduced-motion: reduce)`.
5. **Fricciones de uso móvil reales:**
   - Modal `Tu pedido` en `/tienda/[slug]` rediseñado a 2 filas por ítem para eliminar truncamiento de nombres, añadiendo botón de eliminar ítem, recordatorio claro de pago directo y confirmación honesta sin referencias a colores.
   - Banner de prueba en `/panel` compactado de ~90px a una sola franja limpia en móvil; header móvil simplificado con acceso directo `Ver tienda` y cierre de sesión compacto.
   - Quiebres de layout eliminados en `/panel/pedidos` (`Ocultar detalle`, fecha/hora `24h`, placeholder y barra Estado/WhatsApp consistente entre todos los estados).
   - Redundancia eliminada en `/panel/productos` (un único switch accesible en lugar de badge + switch duplicados, títulos de hasta 2 líneas, `Editar` y `Eliminar` separados).
   - `/admin` adaptado a tabla operativa de 6 columnas en escritorio (`lg:+`) y tarjetas alineadas en móvil (`< lg`).
6. **Incidencias detectadas y corregidas durante la propia validación visual:**
   - Duplicación del `<BrandMark>` en el header móvil de `/` (corregido moviendo `className` al contenedor externo y renderizando un único `BrandMark` con `size="responsive"`).
   - Overflow horizontal en la sección del plan de `/` en `360px`/`375px` causado por `whitespace-nowrap` en botón `fullWidth` + ausencia de `min-w-0` en columnas grid (corregido globalmente en `Button.js` y `src/app/page.js`, verificado en `0px` de overflow).
   - Truncado de `"Gestión de negocios"` en `/admin` a `375px` (corregido usando `LogoutButton compact`).

---

## 3. Identidad visual seleccionada y justificación

- **Dirección elegida:** **Dirección A — "Mercado Cálido / Bodega Contemporánea"** (Terracota Comercial `#B83B0A`, Marfil Arena `#FAF8F5`, Superficie Blanco `#FFFFFF`, Tinta Carbón `#1C1917`, Acento Pizarra `#1E3A5F`, Verde WhatsApp contextual `#157347`).
- **Tipografía:** `Bricolage Grotesque` (titulares/marca) + `Plus Jakarta Sans` (interfaz y cuerpo, `tabular-nums` en montos y métricas), cargadas mediante `next/font/google` con `display: 'swap'` y auto-hospedadas en el build.
- **Justificación:** Diferencia al producto de plantillas genéricas verdes, aporta calidez comercial alineada con pequeños negocios peruanos y latinoamericanos, hace destacar fotografías reales de alimentos/productos y mantiene neutralidad suficiente dentro de `/tienda/[slug]` para convivir con el logo de cada comercio.

---

## 4. Inventario de archivos creados y modificados

### Nuevos archivos (Design System, utilidades y documentación)
- `src/components/ui/BrandMark.js` — Isotipo + wordmark responsive.
- `src/components/ui/Icons.js` — Familia consistente de 23 íconos SVG lineales.
- `src/components/ui/Button.js` — `Button` y `ButtonLink` con variantes semánticas y áreas táctiles.
- `src/components/ui/FormField.js` — `FieldLabel`, `Input`, `Textarea`, `Select`, `PasswordInput`, `FieldHelp`, `FieldError`.
- `src/components/ui/Badge.js` — Etiquetas semánticas con indicador opcional.
- `src/components/ui/Alert.js` — Alertas accesibles con `role="alert"` / `role="status"`.
- `src/components/ui/Switch.js` — Interruptor accesible (`role="switch"`).
- `src/components/ui/Modal.js` — Bottom sheet / diálogo accesible con trampa de foco y `Escape`.
- `src/components/ui/ConfirmDialog.js` — Confirmación in-app accesible para operaciones destructivas.
- `src/components/ui/EmptyState.js` — Estado vacío estandarizado.
- `src/components/ui/AuthShell.js` — Contenedor común para flujos de autenticación.
- `src/lib/clipboard.js` — Copiado resiliente con fallback para WebViews de redes sociales.
- `docs/design-audit.md`, `docs/design-system.md`, `docs/redesign-plan.md`, `docs/redesign-report.md`.

### Archivos de presentación modificados (`src/`)
- **Fundaciones:** `src/app/layout.js`, `src/app/globals.css`, `src/components/LogoutButton.js`.
- **Landing y auxiliares:** `src/app/page.js`, `src/app/terminos/page.js`, `src/app/privacidad/page.js`, `src/app/error.js`, `src/app/not-found.js`.
- **Autenticación:** `src/app/(auth)/login/page.js`, `src/app/(auth)/registro/page.js`, `src/app/(auth)/olvide-password/page.js`, `src/app/(auth)/restablecer-password/page.js`.
- **Tienda pública:** `src/app/(publico)/tienda/[slug]/page.js`, `src/app/(publico)/tienda/[slug]/not-found.js`, `src/components/tienda/CatalogoTienda.js`.
- **Panel comerciante:** `src/app/panel/layout.js`, `src/app/panel/page.js`, `src/app/panel/configuracion/page.js`, `src/app/panel/productos/nuevo/page.js`, `src/app/panel/productos/[id]/editar/page.js`, `src/components/panel/PanelNav.js`, `src/components/panel/CompartirTiendaCard.js`, `src/components/panel/ImageUploader.js`, `src/components/panel/ProductosManager.js`, `src/components/panel/ProductoForm.js`, `src/components/panel/PedidosManager.js`, `src/components/panel/ConfiguracionForm.js`, `src/components/panel/CambiarPasswordCard.js`.
- **Panel administración:** `src/app/admin/page.js`, `src/components/admin/AdminNegociosManager.js`.

**Archivos NO tocados:** `prisma/**`, `src/app/api/**`, `src/lib/*` (excepto nuevo `clipboard.js`), `src/middleware.js`, `package.json`, `Dockerfile`, `Caddyfile`, `compose*.yaml`.

---

## 5. Mejoras clave por dimensión

- **Experiencia de usuario (UX):** Jerarquía adaptativa en `/panel` (prioriza compartir/QR y acciones rápidas cuando ya hay productos), registro agrupado en 2 bloques sin pasos extra, ver/ocultar contraseña, aclaración explícita de pago directo antes de enviar a WhatsApp y confirmación honesta post-registro de pedido.
- **Responsive mobile-first:** `0px` de overflow horizontal verificado en `360px`, `375px` y `1280px`; grilla de 2 columnas en escritorio para `/tienda/[slug]`, tabla operativa en `/admin` (`lg:+`), `viewportFit: 'cover'` + `.pb-safe` para iOS Safari y WebViews de Instagram/TikTok.
- **Accesibilidad (WCAG 2.2 AA):** Contrastes verificados `> 5.0:1` en textos/botones y `3.50:1` en bordes de controles; foco teclado visible, skip-links, trampa de foco y cierre con `Escape` en modales, `role="switch"`, `aria-current`, `aria-invalid`, `aria-live`, y soporte `prefers-reduced-motion`.
- **Rendimiento:** Cero dependencias nuevas en `package.json`; fuentes auto-hospedadas por Next.js (`2` archivos `.woff2`), First Load JS de `/` en `106 kB` (`179 B` de ruta) y `/tienda/[slug]` en `117 kB`; `loading="eager"` + `fetchPriority="high"` en los primeros productos above-the-fold y `width`/`height` explícitos en imágenes.

---

## 6. Pruebas ejecutadas y resultados

| Prueba | Comando / Alcance | Resultado |
| :--- | :--- | :---: |
| **Build de producción, lint y tipos** | `npm run build` (Next.js 15.5.31 standalone) | **PASS** (2.2s, 9/9 páginas estáticas, 0 errores) |
| **Pruebas unitarias y standalone** | `npm test` (validación teléfonos PE/AR/BO, seguridad correo prod, integridad standalone) | **PASS** (3/3) |
| **Suite E2E contra PostgreSQL local** | `npm test` (`qa-regresion.test.mjs`: landing, legales, 404, OG PNG, registro/honeypot, IDOR multi-tenant, subida/borrado de imagen, categorías duplicadas, manipulación de precios, 5 pedidos concurrentes, paginación, multi-país, revocación JWT, pausa/activación admin, rate-limit) | **PASS** (4/4 total en 11.6s) |
| **Inspección visual en navegador** | `360×800`, `375×812` y `1280×800` sobre `/`, `/tienda/el-buen-sabor` (+ carrito, stepper, modal y `Escape`), `/registro`, `/login` (+ toggle contraseña), `/panel` (+ QR), `/panel/productos` (+ switch y `ConfirmDialog`), `/panel/productos/nuevo`, `/panel/pedidos`, `/panel/configuracion`, `/admin` (+ tabla desktop, tarjetas móvil y `ConfirmDialog`) | **PASS** (`0px` overflow en todas las pantallas tras corrección de `/`, `0` errores HTTP >= 400, `0` imágenes rotas) |

---

## 7. Limitaciones, pendientes y riesgos

### Limitaciones de validación en este entorno
- No se enviaron pedidos reales desde la UI del navegador ni se pausó/eliminó ningún negocio o producto real en el negocio demo (las rutas de mutación de pedidos, pausa, productos y categorías fueron validadas en la suite E2E automatizada `npm test` con tenants temporales que se limpian al terminar).
- No se inspeccionaron visualmente en navegador las vistas secundarias `/olvide-password`, `/restablecer-password`, `/panel/productos/[id]/editar`, `/terminos`, `/privacidad`, la pantalla de catálogo pausado ni el modal post-envío de pedido (sí se validaron en compilación y comparten los mismos componentes probados `AuthShell`, `ProductoForm`, `Modal` y `Button`).
- No se realizó prueba física en dispositivos iPhone/Android reales dentro de WebViews nativos de Instagram/TikTok ni medición Lighthouse en red 4G real.

### Pendientes opcionales recomendados (fuera del rediseño actual)
- Probar manualmente en un iPhone (Safari + Instagram in-app) y un Android gama media la barra inferior fija y el salto a WhatsApp con los 3 negocios piloto.
- Revisar el warning preexistente de Node (`MODULE_TYPELESS_PACKAGE_JSON`) y el warning de Prisma OpenSSL en el host local (no introducidos por el rediseño).

### Riesgos identificados
- **Personalización de color de negocios con logos muy saturados:** En `/tienda/[slug]` se minimizó el uso del terracota para priorizar el logo del comercio, pero si en futuras versiones (V2) se incorpora color propio por tienda será necesario añadir validación automática de contraste.
- **Compilación en entornos sin internet:** `next/font/google` descarga `Bricolage Grotesque` y `Plus Jakarta Sans` durante `npm run build` (en el `Dockerfile` actual hay red en la etapa `builder`, igual que para `npm ci`). Si alguna vez se construye totalmente offline, habría que guardar los `.woff2` localmente con `next/font/local`.

---

## 8. Decisiones tomadas sin instrucciones explícitas

1. **Formato de hora 24h en `/panel/pedidos` (`hour12: false`):** Se eligió `22:28` en lugar de `10:28 p. m.` para evitar el quiebre huérfano de `m.` en pantallas de `360px`/`375px` y mejorar la velocidad de lectura operativa.
2. **Reemplazo de `window.confirm()` por `ConfirmDialog` in-app:** Para eliminar diálogos nativos inconsistentes en WebViews móviles y garantizar accesibilidad por teclado/lector de pantalla al eliminar productos, categorías o pausar negocios.
3. **Agrupación visual de `/registro` en dos `<fieldset>`** (*"1. Datos de tu negocio"* y *"2. Tu acceso al panel"*) manteniendo un único formulario sin añadir pasos obligatorios ni fricción.
4. **Toggle de mostrar/ocultar contraseña (`PasswordInput`):** Incorporado en login, registro, recuperación y cambio de contraseña para reducir errores de tipeo en celular.
5. **Fallback de portapapeles (`src/lib/clipboard.js`):** Añadido para que copiar el enlace de tienda o el resumen del pedido siga funcionando en navegadores internos donde `navigator.clipboard` esté restringido.

---

## 9. Correcciones de QA pre-lanzamiento (frontend)

Tras la revisión de veredicto QA, se resolvieron y validaron en navegador (`360×800`, `375×812`, `1280×800`) todos los bloqueantes e importantes de frontend:

- **Robo de foco en `Modal.js` (Bloqueante):** `onClose` se almacena en `useRef` para que el efecto de foco/teclado dependa únicamente de `[open]`. Se verificó escritura continua en `#clienteNombre` y `#clienteTelefono` y clics en `+`/`−` sin pérdida ni salto de foco. Se añadió soporte de `footer` fijo dedicado para mantener el CTA `"Pedir por WhatsApp"` siempre visible sin que asome contenido ni scroll horizontal con 4+ productos.
- **Precio en 1 línea y salto de 1px en `CatalogoTienda.js` (Bloqueante + Importante):** Precio con `whitespace-nowrap shrink-0` alineado junto al stepper compacto en `360px`/`375px`; selección con `border-brand ring-1 ring-brand` (sin `border-2`); pausa visible de `1.6s` (cancelable al actuar) antes de redirigir a WhatsApp para que el comprador lea su código `PED-XXX`.
- **Tabla, KPIs y tarjetas de `/admin` (`AdminNegociosManager.js`):** `whitespace-nowrap` en `Actividad`, `Vigencia` y botones de `Acciones`; eliminada la doble línea en grilla 2×2 de KPIs móvil; badge fijo arriba a la derecha sin caer bajo el slug; fade de scroll en filtros.
- **Formularios, panel y landing:** Prefijo `/tienda/` con padding y separador derecho (`registro/page.js`, `ConfiguracionForm.js`), `<legend>` separado del `border-t` en `/registro`, botón `"Solicitar un nuevo enlace"` cuando el token falla en `/restablecer-password`, limpieza de `erroresCampo` `onChange` en formularios, alineación vertical de los 3 números KPI en `/panel`, slug `/tienda/...` siempre visible en `CompartirTiendaCard`, fila única `[Switch Disponible] [Editar] [Eliminar]` dentro de la tarjeta incluso a `360px` en `/panel/productos`, degradado de scroll en pestañas de `Productos` y `Pedidos`, píldora `"Pedido WhatsApp"` en 1 línea en `/` a `360px`, y botón `"Salir"` con etiqueta visible en móvil (`LogoutButton`, `PanelNav`, `/admin`).
- **Fotografías reales de la tienda demo:** 6 fotos gastronómicas reales optimizadas (`600×600`, `41–65 KB` c/u) en `public/demo/*.jpg`, sincronizadas en `prisma/seed.js`, `scripts/seed-demo-prod.js` y base local (`npm run db:seed`).
- **Validación post-correcciones:** `npm run build` (**PASS**, 1.86 s), `npm test` (**PASS 4/4** en 11.4 s) e inspección visual en navegador (**PASS** en los 5 bloques verificados).
