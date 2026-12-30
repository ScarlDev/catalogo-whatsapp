# Guía de Despliegue en VM con Podman — CatálogoWhatsApp

Esta guía despliega **Next.js (`standalone`) + PostgreSQL 16 + Caddy (HTTPS automático con Let's Encrypt)** en una misma VM Linux usando Podman. PostgreSQL queda aislado en una red privada interna sin exponerse a internet.

---

## 1. Requisitos en la VM
- Linux (Ubuntu, Debian, Rocky, Alma o Fedora) con `podman` y `podman-compose` instalados.
- Un dominio apuntando con registro DNS `A` a la IP pública de tu VM (ej. `tuapp.com`).
- Firewall abriendo solo puertos `22` (SSH), `80` (HTTP) y `443` (HTTPS).
  - *Nota Podman rootless:* para escuchar en puertos `80` y `443` sin root, habilita:
    ```bash
    sudo sysctl -w net.ipv4.ip_unprivileged_port_start=80
    echo "net.ipv4.ip_unprivileged_port_start=80" | sudo tee /etc/sysctl.d/99-podman-ports.conf
    ```

---

## 2. Configurar variables de producción (`.env.production`)

Copia `.env.example` a `.env.production` y completa todos los valores reales:

```bash
cp .env.example .env.production
```

Ejemplo de `.env.production`:

```env
APP_DOMAIN=tuapp.com

POSTGRES_USER=catalogo
POSTGRES_PASSWORD=CAMBIA_ESTA_CLAVE_FUERTE_DE_32_CHARS
POSTGRES_DB=catalogo_prod

# Nota: el host es "db" (nombre del servicio en compose.prod.yaml)
DATABASE_URL="postgresql://catalogo:CAMBIA_ESTA_CLAVE_FUERTE_DE_32_CHARS@db:5432/catalogo_prod?schema=public"

# Genera uno seguro con: openssl rand -hex 32
AUTH_SECRET="GENERA_UN_SECRETO_UNICO_DE_64_HEX"

# Leídas en tiempo de ejecución por el servidor (no requieren reconstruir imagen al cambiarlas)
APP_URL="https://tuapp.com"
SOPORTE_WHATSAPP="519XXXXXXXX"
DEMO_WHATSAPP=""
PRECIO_PLAN_MENSUAL="S/ 29"
PRECIO_PLAN_USD="US$ 9"

# Cloudinary (obligatorio en producción para fotos de productos y logos)
CLOUDINARY_CLOUD_NAME="tu_cloud_name"
CLOUDINARY_API_KEY="tu_api_key"
CLOUDINARY_API_SECRET="tu_api_secret"

# Recuperación de contraseña (usa Resend o SMTP)
MAIL_FROM="CatálogoWhatsApp <no-reply@tuapp.com>"
RESEND_API_KEY="re_xxxxxxxxx"
SMTP_HOST=""
SMTP_PORT=""
SMTP_USER=""
SMTP_PASS=""
```

---

## 3. Construir y levantar los contenedores

```bash
podman-compose -f compose.prod.yaml up -d --build
```

Verifica que los 3 contenedores estén arriba:

```bash
podman ps
```

---

## 4. Aplicar migraciones, crear Superadmin y cargar tienda demo segura

Aplica las migraciones de Prisma en producción:

```bash
podman exec catalogo_app prisma migrate deploy
```

Crea tu cuenta de `superadmin` (no uses contraseñas demo en producción):

```bash
podman exec \
  -e ADMIN_EMAIL="tu@correo.com" \
  -e ADMIN_PASSWORD="TuPasswordSegura2026!" \
  -e ADMIN_NAME="Tu Nombre" \
  catalogo_app node scripts/crear-superadmin.js
```

Carga la tienda demo pública `/tienda/el-buen-sabor` para que funcionen los botones **"Ver demo"** de la landing (este script NO crea cuentas con contraseñas débiles ni superadmin):

```bash
podman exec catalogo_app node scripts/seed-demo-prod.js
```

---

## 5. Verificación pre-lanzamiento (obligatoria antes de abrir ventas)

Valida que todas las variables críticas de producción estén configuradas (sin placeholders):

```bash
podman exec catalogo_app node scripts/check-prod-env.js
```

Verifica salud de la app y base de datos:

```bash
curl -s https://tuapp.com/api/health
# Esperado: {"ok":true,"db":"connected"}
```

Checklist rápido en tu navegador:
- `https://tuapp.com` → Landing con tu precio real (`PRECIO_PLAN_MENSUAL`) y botón de soporte a tu WhatsApp.
- `https://tuapp.com/tienda/el-buen-sabor` → Tienda demo con fotos de productos JPG y logo PNG cargando, y vista previa al compartir en WhatsApp.
- `https://tuapp.com/login` → Ingresa con tu `superadmin` para abrir `/admin`.
- Con una cuenta de prueba y buzón propio, sube una foto y prueba **«¿Olvidaste tu contraseña?»**. Confirma que llega el correo, que el enlace apunta a tu dominio HTTPS y que puedes iniciar sesión con la nueva contraseña. Una respuesta genérica del formulario no confirma la entrega.
- En `/admin`, valida la activación y extensión de un negocio de prueba después de verificar el pago por tu canal autorizado.

### Producción en Heroku

- En **Settings → Config Vars**, usa `APP_URL=https://catalogo.houseoconnection.dev` y `TRUST_PROXY_FORWARDED_FOR=true` para este despliegue. El router informa el protocolo público y agrega la IP que observa al final de `X-Forwarded-For`. En una VM detrás de Caddy deja `TRUST_PROXY_FORWARDED_FOR=false`; Caddy establece `X-Real-IP`. No habilites `TRUST_CLOUDFLARE_IP` si el origen sigue siendo accesible sin pasar por Cloudflare.
- Configura `MAIL_FROM` con un remitente verificado y `RESEND_API_KEY` o `SMTP_*` según el proveedor. Verifica SPF/DKIM y elimina `ALLOW_CONSOLE_MAIL` si quedó de un despliegue anterior. `node scripts/check-prod-env.js` valida la configuración del proceso sin mostrar credenciales; la prueba de buzón confirma la entrega.

#### Migraciones en la fase de release

Conserva el método de despliegue de la app:

- **Buildpack de Node:** `Procfile` ejecuta `npm run db:deploy` en la fase de release. Prisma CLI es una dependencia de producción y permanece disponible después de podar las dependencias de desarrollo.
- **Docker construido por Heroku desde Git:** `heroku.yml` ejecuta `prisma migrate deploy` con la imagen `web`. La imagen contiene la CLI y las migraciones de ese release.
- **Heroku Container Registry:** en el pipeline existente, construye también el target `heroku-release` del mismo `Dockerfile` y commit, publícalo como `registry.heroku.com/$HEROKU_APP/release` y promueve ambas imágenes juntas con `heroku container:release web release --app "$HEROKU_APP"`.

Para recuperar un release anterior ya activo, identifica primero la app y el Heroku Postgres asociado a `DATABASE_URL`. Confirma un respaldo recuperable y revisa `prisma migrate status` en un dyno puntual del release afectado. Si hay migraciones pendientes y el historial es consistente, ejecuta `prisma migrate deploy` en ese dyno. Si la CLI no está disponible en el release activo, usa el artefacto que incluye las migraciones y la fase de release. Si hay una migración fallida o faltan columnas pese a que Prisma indica que el historial está al día, revisa los logs y el esquema antes de volver a ejecutar.

Comprueba al terminar que `prisma migrate status` ya no reporta migraciones pendientes y revisa los logs de Heroku durante las nuevas solicitudes. Si la fase de release falla, Heroku conserva el release web anterior; eso **no revierte** los cambios de esquema que ya se hayan aplicado.

#### Smoke test después de cada despliegue

Ejecuta desde el repositorio, una vez disponible el nuevo release:

```bash
npm run smoke:prod -- https://catalogo.houseoconnection.dev
```

Solo hace solicitudes `GET`. Comprueba que la demo renderice su catálogo, que sus dos API respondan con un negocio vigente y productos, y que `/tienda/tienda-inexistente-qa-prod` devuelva HTTP `404`. Si `/api/health` responde `200` pero falla cualquiera de estas rutas, el comando igualmente termina con código distinto de cero.

Antes de abrir ventas o habilitar tráfico, completa la pasada en producción:

1. En escritorio y a 375 px, prueba la búsqueda, los filtros, la persistencia del carrito al recargar y la validación del formulario en la demo. No envíes el pedido en la demo.
2. Registra una cuenta `qa-prod-` con buzón y WhatsApp controlados. Confirma `HttpOnly; Secure; SameSite=Lax`, publicación de una foto en Cloudinary con HTTP `200`, creación/edición/ocultación de producto y descarga del QR con la URL correcta. Haz un solo pedido en la tienda temporal, verifica el mensaje de WhatsApp y el cambio de estado en `/panel/pedidos`, y comprueba que el logout protege de nuevo el panel.
3. Confirma que llega el correo de recuperación y que el enlace HTTPS permite entrar con la nueva contraseña. Verifica los destinos de soporte y renovación, y que un superadmin pueda activar el plan temporal. Registra el slug y los datos de prueba para que el superadmin autorizado pueda localizarlos al limpiar.

Comprueba también la redirección completa y los encabezados:

```bash
curl -sSI 'http://catalogo.houseoconnection.dev/login?next=%2Fpanel'
# 308 y Location: https://catalogo.houseoconnection.dev/login?next=%2Fpanel
curl -sSI https://catalogo.houseoconnection.dev/login
# 200 con Strict-Transport-Security y Content-Security-Policy
```

---

## 6. Respaldos automáticos diarios (`pg_dump`)

Dale permisos de ejecución al script de respaldo y pruébalo:

```bash
chmod +x scripts/backup-db.sh
./scripts/backup-db.sh
```

Agrega un cron diario a las 3:00 AM (`crontab -e`):

```cron
0 3 * * * /ruta/completa/Catalogo/scripts/backup-db.sh >> /ruta/completa/Catalogo/backups/cron.log 2>&1
```

Los respaldos se guardan comprimidos en `backups/` y los mayores a 14 días se limpian automáticamente.

> **Recomendación de producción:** sincroniza la carpeta `backups/` hacia almacenamiento externo (por ejemplo Cloudflare R2, Backblaze B2 o AWS S3 usando `rclone sync`) para protegerte ante pérdida total de la VM.

### Cómo restaurar un respaldo

```bash
gunzip -c backups/catalogo_prod_YYYYMMDD_HHMMSS.sql.gz | podman exec -i catalogo_postgres_prod psql -U catalogo -d catalogo_prod
```

---

## 7. Actualizaciones futuras

```bash
git pull
podman-compose -f compose.prod.yaml up -d --build
podman exec catalogo_app prisma migrate deploy
```
