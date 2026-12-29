import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const BASE = (process.env.TEST_BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');
const ROOT = process.cwd();

function makePng() {
  const w = 16;
  const h = 16;
  const raw = Buffer.concat(
    Array.from({ length: h }, () => Buffer.concat([Buffer.from([0]), Buffer.alloc(w * 3, 120)]))
  );
  function crc32(buf) {
    let c = 0xffffffff;
    for (const b of buf) {
      c ^= b;
      for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
    return (c ^ 0xffffffff) >>> 0;
  }
  function chunk(tag, data) {
    const tagBuf = Buffer.from(tag, 'ascii');
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(Buffer.concat([tagBuf, data])), 0);
    return Buffer.concat([len, tagBuf, data, crc]);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

async function req(urlPath, { method = 'GET', body, cookie, headers = {}, rawBody } = {}) {
  const h = { ...headers };
  if (cookie) h['Cookie'] = cookie;
  if (body !== undefined && !rawBody) h['Content-Type'] = 'application/json';
  const res = await fetch(`${BASE}${urlPath}`, {
    method,
    headers: h,
    body: rawBody !== undefined ? rawBody : body !== undefined ? JSON.stringify(body) : undefined,
    redirect: 'manual',
  });
  const setCookie = res.headers.get('set-cookie') || '';
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {}
  return { status: res.status, json, text, setCookie, headers: res.headers };
}

function extractCookie(sc) {
  const m = sc.match(/catalogo_session=([^;]+)/);
  return m ? `catalogo_session=${m[1]}` : '';
}

test('whatsapp.js valida teléfonos Perú (prefijo 9) y móviles Argentina (549)', async () => {
  const { normalizarWhatsapp, validarTelefonoWhatsapp } = await import('../src/lib/whatsapp.js');

  assert.equal(normalizarWhatsapp('987 654 321', 'PE'), '51987654321');
  assert.equal(normalizarWhatsapp('0987654321', 'PE'), '51987654321');
  assert.equal(validarTelefonoWhatsapp('987654321', 'PE').valido, true);
  assert.equal(validarTelefonoWhatsapp('887654321', 'PE').valido, false);

  assert.equal(normalizarWhatsapp('1123456789', 'AR'), '5491123456789');
  assert.equal(normalizarWhatsapp('01123456789', 'AR'), '5491123456789');
  assert.equal(normalizarWhatsapp('541123456789', 'AR'), '5491123456789');
  assert.equal(validarTelefonoWhatsapp('1123456789', 'AR').valido, true);

  assert.equal(normalizarWhatsapp('71234567', 'BO'), '59171234567');
  assert.equal(validarTelefonoWhatsapp('71234567', 'BO').valido, true);
});

test('mail.js exige proveedor y remitente en producción aunque esté habilitada la consola', async () => {
  const { correoConfigurado, enviarCorreoRecuperacion } = await import('../src/lib/mail.js');
  const prevNodeEnv = process.env.NODE_ENV;
  const prevResend = process.env.RESEND_API_KEY;
  const prevSmtp = process.env.SMTP_HOST;
  const prevAllow = process.env.ALLOW_CONSOLE_MAIL;
  const prevFrom = process.env.MAIL_FROM;

  try {
    process.env.NODE_ENV = 'production';
    delete process.env.RESEND_API_KEY;
    delete process.env.SMTP_HOST;
    process.env.ALLOW_CONSOLE_MAIL = 'true';

    await assert.rejects(
      () =>
        enviarCorreoRecuperacion({
          to: 'test@example.local',
          nombre: 'Test',
          resetUrl: 'https://example.local/restablecer-password?token=secreto',
        }),
      (err) => err?.code === 'MAIL_NOT_CONFIGURED'
    );
    process.env.SMTP_HOST = 'smtp.example.net';
    process.env.MAIL_FROM = 'CatálogoWhatsApp <no-reply@tuapp.com>';
    assert.equal(correoConfigurado(), false);
    process.env.MAIL_FROM = 'CatálogoWhatsApp <no-reply@catalogo.houseoconnection.dev>';
    assert.equal(correoConfigurado(), true);
  } finally {
    process.env.NODE_ENV = prevNodeEnv;
    if (prevResend !== undefined) process.env.RESEND_API_KEY = prevResend;
    if (prevSmtp !== undefined) process.env.SMTP_HOST = prevSmtp;
    if (prevAllow !== undefined) process.env.ALLOW_CONSOLE_MAIL = prevAllow;
    else delete process.env.ALLOW_CONSOLE_MAIL;
    if (prevFrom !== undefined) process.env.MAIL_FROM = prevFrom;
    else delete process.env.MAIL_FROM;
    if (prevSmtp === undefined) delete process.env.SMTP_HOST;
  }
});

test('rate-limit usa la IP agregada por Heroku y no una cabecera de cliente', async (t) => {
  const { obtenerIpCliente } = await import('../src/lib/rate-limit.js');
  const headers = new Headers({
    'x-real-ip': '192.0.2.1',
    'x-forwarded-for': '198.51.100.1, 2001:db8::2',
  });
  const prevForwarded = process.env.TRUST_PROXY_FORWARDED_FOR;
  const prevCloudflare = process.env.TRUST_CLOUDFLARE_IP;
  t.after(() => {
    if (prevForwarded === undefined) delete process.env.TRUST_PROXY_FORWARDED_FOR;
    else process.env.TRUST_PROXY_FORWARDED_FOR = prevForwarded;
    if (prevCloudflare === undefined) delete process.env.TRUST_CLOUDFLARE_IP;
    else process.env.TRUST_CLOUDFLARE_IP = prevCloudflare;
  });
  delete process.env.TRUST_CLOUDFLARE_IP;
  process.env.TRUST_PROXY_FORWARDED_FOR = 'true';
  assert.equal(obtenerIpCliente({ headers }), '2001:db8::2');
  headers.delete('x-forwarded-for');
  assert.equal(obtenerIpCliente({ headers }), 'local');
  process.env.TRUST_PROXY_FORWARDED_FOR = 'false';
  assert.equal(obtenerIpCliente({ headers }), '192.0.2.1');
});

test('Build standalone incluye bcryptjs y no congela env de producción', () => {
  const standaloneDir = path.join(ROOT, '.next', 'standalone');
  if (!fs.existsSync(standaloneDir)) {
    return; // Solo aplica tras `npm run build`
  }

  assert.equal(
    fs.existsSync(path.join(standaloneDir, 'node_modules', 'bcryptjs')),
    true,
    'bcryptjs debe existir en .next/standalone/node_modules'
  );

  const olvideRoute = path.join(ROOT, '.next', 'server', 'app', 'api', 'auth', 'olvide-password', 'route.js');
  if (fs.existsSync(olvideRoute)) {
    const content = fs.readFileSync(olvideRoute, 'utf8');
    assert.equal(
      content.includes('("http://localhost:3000" || 0)'),
      false,
      'APP_URL no debe quedar congelada a localhost:3000 en build'
    );
  }

  const panelPage = path.join(ROOT, '.next', 'server', 'app', 'panel', 'page.js');
  if (fs.existsSync(panelPage)) {
    const content = fs.readFileSync(panelPage, 'utf8');
    assert.equal(
      content.includes('"51999999999" || 0'),
      false,
      'SOPORTE_WHATSAPP no debe quedar congelado a 51999999999 en build'
    );
  }
});

test('Suite E2E contra servidor local (seguridad, multi-tenant, concurrencia, 404, paginación y limpieza)', async (t) => {
  let health;
  try {
    health = await req('/api/health');
  } catch {
    t.skip(`Servidor no disponible en ${BASE}; inicia la app para ejecutar la suite E2E.`);
    return;
  }

  assert.equal(health.status, 200);
  assert.equal(health.json?.ok, true);
  assert.equal(health.json?.db, 'connected');
  assert.equal(health.headers.get('x-powered-by'), null, 'x-powered-by debe estar deshabilitado');

  const ts = Date.now().toString().slice(-6);
  const slugA = `test-reg-a-${ts}`;
  const slugB = `test-reg-b-${ts}`;
  const emailA = `test-reg-a-${ts}@example.local`;
  const emailB = `test-reg-b-${ts}@example.local`;

  const { PrismaClient } = await import('@prisma/client');
  const prisma = new PrismaClient();

  t.after(async () => {
    await prisma.negocio.deleteMany({ where: { slug: { in: [slugA, slugB] } } }).catch(() => {});
    await prisma.$disconnect();
  });

  // 1. Landing, legales, 404 real y Open Graph PNG
  const landing = await req('/');
  assert.equal(landing.status, 200);
  assert.match(landing.text, /\/terminos/);
  assert.match(landing.text, /\/privacidad/);
  assert.match(landing.text, /Resto de Latinoamérica/);

  await t.test('Landing publica Open Graph, favicon, robots, sitemap y headers base', async () => {
    const ogImage = landing.text.match(/property="og:image" content="([^"]+)"/)?.[1];
    assert.ok(ogImage, 'La landing debe publicar og:image');
    const ogUrl = new URL(ogImage);
    const image = await fetch(new URL(ogUrl.pathname + ogUrl.search, BASE));
    assert.equal(image.status, 200);
    assert.equal(image.headers.get('content-type'), 'image/png');
    assert.deepEqual(Buffer.from(await image.arrayBuffer()).subarray(0, 8), makePng().subarray(0, 8));
    assert.equal((await req('/icon.svg')).status, 200);
    assert.equal((await req('/favicon.ico')).status, 200);

    const robots = await req('/robots.txt');
    assert.equal(robots.status, 200);
    assert.match(robots.text, /^Allow: \/$/m);
    assert.match(robots.text, /^Sitemap: https?:\/\/.+\/sitemap\.xml$/m);
    for (const privado of ['/panel', '/admin', '/api']) {
      assert.ok(robots.text.split(/\r?\n/).includes(`Disallow: ${privado}`));
    }

    const sitemap = await req('/sitemap.xml');
    assert.equal(sitemap.status, 200);
    const rutas = Array.from(sitemap.text.matchAll(/<loc>([^<]+)<\/loc>/g), ([, url]) => new URL(url).pathname);
    assert.deepEqual(new Set(rutas), new Set(['/', '/terminos', '/privacidad', '/tienda/el-buen-sabor']));

    for (const respuesta of [landing, health, robots, sitemap]) {
      assert.equal(respuesta.headers.get('x-content-type-options'), 'nosniff');
      assert.equal(respuesta.headers.get('x-frame-options'), 'SAMEORIGIN');
      assert.equal(respuesta.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
      assert.equal(respuesta.headers.get('permissions-policy'), 'camera=(), microphone=(), geolocation=()');
    }
  });

  assert.equal((await req('/terminos')).status, 200);
  assert.equal((await req('/privacidad')).status, 200);

  const missing = await req('/tienda/no-existe-test-404');
  assert.equal(missing.status, 404, 'Tienda inexistente debe responder HTTP 404 real');

  const demoStore = await req('/tienda/el-buen-sabor');
  assert.equal(demoStore.status, 200);
  const ogImg = demoStore.text.match(/property="og:image" content="([^"]+)"/)?.[1] || '';
  assert.match(ogImg, /^https?:\/\/.+\.png$/, `og:image debe ser URL absoluta PNG, recibido: ${ogImg}`);
  assert.match(demoStore.text, /href="\/\?ref=tienda"/, 'Footer de tienda pública debe enlazar a /?ref=tienda');

  // 1b. Honeypot y validación estricta de WhatsApp en /api/auth/registro
  const regHoneypot = await req('/api/auth/registro', {
    method: 'POST',
    headers: { 'x-real-ip': `10.10.0.${Number(ts) % 200 + 1}` },
    body: {
      nombreUsuario: 'Bot',
      email: `bot-${ts}@example.local`,
      password: 'PasswordA1!',
      nombreNegocio: 'Bot Biz',
      slug: `bot-${ts}`,
      whatsapp: '987654321',
      website: 'https://spam.invalid',
    },
  });
  assert.equal(regHoneypot.status, 400, 'Registro debe rechazar honeypot lleno');

  const regBadPePhone = await req('/api/auth/registro', {
    method: 'POST',
    headers: { 'x-real-ip': `10.10.0.${(Number(ts) + 1) % 200 + 1}` },
    body: {
      nombreUsuario: 'Bad Phone',
      email: `badtel-${ts}@example.local`,
      password: 'PasswordA1!',
      nombreNegocio: 'Bad Tel Biz',
      slug: `badtel-${ts}`,
      moneda: 'PEN',
      whatsapp: '887654321',
    },
  });
  assert.equal(regBadPePhone.status, 400, 'Número PE de 9 dígitos sin 9 inicial debe ser rechazado');

  // 2. Registro de Tenant A y Tenant B (usando X-Real-IP distintas para no compartir bucket)
  const regA = await req('/api/auth/registro', {
    method: 'POST',
    headers: { 'x-real-ip': `10.10.1.${Number(ts) % 200 + 1}` },
    body: {
      nombreUsuario: 'Owner A',
      email: emailA,
      password: 'PasswordA1!',
      nombreNegocio: 'Test Negocio A',
      slug: slugA,
      whatsapp: '911222333',
    },
  });
  assert.equal(regA.status, 201);
  const cookieA = extractCookie(regA.setCookie);
  assert.ok(cookieA);

  const regB = await req('/api/auth/registro', {
    method: 'POST',
    headers: { 'x-real-ip': `10.10.2.${Number(ts) % 200 + 1}` },
    body: {
      nombreUsuario: 'Owner B',
      email: emailB,
      password: 'PasswordB1!',
      nombreNegocio: 'Test Negocio B',
      slug: slugB,
      whatsapp: '944555666',
    },
  });
  assert.equal(regB.status, 201);
  const cookieB = extractCookie(regB.setCookie);

  // 3. Rechazo de URLs javascript: y esquemas no autorizados
  const badLogo = await req('/api/privado/negocio', {
    method: 'PATCH',
    cookie: cookieA,
    body: { logoUrl: 'javascript:alert(1)' },
  });
  assert.equal(badLogo.status, 400);

  const badFoto = await req('/api/privado/productos', {
    method: 'POST',
    cookie: cookieA,
    body: { nombre: 'Malo', precio: '10.00', fotoUrl: 'javascript:alert(1)' },
  });
  assert.equal(badFoto.status, 400);

  // 4. Subida real + borrado automático de imagen huérfana + defensa contra IDOR cross-tenant
  const form = new FormData();
  form.append('file', new Blob([makePng()], { type: 'image/png' }), 'test.png');
  const upRes = await req('/api/privado/upload', { method: 'POST', cookie: cookieA, rawBody: form });
  assert.equal(upRes.status, 201);
  assert.equal((await req(upRes.json.url)).status, 200);

  // Tenant B NO puede referenciar ni eliminar imagen de Tenant A (IDOR bloqueado)
  const idorProd = await req('/api/privado/productos', {
    method: 'POST',
    cookie: cookieB,
    body: {
      nombre: 'Intento IDOR',
      precio: '10.00',
      fotoUrl: upRes.json.url,
      fotoPublicId: upRes.json.publicId,
    },
  });
  assert.equal(idorProd.status, 400, 'Debe rechazar fotoUrl/fotoPublicId de otro negocio');

  const idorLogo = await req('/api/privado/negocio', {
    method: 'PATCH',
    cookie: cookieB,
    body: { logoUrl: upRes.json.url, logoPublicId: upRes.json.publicId },
  });
  assert.equal(idorLogo.status, 400, 'Debe rechazar logoUrl/logoPublicId de otro negocio');

  const idorDelUpload = await req('/api/privado/upload', {
    method: 'DELETE',
    cookie: cookieB,
    body: { publicId: upRes.json.publicId },
  });
  assert.equal(idorDelUpload.status, 400, 'DELETE /api/privado/upload debe rechazar publicId ajeno');
  assert.equal((await req(upRes.json.url)).status, 200, 'Imagen de Tenant A debe permanecer intacta');

  // Limpieza explícita de imagen temporal propia sin guardar
  const formTemp = new FormData();
  formTemp.append('file', new Blob([makePng()], { type: 'image/png' }), 'temp.png');
  const upTemp = await req('/api/privado/upload', { method: 'POST', cookie: cookieA, rawBody: formTemp });
  assert.equal(upTemp.status, 201);
  assert.equal(
    (await req('/api/privado/upload', { method: 'DELETE', cookie: cookieA, body: { publicId: upTemp.json.publicId } })).status,
    200
  );
  assert.equal((await req(upTemp.json.url)).status, 404, 'Imagen temporal descartada debe borrarse');

  const prodTemp = await req('/api/privado/productos', {
    method: 'POST',
    cookie: cookieA,
    body: {
      nombre: 'Prod Con Foto',
      precio: '12.50',
      fotoUrl: upRes.json.url,
      fotoPublicId: upRes.json.publicId,
    },
  });
  assert.equal(prodTemp.status, 201);
  assert.equal((await req(`/api/privado/productos/${prodTemp.json.producto.id}`, { method: 'DELETE', cookie: cookieA })).status, 200);
  assert.equal((await req(upRes.json.url)).status, 404, 'La imagen local huérfana debe borrarse al eliminar el producto');

  // 4b. Categorías duplicadas (409) y moneda no soportada (400)
  const catA1 = await req('/api/privado/categorias', { method: 'POST', cookie: cookieA, body: { nombre: 'Postres' } });
  assert.equal(catA1.status, 201);
  const catADup = await req('/api/privado/categorias', { method: 'POST', cookie: cookieA, body: { nombre: 'postres' } });
  assert.equal(catADup.status, 409, 'Debe rechazar categorías duplicadas (case-insensitive)');

  const badMoneda = await req('/api/privado/negocio', {
    method: 'PATCH',
    cookie: cookieA,
    body: { moneda: 'XXX', simboloMoneda: 'Q', pais: 'ZZ' },
  });
  assert.equal(badMoneda.status, 400, 'Debe rechazar moneda no soportada');

  // 5. IDOR multi-tenant + manipulación de precios + 5 pedidos concurrentes + snapshot + paginación
  const prodA = await req('/api/privado/productos', {
    method: 'POST',
    cookie: cookieA,
    body: { nombre: 'Prod Original', precio: '20.00', activo: true },
  });
  assert.equal(prodA.status, 201);

  await t.test('Crear y editar rechazan precio cero y aceptan un céntimo', async () => {
    const crear = await req('/api/privado/productos', {
      method: 'POST',
      cookie: cookieA,
      body: { nombre: 'Precio cero', precio: 0 },
    });
    assert.equal(crear.status, 400);
    assert.match(crear.json.errores.precio, /precio mayor a 0/);

    const productoUrl = `/api/privado/productos/${prodA.json.producto.id}`;
    const editar = await req(productoUrl, {
      method: 'PATCH',
      cookie: cookieA,
      body: { precio: '0.00' },
    });
    assert.equal(editar.status, 400);
    assert.match(editar.json.errores.precio, /precio mayor a 0/);
    assert.equal((await req(productoUrl, { cookie: cookieA })).json.producto.precio, '20.00');

    const minimo = await req('/api/privado/productos', {
      method: 'POST',
      cookie: cookieA,
      body: { nombre: 'Precio mínimo', precio: '0,01' },
    });
    assert.equal(minimo.status, 201);
    assert.equal(minimo.json.producto.precio, '0.01');
  });

  assert.equal((await req(`/api/privado/productos/${prodA.json.producto.id}`, { cookie: cookieB })).status, 404);
  assert.equal((await req('/api/admin/negocios', { cookie: cookieB })).status, 403);

  const tamperOrd = await req(`/api/publico/${slugA}/pedidos`, {
    method: 'POST',
    headers: { 'x-real-ip': '10.20.1.1' },
    body: {
      clienteNombre: 'Tamper',
      clienteTelefono: '987654321',
      precio: 0.01,
      items: [{ productoId: prodA.json.producto.id, cantidad: 2, precio: 0.01 }],
    },
  });
  assert.equal(tamperOrd.status, 201);
  assert.equal(tamperOrd.json.pedido.total, '40.00');

  const conc = await Promise.all(
    Array.from({ length: 5 }, (_, i) =>
      req(`/api/publico/${slugA}/pedidos`, {
        method: 'POST',
        headers: { 'x-real-ip': '10.20.1.2' },
        body: {
          clienteNombre: `Conc ${i}`,
          clienteTelefono: `98765432${i}`,
          items: [{ productoId: prodA.json.producto.id, cantidad: 1 }],
        },
      })
    )
  );
  assert.equal(conc.every((r) => r.status === 201), true);
  assert.equal(new Set(conc.map((r) => r.json.pedido.codigo)).size, 5);

  // Paginación de pedidos (take=2 + cursor)
  const page1 = await req('/api/privado/pedidos?take=2', { cookie: cookieA });
  assert.equal(page1.status, 200);
  assert.equal(page1.json.pedidos.length, 2);
  assert.equal(page1.json.hasMore, true);
  assert.ok(page1.json.nextCursor);
  const page2 = await req(`/api/privado/pedidos?take=2&cursor=${page1.json.nextCursor}`, { cookie: cookieA });
  assert.equal(page2.status, 200);
  assert.equal(page2.json.pedidos.length, 2);
  assert.notEqual(page1.json.pedidos[0].id, page2.json.pedidos[0].id);

  // 6. Normalización multi-país (Chile -> +56, no +51)
  const patchCl = await req('/api/privado/negocio', {
    method: 'PATCH',
    cookie: cookieB,
    body: { moneda: 'CLP', simboloMoneda: '$', pais: 'CL', whatsapp: '912345678' },
  });
  assert.equal(patchCl.status, 200);
  assert.equal(patchCl.json.negocio.whatsapp, '56912345678');

  const prodB = await req('/api/privado/productos', {
    method: 'POST',
    cookie: cookieB,
    body: { nombre: 'Prod CL', precio: '5000', activo: true },
  });
  const ordCl = await req(`/api/publico/${slugB}/pedidos`, {
    method: 'POST',
    headers: { 'x-real-ip': '10.20.2.1' },
    body: {
      clienteNombre: 'Cliente Chile',
      clienteTelefono: '987654321',
      items: [{ productoId: prodB.json.producto.id, cantidad: 1 }],
    },
  });
  assert.equal(ordCl.status, 201);
  assert.equal(ordCl.json.pedido.clienteTelefono, '56987654321');

  // 7b. Revocación de sesión JWT anterior tras restablecer contraseña
  const cryptoMod = await import('node:crypto');
  const userA = await prisma.usuario.findUnique({ where: { email: emailA }, select: { id: true } });
  const rawToken = cryptoMod.randomBytes(32).toString('hex');
  const tokenHash = cryptoMod.createHash('sha256').update(rawToken).digest('hex');
  // Espera breve para que passwordChangedAt supere el `iat` (en segundos) del JWT emitido en registro
  await new Promise((r) => setTimeout(r, 1200));
  await prisma.tokenRecuperacion.create({
    data: { usuarioId: userA.id, tokenHash, expiraEn: new Date(Date.now() + 3600_000) },
  });
  const resetOk = await req('/api/auth/restablecer-password', {
    method: 'POST',
    headers: { 'x-real-ip': `10.40.1.${Number(ts) % 200 + 1}` },
    body: { token: rawToken, password: 'NewPasswordA1!' },
  });
  assert.equal(resetOk.status, 200);
  const oldMe = await req('/api/auth/me', { cookie: cookieA });
  assert.equal(oldMe.status, 401, 'El JWT emitido antes de restablecer contraseña debe invalidarse');

  const reloginA = await req('/api/auth/login', {
    method: 'POST',
    headers: { 'x-real-ip': `10.40.2.${Number(ts) % 200 + 1}` },
    body: { email: emailA, password: 'NewPasswordA1!' },
  });
  assert.equal(reloginA.status, 200);
  const cookieANew = extractCookie(reloginA.setCookie);
  assert.equal((await req('/api/auth/me', { cookie: cookieANew })).status, 200);

  // 7b-2. Cambio de contraseña autenticado renueva cookie y revoca JWT anterior
  const badChange = await req('/api/auth/cambiar-password', {
    method: 'POST',
    cookie: cookieANew,
    body: { passwordActual: 'Incorrecta1!', passwordNueva: 'ChangedPassA2!' },
  });
  assert.equal(badChange.status, 400);

  await new Promise((r) => setTimeout(r, 1200));
  const okChange = await req('/api/auth/cambiar-password', {
    method: 'POST',
    cookie: cookieANew,
    body: { passwordActual: 'NewPasswordA1!', passwordNueva: 'ChangedPassA2!' },
  });
  assert.equal(okChange.status, 200);
  const cookieAChanged = extractCookie(okChange.setCookie);
  assert.ok(cookieAChanged);
  assert.equal((await req('/api/auth/me', { cookie: cookieAChanged })).status, 200, 'Nueva cookie tras cambio de contraseña debe funcionar');
  assert.equal((await req('/api/auth/me', { cookie: cookieANew })).status, 401, 'Cookie anterior debe revocarse tras cambio de contraseña');

  // Protección CSRF básica en logout
  const crossLogout = await req('/api/auth/logout', {
    method: 'POST',
    cookie: cookieAChanged,
    headers: { 'sec-fetch-site': 'cross-site' },
  });
  assert.equal(crossLogout.status, 403, 'POST /api/auth/logout debe rechazar sec-fetch-site cross-site');

  // 7c. Negocio pausado bloquea nuevas subidas, productos y categorías; admin no degrada plan activo a prueba
  const adminLogin = await req('/api/auth/login', {
    method: 'POST',
    headers: { 'x-real-ip': `10.40.3.${Number(ts) % 200 + 1}` },
    body: { email: 'admin@catalogowhatsapp.local', password: 'Admin123!' },
  });
  assert.equal(adminLogin.status, 200);
  const adminCookie = extractCookie(adminLogin.setCookie);

  await t.test('Login y registro redirigen según la sesión válida', async () => {
    for (const ruta of ['/login', '/registro']) {
      assert.equal((await req(ruta)).status, 200);
      assert.equal((await req(ruta, { cookie: cookieANew })).status, 200, 'La sesión revocada no debe redirigir');
      for (const [cookie, destino] of [[cookieAChanged, '/panel'], [adminCookie, '/admin']]) {
        const respuesta = await req(ruta, { cookie });
        assert.equal(respuesta.status, 307);
        assert.equal(new URL(respuesta.headers.get('location'), BASE).pathname, destino);
      }
    }

    const homeDueno = await req('/', { cookie: cookieAChanged });
    const homeAdmin = await req('/', { cookie: adminCookie });
    assert.match(homeDueno.text, /Ir a mi panel/);
    assert.match(homeAdmin.text, /Panel Admin/);
  });

  const pauseRes = await req(`/api/admin/negocios/${regA.json.negocio.id}`, {
    method: 'PATCH',
    cookie: adminCookie,
    body: { accion: 'pausar' },
  });
  assert.equal(pauseRes.status, 200);

  const prodWhilePaused = await req('/api/privado/productos', {
    method: 'POST',
    cookie: cookieAChanged,
    body: { nombre: 'Bloqueado', precio: '10.00' },
  });
  assert.equal(prodWhilePaused.status, 403, 'Negocio pausado no debe crear productos nuevos');

  const catWhilePaused = await req('/api/privado/categorias', {
    method: 'POST',
    cookie: cookieAChanged,
    body: { nombre: 'Cat Bloqueada' },
  });
  assert.equal(catWhilePaused.status, 403, 'Negocio pausado no debe crear categorías nuevas');

  const formPaused = new FormData();
  formPaused.append('file', new Blob([makePng()], { type: 'image/png' }), 'paused.png');
  const upWhilePaused = await req('/api/privado/upload', {
    method: 'POST',
    cookie: cookieAChanged,
    rawBody: formPaused,
  });
  assert.equal(upWhilePaused.status, 403, 'Negocio pausado no debe subir imágenes');

  const actRes = await req(`/api/admin/negocios/${regA.json.negocio.id}`, {
    method: 'PATCH',
    cookie: adminCookie,
    body: { accion: 'activar_30_dias' },
  });
  assert.equal(actRes.status, 200);

  const downgradeRes = await req(`/api/admin/negocios/${regA.json.negocio.id}`, {
    method: 'PATCH',
    cookie: adminCookie,
    body: { accion: 'extender_prueba_7_dias' },
  });
  assert.equal(downgradeRes.status, 409, 'Admin no debe degradar accidentalmente un plan activo a prueba');

  // 7. Rate limit en login + anti-spoofing X-Forwarded-For en pedidos
  const loginIp = `10.30.1.${Number(ts) % 200 + 1}`;
  let hit429Login = false;
  for (let i = 0; i < 12; i++) {
    const r = await req('/api/auth/login', {
      method: 'POST',
      headers: { 'x-real-ip': loginIp },
      body: { email: emailB, password: 'WrongPassword!' },
    });
    if (r.status === 429) {
      hit429Login = true;
      break;
    }
  }
  assert.equal(hit429Login, true, 'POST /api/auth/login debe activar rate limit 429');

  // Anti-spoofing X-Forwarded-For sin X-Real-IP: todas caen en bucket 'local'
  const spoofStatuses = [];
  for (let i = 0; i < 21; i++) {
    const r = await req(`/api/publico/${slugB}/pedidos`, {
      method: 'POST',
      headers: { 'x-forwarded-for': `198.51.100.${i + 1}` },
      body: {
        clienteNombre: `Spoof ${i}`,
        clienteTelefono: '987654321',
        items: [{ productoId: prodB.json.producto.id, cantidad: 1 }],
      },
    });
    spoofStatuses.push(r.status);
  }
  assert.equal(spoofStatuses.includes(429), true, 'Falsificar X-Forwarded-For no debe evadir el rate limit');

  await t.test('Solo superadmin con confirmación elimina un negocio y sus imágenes', async () => {
    const id = regA.json.negocio.id;
    const borrar = `/api/admin/negocios/${id}`;
    const body = { slug: slugA };
    assert.equal((await req(borrar, { method: 'DELETE', body })).status, 401);
    assert.equal((await req(borrar, { method: 'DELETE', cookie: cookieAChanged, body })).status, 403);
    assert.equal((await req(borrar, { method: 'DELETE', cookie: adminCookie, body: { slug: slugB } })).status, 400);

    const demo = await prisma.negocio.findUniqueOrThrow({ where: { slug: 'el-buen-sabor' } });
    const protegerDemo = await req(`/api/admin/negocios/${demo.id}`, {
      method: 'DELETE',
      cookie: adminCookie,
    });
    assert.equal(protegerDemo.status, 400);
    assert.match(protegerDemo.json.error, /el-buen-sabor/);
    assert.equal((await req('/tienda/el-buen-sabor')).status, 200);

    const imagenes = [];
    for (const tipo of ['productos', 'logos']) {
      const imagen = new FormData();
      imagen.append('file', new Blob([makePng()], { type: 'image/png' }), 'borrado.png');
      imagen.append('tipo', tipo);
      const subida = await req('/api/privado/upload', { method: 'POST', cookie: cookieAChanged, rawBody: imagen });
      assert.equal(subida.status, 201);
      assert.equal((await req(subida.json.url)).status, 200);
      imagenes.push(subida.json);
    }
    const [foto, logo] = imagenes;
    const actualizarFoto = await req(`/api/privado/productos/${prodA.json.producto.id}`, {
      method: 'PATCH',
      cookie: cookieAChanged,
      body: { fotoUrl: foto.url, fotoPublicId: foto.publicId },
    });
    assert.equal(actualizarFoto.status, 200);
    const actualizarLogo = await req('/api/privado/negocio', {
      method: 'PATCH',
      cookie: cookieAChanged,
      body: { logoUrl: logo.url, logoPublicId: logo.publicId },
    });
    assert.equal(actualizarLogo.status, 200);

    const antes = await req('/api/admin/negocios', { cookie: adminCookie });
    const borrado = await req(borrar, { method: 'DELETE', cookie: adminCookie, body });
    assert.equal(borrado.status, 200);
    assert.deepEqual(borrado.json.metricas, {
      ...antes.json.metricas,
      total: antes.json.metricas.total - 1,
      activos: antes.json.metricas.activos - 1,
    });
    assert.equal(await prisma.negocio.findUnique({ where: { id } }), null);
    for (const modelo of [prisma.usuario, prisma.categoria, prisma.producto, prisma.pedido]) {
      assert.equal(await modelo.count({ where: { negocioId: id } }), 0);
    }
    assert.equal((await req('/api/auth/me', { cookie: cookieAChanged })).status, 401);
    assert.equal((await req(`/tienda/${slugA}`)).status, 404);
    assert.equal((await req(`/tienda/${slugB}`)).status, 200);
    assert.equal((await req(borrar, { method: 'DELETE', cookie: adminCookie, body })).status, 404);

    for (const { url } of imagenes) {
      // La limpieza best-effort ocurre tras responder al panel.
      let respuesta = await req(url);
      const limite = Date.now() + 3000;
      while (respuesta.status === 200 && Date.now() < limite) {
        await new Promise((resolve) => setTimeout(resolve, 50));
        respuesta = await req(url);
      }
      assert.equal(respuesta.status, 404);
    }
  });
});
