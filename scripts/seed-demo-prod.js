#!/usr/bin/env node
/**
 * Carga únicamente la tienda demo pública `/tienda/el-buen-sabor` en producción
 * SIN crear cuentas superadmin ni contraseñas débiles conocidas.
 *
 * Uso:
 *   DEMO_WHATSAPP="519XXXXXXXX" node scripts/seed-demo-prod.js
 */
const crypto = require('crypto');
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const whatsappDemo =
    String(process.env.DEMO_WHATSAPP || process.env.SOPORTE_WHATSAPP || '51999888777').replace(
      /\D/g,
      ''
    ) || '51999888777';

  // Vigencia amplia (10 años) para que la tienda demo de la landing no venza automáticamente
  const venceDemo = new Date(Date.now() + 3650 * 24 * 60 * 60 * 1000);

  const negocio = await prisma.negocio.upsert({
    where: { slug: 'el-buen-sabor' },
    update: {
      logoUrl: '/demo/logo-buen-sabor.png',
      plan: 'activo',
      suscripcionTerminaEn: venceDemo,
      activo: true,
    },
    create: {
      nombre: 'Pollería El Buen Sabor',
      slug: 'el-buen-sabor',
      whatsapp: whatsappDemo,
      logoUrl: '/demo/logo-buen-sabor.png',
      descripcionCorta: 'Pollo a la brasa al carbón, parrillas y delivery rápido en Lima.',
      metodosPagoTexto: 'Yape, Plin y efectivo',
      moneda: 'PEN',
      simboloMoneda: 'S/',
      pais: 'PE',
      plan: 'activo',
      pruebaTerminaEn: venceDemo,
      suscripcionTerminaEn: venceDemo,
      activo: true,
      ultimoNumeroPedido: 0,
    },
  });

  // Usuario propietario con contraseña aleatoria criptográfica (no utilizable por terceros)
  const passwordAleatoria = crypto.randomBytes(24).toString('hex');
  const passwordHash = await bcrypt.hash(passwordAleatoria, 12);

  await prisma.usuario.upsert({
    where: { email: 'demo-interno@catalogowhatsapp.local' },
    update: { negocioId: negocio.id },
    create: {
      negocioId: negocio.id,
      nombre: 'Tienda Demo',
      email: 'demo-interno@catalogowhatsapp.local',
      passwordHash,
      rol: 'dueno',
    },
  });

  const categoriasData = [
    { nombre: 'Pollos a la Brasa', orden: 1 },
    { nombre: 'Parrillas y Broaster', orden: 2 },
    { nombre: 'Bebidas y Extras', orden: 3 },
  ];

  const categoriasMap = {};
  for (const cat of categoriasData) {
    let existente = await prisma.categoria.findFirst({
      where: { negocioId: negocio.id, nombre: cat.nombre },
    });
    if (!existente) {
      existente = await prisma.categoria.create({
        data: { negocioId: negocio.id, nombre: cat.nombre, orden: cat.orden },
      });
    }
    categoriasMap[cat.nombre] = existente;
  }

  const productosData = [
    {
      categoria: 'Pollos a la Brasa',
      nombre: '1 Pollo a la Brasa Familiar',
      descripcion: 'Incluye papas fritas familiares, ensalada clásica y cremas de la casa.',
      precio: '64.90',
      orden: 1,
    },
    {
      categoria: 'Pollos a la Brasa',
      nombre: '1/2 Pollo a la Brasa',
      descripcion: 'Con papas fritas, ensalada fresca y ají pollero.',
      precio: '35.00',
      orden: 2,
    },
    {
      categoria: 'Pollos a la Brasa',
      nombre: '1/4 Pollo a la Brasa (Pecho o Pierna)',
      descripcion: 'Porción personal con papas fritas y ensalada.',
      precio: '18.50',
      orden: 3,
    },
    {
      categoria: 'Pollos a la Brasa',
      nombre: 'Combo Dúo Brasa',
      descripcion: '1/2 pollo + papas + ensalada + 2 vasos de chicha morada.',
      precio: '42.00',
      orden: 4,
    },
    {
      categoria: 'Parrillas y Broaster',
      nombre: 'Pollo Broaster Personal',
      descripcion: '2 piezas crocantes con papas fritas y cremas.',
      precio: '17.00',
      orden: 5,
    },
    {
      categoria: 'Parrillas y Broaster',
      nombre: 'Alitas BBQ (8 unidades)',
      descripcion: 'Bañadas en salsa BBQ artesanal con papas doradas.',
      precio: '26.00',
      orden: 6,
    },
    {
      categoria: 'Parrillas y Broaster',
      nombre: 'Churrasco a la Parrilla',
      descripcion: 'Corte jugoso con papas fritas, ensalada y chimichurri.',
      precio: '29.50',
      orden: 7,
    },
    {
      categoria: 'Bebidas y Extras',
      nombre: 'Inca Kola 1.5L',
      descripcion: 'Helada o sin helar.',
      precio: '9.50',
      orden: 8,
    },
    {
      categoria: 'Bebidas y Extras',
      nombre: 'Jarra de Chicha Morada 1L',
      descripcion: 'Preparada en casa con maíz morado, piña y canela.',
      precio: '12.00',
      orden: 9,
    },
    {
      categoria: 'Bebidas y Extras',
      nombre: 'Porción Extra de Papas Fritas',
      descripcion: 'Papas amarillas crocantes tamaño mediano.',
      precio: '10.00',
      orden: 10,
    },
  ];

  const fotoPorProducto = {
    '1 Pollo a la Brasa Familiar': '/demo/pollo-brasa.jpg',
    '1/2 Pollo a la Brasa': '/demo/pollo-brasa.jpg',
    '1/4 Pollo a la Brasa (Pecho o Pierna)': '/demo/cuarto-pollo.jpg',
    'Combo Dúo Brasa': '/demo/cuarto-pollo.jpg',
    'Pollo Broaster Personal': '/demo/broaster-alitas.jpg',
    'Alitas BBQ (8 unidades)': '/demo/broaster-alitas.jpg',
    'Churrasco a la Parrilla': '/demo/parrilla.jpg',
    'Inca Kola 1.5L': '/demo/bebidas.jpg',
    'Jarra de Chicha Morada 1L': '/demo/bebidas.jpg',
    'Porción Extra de Papas Fritas': '/demo/papas-fritas.jpg',
  };

  for (const prod of productosData) {
    const fotoDemo = fotoPorProducto[prod.nombre] || '/demo/pollo-brasa.jpg';
    const existente = await prisma.producto.findFirst({
      where: { negocioId: negocio.id, nombre: prod.nombre },
    });

    if (!existente) {
      await prisma.producto.create({
        data: {
          negocioId: negocio.id,
          categoriaId: categoriasMap[prod.categoria].id,
          nombre: prod.nombre,
          descripcion: prod.descripcion,
          precio: prod.precio,
          fotoUrl: fotoDemo,
          activo: true,
          orden: prod.orden,
        },
      });
    } else if (!existente.fotoUrl || existente.fotoUrl.startsWith('/demo/')) {
      await prisma.producto.update({
        where: { id: existente.id },
        data: { fotoUrl: fotoDemo },
      });
    }
  }

  console.log('Tienda demo pública lista en /tienda/el-buen-sabor (sin cuentas con claves débiles).');
}

main()
  .catch((err) => {
    console.error('Error creando tienda demo:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
