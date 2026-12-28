# Identidad Visual y Design System — CatálogoWhatsApp

---

## 1. Personalidad de marca

CatálogoWhatsApp acompaña cada día a dueños de pollerías, bodegas, pastelerías, tiendas de ropa y emprendimientos peruanos y latinoamericanos que ya venden por WhatsApp y redes sociales.

- **Personalidad visual:** Cálida, comercial, clara, directa y contemporánea.
- **Valores que transmite:** Cercanía comercial, orden sin complicaciones, rapidez, honestidad de precios y confianza cotidiana.
- **Tono de comunicación:** Natural, breve y respetuoso en español cotidiano de Perú/Latam (evita jerga SaaS, anglicismos innecesarios y tono burocrático).
- **Nivel de formalidad:** Semiformal cercano — como un buen socio comercial, nunca como un banco rígido ni como un juego infantil.
- **Rasgos diferenciadores:** Superficies cálidas de papel marfil que realzan fotografías reales de productos, acento terracota propio desacoplado de WhatsApp, precios nítidos en `tabular-nums` y controles cómodos para usar con una sola mano.
- **Qué debe evitar transmitir:** Plantilla genérica verde de IA, software contable frío, promesas vacías de startup o sobrecarga de gráficas y botones diminutos.

---

## 2. Exploración de 3 direcciones visuales

### Dirección A — "Mercado Cálido / Bodega Contemporánea" *(SELECCIONADA)*
- **Concepto creativo:** Toma la energía viva y honesta de las vitrinas, mercados modernos y comercios de barrio de Perú y Latinoamérica. Lienzo marfil arena (`#FAF8F5`) + blanco puro (`#FFFFFF`), tinta carbón cálida (`#1C1917`) y marca **Terracota Comercial (`#B83B0A`)**.
- **Personalidad:** Cercana, apetitosa, confiable, comercial y memorable.
- **Tipografía:** `Bricolage Grotesque` (display/marca/titulares con carácter amable) + `Plus Jakarta Sans` (interfaz, precios y lectura móvil de alta nitidez).
- **Superficies:** Bordes finos piedra cálida (`#E6E0D8`), radios moderados (`8px` controles, `12px` tarjetas, `16px` sheets/modales), divisores limpios en lugar de tarjetas anidadas.
- **Iconografía:** Familia SVG lineal coherente (`1.75px` de trazo, extremos redondeados, 20px/16px), siempre acompañada de etiqueta cuando pueda haber ambigüedad.
- **Ventajas:** Diferenciación inmediata frente al verde genérico; realza fotografías de comida, ropa y postres; separa limpiamente marca (terracota), WhatsApp (verde accesible solo en acciones reales de WhatsApp), éxito, advertencia y error; contrastes AA/AAA en todos los niveles.
- **Desventajas:** Si se abusa del terracota en la tienda pública podría competir con logos muy saturados del negocio — resuelto manteniendo la tienda pública ultra-neutra (blanco + marfil + tinta) y usando el terracota con disciplina solo en controles clave.
- **Compatibilidad con el público objetivo:** Muy alta (evoca comercio real, calidez y claridad sin intimidar).

### Dirección B — "Oficio Cobalto / Comercio Confiable"
- **Concepto creativo:** Estética fintech/herramienta técnica basada en Azul Cobalto (`#1D4ED8`), gris neutro (`#F7F7F8`) y acento ocre.
- **Personalidad:** Ordenada, metódica, institucional.
- **Tipografía:** `Space Grotesk` + `Inter`.
- **Ventajas:** Alta sensación de respaldo en `/panel` y `/admin`; familiar para software de gestión.
- **Desventajas:** En la tienda pública (`/tienda/[slug]`) resulta fría y corporativa para comida, postres o ropa; escasa diferenciación frente a cualquier SaaS B2B azul.

### Dirección C — "Mostrador Pacífico / Editorial Sobrio"
- **Concepto creativo:** Catálogo boutique casi monocromático en tinta grafito (`#18181B`) y papel crema (`#FBFBF9`), con acento azafrán puntual.
- **Personalidad:** Minimalista, moderna, tipo marca independiente.
- **Tipografía:** `Instrument Sans` + detalles editoriales.
- **Ventajas:** Máxima neutralidad en `/tienda/[slug]` para cualquier logotipo de cliente.
- **Desventajas:** Demasiado sobria/editorial para comerciantes con poca experiencia digital que necesitan jerarquía de acción cálida e inequívoca; botones negros pueden confundirse con filtros activos.

### Justificación de la elección
Se selecciona **Dirección A ("Mercado Cálido / Bodega Contemporánea")**, aplicando la disciplina de neutralidad de la Dirección C dentro de `/tienda/[slug]`:
1. **Reconocimiento propio:** Rompe el cliché del verde WhatsApp para la marca completa, conservando el verde accesible únicamente donde el usuario realmente abre WhatsApp.
2. **Coherencia comercial transversal:** Escala con naturalidad desde una landing convincente y una tienda apetitosa hasta un panel ágil y una consola `/admin` sobria (con mayor proporción de neutros y pizarra en `/admin`).
3. **Accesibilidad verificada:** Cada token de texto, botón y borde interactivo cumple WCAG 2.2 AA con holgura.

---

## 3. Sistema cromático funcional (verificado WCAG 2.2 AA)

| Token CSS | Hex | Uso semántico | Contraste verificado |
| :--- | :--- | :--- | :--- |
| `--color-brand` | `#B83B0A` | Marca principal, CTA primario del producto, indicador activo clave | `5.73:1` con `#FFFFFF` ✅ AA |
| `--color-brand-hover` | `#962E07` | Estado hover de botón primario y texto de enlace de marca | `7.80:1` con `#FFFFFF` ✅ AAA |
| `--color-brand-active` | `#7C2405` | Estado active/pressed de botón primario | `9.95:1` con `#FFFFFF` ✅ AAA |
| `--color-brand-soft` | `#FDF2EC` | Fondo suave de resaltado/badge de marca (con texto `#962E07`) | `7.09:1` ✅ AAA |
| `--color-brand-border` | `#F4C8B2` | Borde de tarjeta seleccionada o aviso de marca | Decorativo/selección |
| `--color-accent-ink` | `#1E3A5F` | Acento operativo sobrio (pestaña activa / acento admin / énfasis secundario) | `11.50:1` con `#FFFFFF` ✅ AAA |
| `--color-canvas` | `#FAF8F5` | Fondo base global (marfil arena cálido) | Lienzo base |
| `--color-surface` | `#FFFFFF` | Superficie primaria (tarjetas, headers, inputs, modales) | Superficie primaria |
| `--color-surface-subtle` | `#F3EFEA` | Superficie secundaria (fondos de barra, estados suaves, tabla header) | Superficie secundaria |
| `--color-surface-hover` | `#ECE6DF` | Hover sobre superficies neutras y botones ghost | Interacción neutra |
| `--color-ink` | `#1C1917` | Texto principal, títulos y montos principales | `17.49:1` en `#FFFFFF` / `16.50:1` en canvas ✅ AAA |
| `--color-ink-secondary` | `#57534E` | Texto secundario, descripciones, subtítulos | `7.63:1` en `#FFFFFF` / `7.20:1` en canvas ✅ AAA |
| `--color-ink-muted` | `#6B655E` | Metadatos, ayudas, placeholders legibles, footers | `5.76:1` en `#FFFFFF` / `5.03:1` en `#F3EFEA` ✅ AA |
| `--color-border-subtle` | `#E6E0D8` | Divisores, bordes de tarjetas y contenedores | Estructural |
| `--color-border-control` | `#91897F` | Bordes de inputs, selects, botones secundarios y controles | `3.50:1` en `#FFFFFF` ✅ AA 1.4.11 |
| `--color-focus-ring` | `#B83B0A` | Anillo `focus-visible` (`2px solid` + `2px offset`) | Alto contraste en foco |
| `--color-disabled-bg` | `#E7E2DC` | Fondo de controles deshabilitados | Estado disabled |
| `--color-disabled-ink` | `#78716C` | Texto de controles deshabilitados | Estado disabled |
| **Contextual externo** | | | |
| `--color-whatsapp` | `#157347` | **Solo** botones/enlaces que abren WhatsApp (pedir, escribir, compartir) | `5.87:1` con `#FFFFFF` ✅ AA |
| `--color-whatsapp-hover` | `#115E3A` | Hover de acciones WhatsApp y texto en pill WhatsApp | `7.82:1` con `#FFFFFF` ✅ AAA |
| `--color-whatsapp-soft` | `#ECFDF3` | Fondo contextual suave de vista previa WhatsApp / confirmación | `7.41:1` con `#115E3A` ✅ AAA |
| `--color-yape-soft` | `#F5F0FA` | Etiqueta contextual discreta de Yape (solo en menciones de pago, texto `#6B21A8`) | `7.78:1` ✅ AAA |
| **Semánticos del sistema** | | | |
| `--color-success-bg` / `-ink` | `#EDF7F0` / `#166534` | Éxito, plan activo, pedido entregado, disponibilidad | `6.51:1` ✅ AA |
| `--color-warning-bg` / `-ink` / `-cta` | `#FEF7E0` / `#854D0E` / `#9A5508` | Catálogo pausado, límite cercano, advertencia de slug | `6.39:1` / `5.71:1` con blanco ✅ AA |
| `--color-danger-bg` / `-ink` / `-cta` | `#FEF2F2` / `#991B1B` / `#B91C1C` | Errores de validación, pedido cancelado, acciones destructivas | `7.60:1` / `6.47:1` con blanco ✅ AA |
| `--color-info-bg` / `-ink` | `#EFF6FF` / `#1E40AF` | Prueba gratis, pedido nuevo, información neutral | `8.01:1` ✅ AAA |

> **Regla de modo oscuro:** No se introduce modo oscuro en V1; el producto ya es `color-scheme: light` y el uso diurno en comercios/celulares favorece máxima legibilidad en claro.

---

## 4. Tipografía

Cargada mediante `next/font/google` en `src/app/layout.js` (auto-hospedada en build, `display: 'swap'`, cero peticiones externas en runtime):

- **Display / Titulares (`--font-display`):** `Bricolage Grotesque` (pesos `600`, `700`). Aporta identidad comercial amable en `h1`, marca y encabezados de sección.
- **UI y Cuerpo (`--font-sans`):** `Plus Jakarta Sans` (pesos `400`, `500`, `600`, `700`). Excelente rendimiento en pantallas pequeñas, acentos españoles limpios y dígitos tabulares.
- **Monoespaciada (`--font-mono`):** `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace` (sin peso de red adicional) reservada para códigos `PED-001` y slugs `/tienda/sunegocio`.

### Escala tipográfica y reglas
| Rol | Tamaño móvil / desktop | Peso | Interlineado | Notas |
| :--- | :--- | :---: | :---: | :--- |
| Hero H1 (landing) | `2rem` (32px) / `3rem` (48px) | 700 | `1.12` | `font-display`, tracking `-0.02em` |
| Título de página (panel/tienda/auth) | `1.375rem` (22px) / `1.625rem` (26px) | 700 | `1.22` | `font-display`, tracking `-0.015em` |
| Título de sección / modal | `1.0625rem` (17px) / `1.125rem` (18px) | 700 | `1.3` | `font-sans` o `font-display` |
| Nombre de producto | `0.9375rem` (15px) / `1rem` (16px) | 600 | `1.35` | Hasta 2 líneas (`line-clamp-2`) |
| Precio / Total | `1rem`–`1.25rem` | 700 | `1.2` | Siempre `tabular-nums`, sin color chillón cuando compite con CTA |
| Métrica KPI | `1.5rem`–`1.75rem` | 700 | `1.1` | Siempre `tabular-nums` |
| Cuerpo | `0.875rem`–`0.9375rem` (14–15px) | 400 | `1.5` | Inputs siempre `>= 16px` (`text-base`) en móvil para evitar zoom automático de iOS Safari |
| Etiqueta de campo | `0.875rem` (14px) | 600 | `1.35` | Nunca todo mayúsculas |
| Ayuda / Error | `0.8125rem` (13px) | 400 / 500 | `1.4` | Contraste mínimo `5.0:1` |

---

## 5. Espaciado, superficies y composición

- **Escala base:** múltiplos de `4px` (`4, 8, 12, 16, 20, 24, 32, 48, 64`).
- **Radios consistentes (sin píldoras arbitrarias):**
  - Controles (botones, inputs, selects): `rounded-[10px]` (`10px`).
  - Tarjetas y paneles: `rounded-[14px]` (`14px`).
  - Modales y bottom sheets: `rounded-t-2xl sm:rounded-2xl` (`16px`).
  - Badges de estado y chips de categoría: `rounded-md` (`6px`) para estados operativos / `rounded-full` exclusivamente para chips de filtro de categoría y contador numérico del carrito.
- **Elevación disciplinada:**
  - Tarjetas estáticas: borde `1px solid var(--color-border-subtle)` + sombra imperceptible (`0 1px 2px rgb(28 25 23 / 0.04)`).
  - Barras sticky/fijas: borde estructural + `0 -4px 16px rgb(28 25 23 / 0.08)` en barra inferior.
  - Modales/Sheets: `0 20px 40px rgb(28 25 23 / 0.18)`.
- **Regla anti-anidamiento:** Prohibido encerrar tarjetas dentro de tarjetas. Dentro de una superficie se usan divisores (`divide-y divide-[var(--color-border-subtle)]`), bandas suaves sin borde redundante o espaciado generoso.
- **Densidad diferenciada por contexto:**
  - **Landing (`/`):** Amplia, editorial-comercial, `max-w-5xl`.
  - **Tienda pública (`/tienda/[slug]`):** Aireada en fotos y precios, lista táctil en móvil (`< 768px`), grilla de 2 columnas en `md:+` (`max-w-5xl`).
  - **Panel comerciante (`/panel/*`):** Práctica, orientada a tareas frecuentes con una mano (`max-w-4xl`), safe area en barra inferior.
  - **Panel administración (`/admin`):** Operativa y escaneable (`max-w-6xl`), tabla estructurada en `lg:+` y tarjetas compactas alineadas en móvil.

---

## 6. Sistema de componentes compartidos (`src/components/ui/`)

Se centralizarán únicamente los patrones reutilizados por las funciones de la V1:
1. `BrandMark.js` — Isotipo limpio (símbolo de vitrina/bolsa + señal de pedido) + wordmark `CatálogoWhatsApp`.
2. `Icons.js` — Set mínimo y consistente de íconos SVG (`strokeWidth={1.75}`): Inicio, Productos, Pedidos, Tienda, Buscar, Plus, Minus, Check, Close, ChevronDown, ExternalLink, Copy, QrCode, Share, WhatsApp, Eye, EyeOff, Trash, Edit, Refresh, Upload, AlertTriangle, Info.
3. `Button.js` — Variantes `primary` (terracota), `whatsapp` (verde accesible), `secondary` (borde control), `ghost`, `danger`, `warning`; tamaños `sm` (`min-h-10` / 40px), `md` (`min-h-11` / 44px por defecto en móvil), `lg` (`min-h-12` / 48px); soporte `ButtonLink` para `next/link` y `<a>`.
4. `FormField.js` — `FieldLabel`, `Input`, `Textarea`, `Select`, `PasswordInput` (con botón accesible ver/ocultar), `FieldError` y `FieldHelp` con `aria-invalid`, `aria-describedby` y `text-base` (16px) anti-zoom iOS.
5. `Badge.js` — Estados semánticos (`neutral`, `brand`, `success`, `warning`, `danger`, `info`, `yape`) con punto o ícono opcional para no depender solo del color.
6. `Alert.js` — Avisos (`success`, `warning`, `danger`, `info`) con `role="alert"` o `role="status"` según severidad.
7. `Switch.js` — Control accesible (`role="switch"`, `aria-checked`, área táctil `min-h-11`).
8. `Modal.js` — Dialog / Bottom Sheet accesible con `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, tecla `Escape`, bloqueo de scroll, safe area inferior y retorno de foco.
9. `ConfirmDialog.js` — Reemplazo accesible e integrado de `window.confirm()` para eliminar productos/categorías y pausar negocios.
10. `EmptyState.js` — Estado vacío coherente con título, descripción breve y acción opcional.
11. `AuthShell.js` — Contenedor común limpio para `/login`, `/registro`, `/olvide-password` y `/restablecer-password`.

---

## 7. Microinteracciones, móvil y accesibilidad

- **Transiciones:** `150ms cubic-bezier(0.2, 0, 0, 1)` para color, borde y opacidad; `active:scale-[0.98]` sutil en botones táctiles.
- **Movimiento reducido:** `@media (prefers-reduced-motion: reduce)` desactiva transiciones y animaciones.
- **Safe areas móvil:** Utilidades `.pb-safe` (`padding-bottom: max(0.75rem, env(safe-area-inset-bottom))`) aplicadas en la barra inferior del panel, la barra fija del carrito y el bottom sheet de pedido.
- **Foco visible:** `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]` en todo control interactivo.
- **Sin dependencia exclusiva del color:** Todo estado combina texto explícito + color + ícono o indicador geométrico; ningún mensaje instruye *"toca el botón verde"*.
