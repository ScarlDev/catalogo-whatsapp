# Plan Maestro V1 — CatálogoWhatsApp

> **Nombre provisional:** CatálogoWhatsApp
> **Objetivo V1:** Que un negocio pequeño se registre, cree su catálogo online en minutos, comparta un solo link (`tuapp.com/tienda/sunegocio`) y reciba pedidos ordenados directamente en su WhatsApp.

---

## 1. Resumen del producto

- **Problema:** Los negocios que venden por WhatsApp, Instagram, Facebook o TikTok pierden tiempo enviando fotos, precios y respondiendo lo mismo todo el día. El cliente se cansa y los pedidos llegan desordenados en el chat.
- **Solución:** Plataforma web mobile-first donde el dueño sube productos con foto y precio desde el celular, comparte un solo enlace y recibe pedidos estructurados en su WhatsApp, listos para confirmar y cobrar por Yape, Plin o efectivo.
- **Público objetivo:** Bodegas, pollerías/comida, tiendas de ropa, ferreterías, cosméticos y emprendimientos en Perú (extensible a Latam cambiando moneda y texto de métodos de pago).
- **Modelo de negocio:** Prueba gratis de **14 días** y luego suscripción mensual accesible en soles. El negocio paga por mantener su catálogo activo, no por cada venta.

### Qué SÍ entra en V1
- Registro, login, logout y recuperación de contraseña por correo.
- Aislamiento multi-cliente estricto (`negocio_id` siempre desde la sesión).
- Panel móvil simple: configuración del negocio, categorías, productos con foto, listado y cambio de estado de pedidos.
- Catálogo público rápido en `/tienda/[slug]` con SSR, Open Graph, buscador, filtros por categoría y carrito.
- Creación de pedidos validada en servidor (recalcula precios y total, código atómico `PED-001`) y salto resiliente a WhatsApp.
- Control de plan (`prueba`, `activo`, `vencido`), renovación manual por Yape y mini panel `/admin` para `superadmin`.

### Qué NO entra en V1
- App móvil nativa.
- Pasarela de pago automática.
- Facturación electrónica (SUNAT).
- API oficial de WhatsApp / chatbots.
- Inventario o control de stock complejo.
- Cupones, delivery con mapa, variantes talla/color.
- Roles avanzados, reportes complejos, multi-idioma, subdominios.

---

## 2. Decisiones cerradas

1. **Prueba gratis:** **14 días** desde el registro (`prueba_termina_en = registro + 14 días`).
2. **Teléfono del cliente en pedidos:** **Obligatorio** (`cliente_telefono` NOT NULL), normalizado para que el negocio pueda escribirle por WhatsApp en 1 toque.
3. **Recuperación de contraseña:** **Incluida en V1** con tabla `tokens_recuperacion` (hash SHA-256 del token, nunca en texto plano, expiración de 60 minutos y uso único). Envío configurable por `.env` (Resend o SMTP), con fallback a consola en desarrollo local.
4. **Base de datos:** **PostgreSQL 16 en Podman** (`compose.yaml`, volumen persistente `catalogo_pgdata`), listo para local y migrable a VM.

---

## 3. Stack técnico y decisiones clave

- **Frontend y Backend:** Next.js 15 (JavaScript, App Router) + React 19 + Tailwind CSS v4.
  - SSR en `/tienda/[slug]` para carga rápida en 4G y metadatos Open Graph (`generateMetadata`) al compartir en WhatsApp/Instagram/TikTok.
  - `output: "standalone"` en `next.config.mjs` para despliegue limpio en contenedor Podman.
- **Base de datos:** PostgreSQL 16 + Prisma 6 (`@prisma/client@^6`, `prisma@^6`).
  - Precios y totales siempre en **`Decimal(10, 2)`**, nunca `Float`.
  - Correlativo atómico por negocio (`ultimo_numero_pedido`) para evitar colisiones en códigos `PED-001` bajo concurrencia.
  - Snapshot de `nombre_producto` y `precio_unitario` en `detalle_pedidos` + `producto_id` nullable (`onDelete: SetNull`) para preservar el historial aunque el producto cambie o se elimine.
- **Validación:** Zod en todos los endpoints y formularios críticos.
- **Autenticación y seguridad:**
  - `bcryptjs` (JS puro) para hashing de contraseñas.
  - Sesión en cookie `HttpOnly`, `Secure` (producción), `SameSite=Lax` firmada con `jose` (JWT).
  - `negocio_id` obtenido siempre de la sesión en servidor, nunca del frontend.
- **Imágenes:** Cloudinary con optimización/resize automático (`w_800,q_auto,f_auto`) y compresión ligera en cliente antes de subir desde celular.
- **UX de WhatsApp resiliente:** Redirección con `window.location.href` (no `window.open` tras `fetch` asíncrono) + pantalla de confirmación con botones **"Abrir WhatsApp nuevamente"** y **"Copiar resumen del pedido"** para navegadores internos de Instagram/TikTok y Safari iOS.

### Nota de despliegue en VM con Podman
En producción en la VM, lo más seguro y simple es ejecutar **Next.js (`standalone`) y PostgreSQL en Podman dentro de la misma red privada** detrás de **Caddy o Nginx** (HTTPS automático con Let's Encrypt). Así PostgreSQL nunca queda expuesto a internet, no hay latencia entre app y DB, y los respaldos se automatizan con un cron/timer de `pg_dump`.

---

## 4. Plan por fases

### Fase 0 — Base, Podman y estructura del proyecto
- [x] Definir alcance V1, decisiones cerradas y `PLAN.md`.
- [x] Inicializar Next.js (App Router, JS, Tailwind CSS v4) con `output: "standalone"`.
- [x] Configurar `compose.yaml` con PostgreSQL 16 (`docker.io/library/postgres:16-alpine`), volumen persistente y healthcheck.
- [x] Configurar `.env.example`, `.env` local y `.gitignore`.
- [x] Crear estructura de carpetas: `(publico)/tienda/[slug]`, `(auth)/login`, `(auth)/registro`, `panel`, `admin`, `api/health`, `src/lib/`.
- [x] Helpers base: `prisma.js`, `plan.js` (14 días), `whatsapp.js`.

**Criterio de terminado (DoD):** App compilando en local, PostgreSQL levantado en Podman y `GET /api/health` respondiendo `{"ok": true, "db": "connected"}`.

### Fase 1 — Modelo de datos y seed demo
- [x] Definir `prisma/schema.prisma` con tablas: `negocios`, `usuarios`, `tokens_recuperacion`, `categorias`, `productos`, `pedidos`, `detalle_pedidos`.
- [x] Aplicar migración inicial (`init`).
- [x] Crear `prisma/seed.js` idempotente con:
  - 1 `superadmin` (`admin@catalogowhatsapp.local`).
  - 1 negocio demo (`Pollería El Buen Sabor`, slug `el-buen-sabor`, prueba de 14 días).
  - 1 dueño demo (`demo@elbuensabor.pe`).
  - 3 categorías y 10 productos realistas en soles (`S/`).
  - 2 pedidos demo (`PED-001` y `PED-002`) con sus `detalle_pedidos` y `cliente_telefono`.

**Criterio de terminado (DoD):** Migración aplicada, seed re-ejecutable sin duplicados y `/tienda/el-buen-sabor` leyendo datos reales desde PostgreSQL.

### Fase 2 — Autenticación, recuperación de contraseña y seguridad multi-cliente
- [x] `POST /api/auth/registro`: crea `negocio` + `usuario` en `prisma.$transaction(...)` con `prueba_termina_en = hoy + 14 días`.
- [x] Validación y sugerencia automática de `slug` (`^[a-z0-9]+(?:-[a-z0-9]+)*$`, 3–40 chars) + lista negra de slugs reservados (`admin`, `api`, `login`, `registro`, `panel`, `tienda`, `demo`, `soporte`, `ayuda`, `app`, `www`).
- [x] `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` con `bcryptjs` y cookie segura (`jose`).
- [x] `POST /api/auth/olvide-password` y `POST /api/auth/restablecer-password` usando `tokens_recuperacion` (hash SHA-256, 60 min, un solo uso, respuesta genérica para no enumerar emails).
- [x] Helper centralizado `requireNegocioSession()` y `requireSuperadminSession()`.
- [x] Pantallas `/login`, `/registro`, `/olvide-password` y `/restablecer-password`.

**Criterio de terminado (DoD):** Usuario B no puede leer, editar ni borrar recursos del Usuario A aunque conozca sus IDs. Flujo completo de recuperación probado en local.

### Fase 3 — API privada y Panel del Negocio (mobile-first)
- [x] `GET/PATCH /api/privado/negocio` (nombre, slug con advertencia, WhatsApp, logo, moneda, texto métodos de pago).
- [x] CRUD `/api/privado/categorias` y `/api/privado/productos` + toggle rápido de `activo`.
- [x] `POST /api/privado/upload` para subir fotos a Cloudinary (máx. 5 MB, jpg/png/webp, resize/optimización).
- [x] `GET /api/privado/pedidos` (filtro por estado) y `PATCH /api/privado/pedidos/[id]`.
- [x] Panel `/panel`:
  - Checklist de inicio (3 pasos): confirmar WhatsApp, subir primer producto, compartir link + QR descargable.
  - Alta ultrarrápida de producto (Foto, Nombre, Precio visibles por defecto; botón *"Guardar y agregar otro"*).
  - Lista de productos con switch 1 toque para activar/ocultar.
  - Tarjetas de pedidos con cambio de estado y botón *"Escribir al cliente por WhatsApp"*.

**Criterio de terminado (DoD):** Desde un celular real, registrarse y subir 10 productos con foto en menos de 10 minutos.

### Fase 4 — API pública, Catálogo y Pedido a WhatsApp
- [x] `GET /api/publico/[slug]` y `GET /api/publico/[slug]/productos` (solo productos activos, verifica vigencia).
- [x] `POST /api/publico/[slug]/pedidos`:
  - Valida con Zod (`cliente_nombre`, `cliente_telefono` obligatorio, `nota_cliente` opcional, `items`).
  - Ignora precios enviados por el cliente; consulta precios reales de productos activos del negocio.
  - En transacción: incrementa `ultimo_numero_pedido`, genera `PED-XXX`, calcula subtotales y total, guarda pedido + detalle.
  - Devuelve `{ codigo, total, whatsapp_url, mensaje_texto }`.
  - Protección básica anti-spam (honeypot / rate limit simple).
- [x] Frontend `/tienda/[slug]`:
  - SSR + Open Graph (`generateMetadata`).
  - Header compacto, pills de categorías, buscador instantáneo, tarjetas con foto optimizada.
  - Carrito persistente en `localStorage` por `slug` + barra inferior fija.
  - Modal de confirmación con teléfono obligatorio y botón **"Pedir por WhatsApp"**.
  - Redirección resiliente (`window.location.href`) + pantalla final con código `PED-XXX`, botones **"Abrir WhatsApp nuevamente"** y **"Copiar resumen"**.

**Criterio de terminado (DoD):** Pedido probado desde Android e iOS abriendo el link desde WhatsApp, Instagram y TikTok.

### Fase 5 — Planes, prueba gratis y cobro manual por Yape
- [x] Vigencia dinámica con `estaVigente(negocio)` (sin depender de cron jobs).
- [x] Catálogo vencido: pantalla amable *"Este catálogo está temporalmente pausado"* y `POST /pedidos` devuelve `403`, sin borrar datos. El dueño sigue accediendo al panel.
- [x] Banner en `/panel`: *"Te quedan X días de prueba gratis"* + botón **"Activar por Yape"** hacia WhatsApp de soporte con el `slug` prellenado.
- [x] Mini panel `/admin` (solo `superadmin`): lista de negocios, conteo de productos/pedidos, vigencia y botones `+30 días (Activar)`, `+7 días (Extender)` y `Pausar`.

**Criterio de terminado (DoD):** Simular vencimiento y reactivar un negocio en < 10 segundos desde `/admin`.

### Fase 6 — Pulido, pruebas críticas y salida a producción
- [x] Landing final en `/` con botón **"Ver tienda demo"** y **"Crear mi catálogo gratis 14 días"**.
- [x] Negocio demo atractivo con fotos nítidas listas para mostrar.
- [x] Dockerfile multi-stage para Next.js `standalone` + `compose.prod.yaml` (app + postgres + Caddy/Nginx con HTTPS).
- [x] Script/cron de respaldo automático con `pg_dump`.
- [x] Guía de despliegue en VM (`DEPLOY.md`) y script `scripts/crear-superadmin.js`.
- [ ] Observabilidad básica / Sentry (opcional al salir a producción).
- [ ] Pruebas con 3 negocios piloto reales.

**Criterio de terminado (DoD):** 3 negocios reales crean su catálogo solos y reciben al menos 1 pedido real por WhatsApp.

---

## 5. Checklist de pruebas críticas pre-lanzamiento

1. **Aislamiento multi-tenant:** Usuario A intenta `PATCH`/`DELETE` sobre recursos de Usuario B → `403` o `404`.
2. **Manipulación de precios:** Enviar `POST /api/publico/[slug]/pedidos` con precios alterados o productos inactivos/ajenos → precios ignorados y productos inválidos rechazados.
3. **Concurrencia de códigos:** Enviar 2 pedidos simultáneos al mismo negocio → genera `PED-001` y `PED-002` sin duplicados.
4. **Integridad histórica:** Cambiar precio o borrar producto después de crear un pedido → el pedido conserva nombre y precio originales.
5. **Compatibilidad móvil real:** Chrome Android, Safari iOS y navegadores internos de Instagram y TikTok.
6. **Rendimiento 4G:** Catálogo con 30 productos carga útil en < 3 segundos con throttling Slow 4G.

---

## 6. Cronograma orientativo (MVP en 3–4 semanas)

| Semana | Foco | Entregable |
| :--- | :--- | :--- |
| Semana 1 | Fases 0, 1 y 2 | Base, Podman Postgres, Prisma, auth + recuperación y seguridad multi-tenant |
| Semana 2 | Fase 3 | Panel móvil completo (10 productos en < 10 min) y gestión de pedidos |
| Semana 3 | Fase 4 | Catálogo SSR + carrito + pedido seguro + salto confiable a WhatsApp |
| Semana 4 | Fases 5 y 6 | Prueba 14 días, cobro manual Yape, `/admin`, landing + deploy en VM |
