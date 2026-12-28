const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const DIAS_PRUEBA_GRATIS = 14;
const MS_POR_DIA = 24 * 60 * 60 * 1000;

async function main() {
  const ahora = new Date();
  const pruebaTerminaEn = new Date(ahora.getTime() + DIAS_PRUEBA_GRATIS * MS_POR_DIA);

  const adminPasswordHash = await bcrypt.hash('Admin123!', 10);
  const demoPasswordHash = await bcrypt.hash('Demo123!', 10);

  // 1. Superadmin
  await prisma.usuario.upsert({
    where: { email: 'admin@catalogowhatsapp.local' },
    update: {},
    create: {
      nombre: 'Administrador General',
      email: 'admin@catalogowhatsapp.local',
      passwordHash: adminPasswordHash,
      rol: 'superadmin',
      negocioId: null,
    },
  });

  // 2. Negocio demo
  const negocio = await prisma.negocio.upsert({
    where: { slug: 'el-buen-sabor' },
    update: {
      logoUrl: '/demo/logo-buen-sabor.png',
    },
    create: {
      nombre: 'Pollería El Buen Sabor',
      slug: 'el-buen-sabor',
      whatsapp: '51999888777',
      logoUrl: '/demo/logo-buen-sabor.png',
      descripcionCorta: 'Pollo a la brasa al carbón, parrillas y delivery rápido en Lima.',
      metodosPagoTexto: 'Yape, Plin y efectivo',
      moneda: 'PEN',
      simboloMoneda: 'S/',
      pais: 'PE',
      plan: 'prueba',
      pruebaTerminaEn,
      activo: true,
      ultimoNumeroPedido: 2,
    },
  });

  // 3. Dueño del negocio demo
  await prisma.usuario.upsert({
    where: { email: 'demo@elbuensabor.pe' },
    update: {},
    create: {
      negocioId: negocio.id,
      nombre: 'Carlos Mendoza',
      email: 'demo@elbuensabor.pe',
      passwordHash: demoPasswordHash,
      rol: 'dueno',
    },
  });

  // 4. Categorías (idempotente por negocioId + nombre)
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
        data: {
          negocioId: negocio.id,
          nombre: cat.nombre,
          orden: cat.orden,
        },
      });
    }

    categoriasMap[cat.nombre] = existente;
  }

  // 5. 10 Productos realistas en soles (idempotente por negocioId + nombre)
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

  const productosMap = {};
  for (const prod of productosData) {
    const fotoDemo = fotoPorProducto[prod.nombre] || '/demo/pollo-brasa.jpg';
    let existente = await prisma.producto.findFirst({
      where: { negocioId: negocio.id, nombre: prod.nombre },
    });

    if (!existente) {
      existente = await prisma.producto.create({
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
    } else if (
      !existente.fotoUrl ||
      existente.fotoUrl.startsWith('/demo/')
    ) {
      existente = await prisma.producto.update({
        where: { id: existente.id },
        data: { fotoUrl: fotoDemo },
      });
    }

    productosMap[prod.nombre] = existente;
  }

  // 6. Pedidos demo (idempotentes por clave única compuesta negocioId + codigo)
  const pedidosData = [
    {
      codigo: 'PED-001',
      clienteNombre: 'María Pérez',
      clienteTelefono: '51987654321',
      notaCliente: 'Sin ají, pago por Yape.',
      estado: 'confirmado',
      items: [
        { nombre: '1/4 Pollo a la Brasa (Pecho o Pierna)', cantidad: 2 },
        { nombre: 'Inca Kola 1.5L', cantidad: 1 },
      ],
    },
    {
      codigo: 'PED-002',
      clienteNombre: 'Luis Ramírez',
      clienteTelefono: '51976543210',
      notaCliente: 'Av. Los Olivos 450, portón verde.',
      estado: 'nuevo',
      items: [
        { nombre: '1 Pollo a la Brasa Familiar', cantidad: 1 },
        { nombre: 'Jarra de Chicha Morada 1L', cantidad: 1 },
      ],
    },
  ];

  for (const p of pedidosData) {
    const existente = await prisma.pedido.findUnique({
      where: {
        negocioId_codigo: {
          negocioId: negocio.id,
          codigo: p.codigo,
        },
      },
    });

    if (!existente) {
      const detalles = p.items.map((item) => {
        const producto = productosMap[item.nombre];
        const precioUnitario = Number(producto.precio);
        const subtotal = precioUnitario * item.cantidad;
        return {
          productoId: producto.id,
          nombreProducto: producto.nombre,
          precioUnitario: precioUnitario.toFixed(2),
          cantidad: item.cantidad,
          subtotal: subtotal.toFixed(2),
        };
      });

      const total = detalles.reduce((acc, d) => acc + Number(d.subtotal), 0);

      await prisma.pedido.create({
        data: {
          negocioId: negocio.id,
          codigo: p.codigo,
          clienteNombre: p.clienteNombre,
          clienteTelefono: p.clienteTelefono,
          notaCliente: p.notaCliente,
          total: total.toFixed(2),
          estado: p.estado,
          detalles: {
            create: detalles,
          },
        },
      });
    }
  }

  console.log('Seed completado correctamente.');
  console.log('  - Superadmin: admin@catalogowhatsapp.local / Admin123!');
  console.log('  - Negocio demo: /tienda/el-buen-sabor');
  console.log('  - Dueño demo: demo@elbuensabor.pe / Demo123!');
}

main()
  .catch((err) => {
    console.error('Error ejecutando seed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
