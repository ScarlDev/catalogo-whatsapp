# Plan de Implementación del Rediseño — CatálogoWhatsApp

> **Regla de estabilidad:** No se modificará el esquema de base de datos, ninguna ruta API, ningún contrato de datos ni la lógica de negocio (autenticación, aislamiento multi-tenant, precios en servidor, correlativo `PED-XXX`, generación de enlaces WhatsApp ni pruebas E2E). Ninguna funcionalidad fuera del alcance V1 será añadida.

---

## Orden de ejecución por bloques (impacto, dependencia y riesgo)

### Bloque 1 — Fundaciones: Tokens, Tipografía y Estilos Globales
**Impacto:** Alto | **Riesgo:** Bajo | **Dependencia:** Base para todos los bloques.
- `src/app/layout.js`: Cargar `Bricolage Grotesque` y `Plus Jakarta Sans` con `next/font/google` (`display: 'swap'`), inyectar variables en `<html>` y ajustar `viewport` / `themeColor` acorde a la nueva identidad (`#FAF8F5`).
- `src/app/globals.css`: Definir el sistema completo de design tokens (`@theme inline` + `:root`), utilidades de safe area (`.pb-safe`), tipografía tabular (`.tabular-nums`), foco accesible global y soporte `@media (prefers-reduced-motion: reduce)`.

### Bloque 2 — Capa de Componentes Reutilizables (`src/components/ui/`)
**Impacto:** Muy alto | **Riesgo:** Bajo | **Dependencia:** Bloque 1.
- Crear componentes compartidos limpios y accesibles:
  - `src/components/ui/BrandMark.js`
  - `src/components/ui/Icons.js`
  - `src/components/ui/Button.js`
  - `src/components/ui/FormField.js` (incluye `PasswordInput`)
  - `src/components/ui/Badge.js`
  - `src/components/ui/Alert.js`
  - `src/components/ui/Switch.js`
  - `src/components/ui/Modal.js`
  - `src/components/ui/ConfirmDialog.js`
  - `src/components/ui/EmptyState.js`
  - `src/components/ui/AuthShell.js`
- Actualizar `src/components/LogoutButton.js` para usar los tokens y variantes del sistema manteniendo intacta su lógica.

### Bloque 3 — Tienda Pública, Carrito y Flujo a WhatsApp (Prioridad comercial #1)
**Impacto:** Crítico (cara visible ante compradores) | **Riesgo:** Medio | **Dependencia:** Bloques 1 y 2.
- `src/app/(publico)/tienda/[slug]/page.js`: Rediseñar pantalla de catálogo pausado con identidad cálida, claridad comercial y enlace accesible al panel; mantener intactos SSR y `generateMetadata`.
- `src/app/(publico)/tienda/[slug]/not-found.js`: Alinear con el Design System.
- `src/components/tienda/CatalogoTienda.js`:
  - Header de negocio más comercial y limpio (protagonismo al logo y nombre del comercio, badge discreto de métodos de pago y acceso táctil a consulta WhatsApp).
  - Buscador con ícono y botón limpiar (`>= 44px`), barra de categorías con áreas táctiles cómodas (`min-h-10`) y señal sutil de desplazamiento horizontal.
  - Catálogo responsivo: lista optimizada para 1 mano en móvil y grilla de 2 columnas en `md:+` (`max-w-5xl`).
  - Fotos con `aspect-square`, `width`/`height` explícitos, carga prioritaria (`loading="eager"` + `fetchPriority="high"`) para los primeros 4 productos y `loading="lazy"` para el resto; placeholder comercial limpio cuando falta foto.
  - Precios en `tabular-nums`, botón `+ Agregar` y stepper `−/+` con área táctil cómoda (`>= 40–44px`).
  - Barra inferior fija con `safe-area-inset-bottom`, resumen claro de cantidad + total.
  - Bottom sheet / modal `Tu pedido` usando `Modal` accesible (focus trap, `Escape`, scroll lock): ítems en 2 líneas sin truncar el nombre, controles `−/+` con `aria-label`, botón quitar ítem, recordatorio de pago (`Yape/Plin/efectivo` del negocio), formulario con `aria-invalid`/`aria-describedby` y botón **Pedir por WhatsApp** en verde WhatsApp accesible (`#157347`).
  - Pantalla de confirmación resiliente: lenguaje preciso (*"Pedido guardado — falta enviarlo por WhatsApp"*), sin referencia a colores (*"toca el botón verde"*), fallback seguro al copiar resumen con `aria-live="polite"`.
  - Conservar el enlace `href="/?ref=tienda"` en el footer (requerido por `tests/qa-regresion.test.mjs`).

### Bloque 4 — Panel del Comerciante (Uso diario con una mano)
**Impacto:** Muy alto | **Riesgo:** Medio | **Dependencia:** Bloques 1 y 2.
- `src/components/panel/PanelNav.js`: Header móvil limpio (nombre del negocio + botón claro a tienda pública + cierre de sesión discreto), `aria-current="page"`, barra inferior fija con `safe-area-inset-bottom` y alto táctil cómodo.
- `src/app/panel/layout.js`: Rediseñar banners de vigencia (vencido/pausado con prioridad alta, por vencer con aviso claro, prueba gratis compacto en una sola fila sin robar 90px en cada vista móvil), diferenciando visualmente los 4 estados reales (`prueba`, `activo`, `próximo a vencer`, `vencido/pausado`).
- `src/app/panel/page.js` y `src/components/panel/CompartirTiendaCard.js`:
  - Reorganizar jerarquía según estado real del negocio: accesos directos cotidianos (`+ Nuevo producto`, `Ver pedidos`, `Compartir tienda / QR`), métricas en `tabular-nums` sin apretarse en 375px, checklist de primeros pasos limpio con divisores (prominente si falta primer producto, compacto cuando ya opera), y tarjeta de compartir + QR alineada sin cortes ni botones partidos en 2 líneas.
- `src/components/panel/ProductosManager.js`:
  - Eliminar redundancia badge `Visible` + switch `Disponible`: un solo `Switch` accesible (`Disponible` / `Agotado`) con atenuación clara al ocultar.
  - Título en hasta 2 líneas sin truncado agresivo + precio `tabular-nums`.
  - Separar claramente acciones táctiles `Editar` y `Eliminar` (`min-h-10`), con `ConfirmDialog` accesible en lugar de `window.confirm`.
  - Gestor de categorías limpio con filas táctiles y mensajes `aria-live`.
- `src/components/panel/ProductoForm.js`, `src/components/panel/ImageUploader.js`, `src/app/panel/productos/nuevo/page.js`, `src/app/panel/productos/[id]/editar/page.js`:
  - Unificar inputs, `Switch` de visibilidad, botones táctiles, zona de subida de foto sin tarjetas anidadas, y pantalla de límite/pausa clara.
- `src/components/panel/PedidosManager.js`:
  - Corregir quiebres en 375px (`Ocultar detalle`, fecha/hora `whitespace-nowrap`, placeholder, footer estable en todos los estados).
  - Mejorar contraste de precios unitarios (`--color-ink-muted` `5.76:1`), usar `tabular-nums`, controles de estado y botón WhatsApp (`#157347`) con altura táctil >= 44px.
- `src/app/panel/configuracion/page.js`, `src/components/panel/ConfiguracionForm.js`, `src/components/panel/CambiarPasswordCard.js`:
  - Rediseñar bloque de plan y barra de cupo con jerarquía limpia, unificar formularios y agregar `PasswordInput` con ver/ocultar.

### Bloque 5 — Landing Page, Autenticación y Páginas Auxiliares
**Impacto:** Alto (conversión y onboarding) | **Riesgo:** Bajo | **Dependencia:** Bloques 1 y 2.
- `src/app/page.js`:
  - Header limpio en 360px/375px/1280px con `BrandMark` y botones `>= 44px`.
  - Hero cálido con propuesta de valor directa, CTAs sin estética de píldora y demostración fiel del flujo real (tarjeta de tienda + mensaje real que llega a WhatsApp).
  - Reemplazar las 3 tarjetas genéricas de "Cómo funciona" por un recorrido numerado editorial limpio con divisores y ejemplos reales.
  - Sección de rubros y plan transparente (`precioMensual` dinámico desde `env.js`, 14 días gratis, 50/500 productos, 0% comisiones, Yape/Plin/efectivo) sin afirmaciones ni testimonios inventados.
  - Footer con enlaces táctiles, conservando `/terminos` y `/privacidad` (validados por `qa-regresion.test.mjs`).
- `src/app/(auth)/login/page.js`, `registro/page.js`, `olvide-password/page.js`, `restablecer-password/page.js`:
  - Migrar a `AuthShell`, agrupar `/registro` visualmente en *"1. Tu negocio"* y *"2. Tu cuenta"* (sin añadir pasos obligatorios), agregar `PasswordInput`, feedback accesible `aria-live` para disponibilidad de slug y errores por campo.
- `src/app/terminos/page.js`, `src/app/privacidad/page.js`, `src/app/error.js`, `src/app/not-found.js`:
  - Unificar cabecera de marca, tipografía, contraste y botones del Design System.

### Bloque 6 — Panel de Administración (`/admin`)
**Impacto:** Medio-alto (operación interna) | **Riesgo:** Bajo | **Dependencia:** Bloques 1 y 2.
- `src/app/admin/page.js` y `src/components/admin/AdminNegociosManager.js`:
  - Adaptar densidad operativa (`max-w-6xl`): KPIs sobrios en `tabular-nums`, barra de búsqueda y filtros con altura táctil.
  - En escritorio (`lg:+`): tabla operativa escaneable (Negocio/Slug, Dueño/WhatsApp, Estado, Catálogo/Pedidos, Vigencia, Acciones).
  - En móvil (`< lg`): tarjetas compactas corrigiendo el bug de alineación de contadores (`10 Productos` / `2 Pedidos`) y acciones táctiles claras.
  - Reemplazar `window.confirm` de `Pausar` por `ConfirmDialog` accesible.

### Bloque 7 — Validación Integral y Reporte Final
- Ejecutar `npm run build` (verificando compilación Next.js standalone, fuentes y CSS sin warnings críticos).
- Ejecutar `npm test` (suite unitaria + E2E completa).
- Inspección visual en navegador (móvil `360px`, `375px` y escritorio `1280px`) sobre todas las pantallas y recorridos críticos con datos de prueba seguros (verificando 0 overflow, áreas táctiles >= 44px, contraste, foco por teclado, modales y ausencia de regresiones).
- Generar `docs/redesign-report.md` con el informe completo de cambios, pruebas y resultados.

---

## Criterio de aprobación
No se modificará ningún archivo en `src/` hasta recibir confirmación del usuario sobre:
1. Los hallazgos de la auditoría (`docs/design-audit.md`).
2. La dirección visual seleccionada (**Dirección A: Mercado Cálido — Terracota Comercial + Marfil Arena + Tinta Carbón**) y el Design System (`docs/design-system.md`).
3. El plan de implementación por bloques (`docs/redesign-plan.md`).
