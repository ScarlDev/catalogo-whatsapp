const REGLAS_TELEFONO_POR_PAIS = {
  PE: { codigo: '51', longitudLocal: 9, prefijoLocal: '9' },
  CL: { codigo: '56', longitudLocal: 9, prefijoLocal: '9' },
  MX: { codigo: '52', longitudLocal: 10 },
  CO: { codigo: '57', longitudLocal: 10, prefijoLocal: '3' },
  AR: { codigo: '54', prefijoMovilInternacional: '9', longitudLocal: 10 },
  BO: { codigo: '591', longitudLocal: 8 },
  US: { codigo: '1', longitudLocal: 10 },
};

export function normalizarWhatsapp(raw, paisOCodigo = 'PE') {
  if (!raw) return '';

  let soloDigitos = String(raw).replace(/\D/g, '');
  if (!soloDigitos) return '';

  // Limpia prefijo internacional "00" si el usuario lo escribió (ej. 0051987654321)
  if (soloDigitos.startsWith('00') && soloDigitos.length > 10) {
    soloDigitos = soloDigitos.slice(2);
  }

  // Retrocompatibilidad si algún llamador pasa '51' en lugar de 'PE'
  const pais =
    paisOCodigo === '51' ? 'PE' : String(paisOCodigo || 'PE').trim().toUpperCase();
  const regla = REGLAS_TELEFONO_POR_PAIS[pais];

  if (regla) {
    // Limpia un 0 inicial de discado nacional (ej. 0987654321 o 01123456789)
    if (soloDigitos.length === regla.longitudLocal + 1 && soloDigitos.startsWith('0')) {
      soloDigitos = soloDigitos.slice(1);
    }

    // Regla especial de móviles en Argentina: WhatsApp exige 549 + 10 dígitos
    if (regla.prefijoMovilInternacional) {
      const prefijoCompleto = `${regla.codigo}${regla.prefijoMovilInternacional}`;
      if (
        soloDigitos.startsWith(prefijoCompleto) &&
        soloDigitos.length >= prefijoCompleto.length + regla.longitudLocal - 1
      ) {
        return soloDigitos;
      }
      if (
        soloDigitos.startsWith(regla.codigo) &&
        soloDigitos.length === regla.codigo.length + regla.longitudLocal
      ) {
        return `${prefijoCompleto}${soloDigitos.slice(regla.codigo.length)}`;
      }
      if (soloDigitos.length === regla.longitudLocal) {
        return `${prefijoCompleto}${soloDigitos}`;
      }
    }

    // Si ya incluye el código internacional del país, no volver a anteponerlo
    if (
      soloDigitos.startsWith(regla.codigo) &&
      soloDigitos.length >= regla.codigo.length + regla.longitudLocal - 1
    ) {
      return soloDigitos;
    }

    // Si coincide con un número móvil local de ese país, anteponer su código telefónico
    if (
      soloDigitos.length === regla.longitudLocal &&
      (!regla.prefijoLocal || soloDigitos.startsWith(regla.prefijoLocal))
    ) {
      return `${regla.codigo}${soloDigitos}`;
    }
  }

  return soloDigitos;
}

export function validarTelefonoWhatsapp(raw, paisOCodigo = 'PE') {
  const pais =
    paisOCodigo === '51' ? 'PE' : String(paisOCodigo || 'PE').trim().toUpperCase();
  const regla = REGLAS_TELEFONO_POR_PAIS[pais];
  const soloDigitos = String(raw || '').replace(/\D/g, '');
  const normalizado = normalizarWhatsapp(raw, pais);

  if (
    regla?.prefijoLocal &&
    normalizado === soloDigitos &&
    soloDigitos.length === regla.longitudLocal &&
    !soloDigitos.startsWith(regla.prefijoLocal)
  ) {
    return {
      valido: false,
      normalizado,
      error:
        pais === 'PE'
          ? 'En Perú los celulares tienen 9 dígitos y empiezan con 9 (o incluye el código de país, ej. +51...).'
          : 'Ingresa un número móvil válido con su prefijo local o con código de país.',
    };
  }

  if (normalizado.length < 10 || normalizado.length > 15) {
    return {
      valido: false,
      normalizado,
      error: 'Ingresa un número de WhatsApp válido (ej. 987654321 o con código de país).',
    };
  }

  return { valido: true, normalizado, error: null };
}

export function construirUrlWhatsapp(numero, mensaje = '', pais = 'PE') {
  const destino = normalizarWhatsapp(numero, pais);
  const texto = encodeURIComponent(mensaje);
  if (!destino) {
    return texto ? `https://wa.me/?text=${texto}` : 'https://wa.me/';
  }
  return texto ? `https://wa.me/${destino}?text=${texto}` : `https://wa.me/${destino}`;
}

export function construirMensajePedidoWhatsapp({
  nombreNegocio,
  codigo,
  clienteNombre,
  clienteTelefono,
  notaCliente,
  tipoEntrega = null,
  direccionEntrega = null,
  costoDelivery = null,
  simboloMoneda = 'S/',
  total,
  detalles = [],
}) {
  const lineasDetalle = detalles.map((item) => {
    const nombreCorto =
      item.nombreProducto.length > 50
        ? `${item.nombreProducto.slice(0, 47)}...`
        : item.nombreProducto;
    const extraOpciones = item.opcionesTexto ? ` (${item.opcionesTexto})` : '';
    return `• ${item.cantidad}x ${nombreCorto}${extraOpciones} — ${simboloMoneda} ${item.subtotal}`;
  });

  const bloques = [
    `Hola *${nombreNegocio}* 👋`,
    `Nuevo pedido *${codigo}*`,
    '',
    `*Cliente:* ${clienteNombre}`,
    `*Teléfono:* +${clienteTelefono}`,
  ];

  if (tipoEntrega === 'recojo') {
    bloques.push('*Entrega:* Recojo en local');
  } else if (tipoEntrega === 'delivery') {
    bloques.push('*Entrega:* Delivery');
    if (direccionEntrega) {
      bloques.push(`*Dirección:* ${direccionEntrega}`);
    }
  }

  bloques.push('*Detalle:*', ...lineasDetalle);

  if (tipoEntrega === 'delivery' && Number(costoDelivery) > 0) {
    bloques.push(`*Delivery:* ${simboloMoneda} ${Number(costoDelivery).toFixed(2)}`);
  }

  bloques.push('', `*Total: ${simboloMoneda} ${total}*`);

  if (notaCliente) {
    bloques.push(`*Nota:* ${notaCliente}`);
  }

  let mensaje = bloques.join('\n');

  // Límite preventivo para no romper navegadores móviles con URLs muy largas
  if (mensaje.length > 1700) {
    mensaje = `${mensaje.slice(0, 1650)}\n...\n*Total: ${simboloMoneda} ${total}*`;
  }

  return mensaje;
}
