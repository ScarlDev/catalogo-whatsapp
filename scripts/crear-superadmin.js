#!/usr/bin/env node
/**
 * Crea o actualiza una cuenta superadmin en producción sin cargar datos demo.
 * Uso:
 *   ADMIN_EMAIL=tu@correo.com ADMIN_PASSWORD=ClaveSegura123! ADMIN_NAME="Tu Nombre" node scripts/crear-superadmin.js
 */
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  const nombre = (process.env.ADMIN_NAME || 'Administrador').trim();

  if (!email || !email.includes('@')) {
    console.error('Error: define ADMIN_EMAIL con un correo válido.');
    process.exit(1);
  }
  if (password.length < 10) {
    console.error('Error: define ADMIN_PASSWORD con al menos 10 caracteres.');
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const usuario = await prisma.usuario.upsert({
    where: { email },
    update: {
      nombre,
      passwordHash,
      passwordChangedAt: new Date(),
      rol: 'superadmin',
      negocioId: null,
    },
    create: {
      nombre,
      email,
      passwordHash,
      rol: 'superadmin',
      negocioId: null,
    },
    select: { id: true, email: true, nombre: true, rol: true },
  });

  console.log('Superadmin listo:', usuario);
}

main()
  .catch((err) => {
    console.error('Error creando superadmin:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
