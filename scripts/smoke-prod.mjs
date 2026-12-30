const origen = URL.parse(process.argv[2] || process.env.APP_URL || '');
if (!origen || !['http:', 'https:'].includes(origen.protocol) || origen.href !== `${origen.origin}/`) {
  console.error('Indica el origen a verificar: npm run smoke:prod -- https://tu-dominio');
  process.exit(1);
}

const demo = 'el-buen-sabor';
const verificaciones = [
  {
    ruta: '/api/health',
    estado: 200,
    validar: async (respuesta) => (await respuesta.json())?.ok === true,
    error: 'la aplicación no informó que la base de datos está disponible.',
  },
  {
    ruta: `/tienda/${demo}`,
    estado: 200,
    validar: async (respuesta) => (await respuesta.text()).includes('<main id="catalogo-productos"'),
    error: 'la página no renderizó el catálogo público.',
  },
  {
    ruta: `/api/publico/${demo}`,
    estado: 200,
    validar: async (respuesta) => {
      const datos = await respuesta.json();
      return datos?.negocio?.slug === demo && datos.negocio.vigente === true;
    },
    error: 'la API no devolvió el negocio demo vigente.',
  },
  {
    ruta: `/api/publico/${demo}/productos`,
    estado: 200,
    validar: async (respuesta) => {
      const datos = await respuesta.json();
      return Array.isArray(datos?.productos) && datos.productos.length > 0;
    },
    error: 'la API no devolvió productos publicados.',
  },
  {
    ruta: '/tienda/tienda-inexistente-qa-prod',
    estado: 404,
    validar: async (respuesta) => (await respuesta.text()).includes('Catálogo no encontrado'),
    error: 'el 404 no mostró la pantalla de catálogo no encontrado.',
  },
];

console.log(`Verificando ${origen.origin}`);
const resultados = await Promise.allSettled(verificaciones.map(async ({ ruta, estado, validar, error }) => {
  const respuesta = await fetch(new URL(ruta, origen), {
    redirect: 'manual',
    signal: AbortSignal.timeout(15_000),
  });
  if (respuesta.status !== estado) {
    await respuesta.body?.cancel();
    throw new Error(`HTTP ${respuesta.status}; se esperaba ${estado}.`);
  }
  if (!await validar(respuesta)) {
    throw new Error(`HTTP ${estado}, pero ${error}`);
  }
}));

for (const [indice, resultado] of resultados.entries()) {
  const { ruta, estado } = verificaciones[indice];
  if (resultado.status === 'fulfilled') {
    console.log(`✅ GET ${ruta}: HTTP ${estado}`);
  } else {
    console.error(`❌ GET ${ruta}: ${resultado.reason.message}`);
    process.exitCode = 1;
  }
}
