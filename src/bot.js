// ─────────────────────────────────────────────
//  BOT ENGINE — MED Centro de Salud
//  Maneja toda la lógica de conversación.
//  Recibe el número del usuario y su mensaje,
//  devuelve TwiML con la respuesta.
// ─────────────────────────────────────────────

const { getSession, resetSession } = require('./session');
const { derivarAlProfesional, notificarRecepcion } = require('./twilio');
const {
  CENTRO, ESPECIALIDADES, TEL_RECEPCION,
  profDeEsp, profVirtualDeEsp, getEsp, getProf,
} = require('../config/datos');

// ── Helpers TwiML ────────────────────────────

function twiml(msg) {
  const escaped = msg
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  return `<Response><Message>${escaped}</Message></Response>`;
}

function menu(opciones) {
  return opciones.map((o, i) => `${i + 1}. ${o}`).join('\n');
}

// ── Manejador principal ──────────────────────

async function handleIncoming(from, body, mediaUrl, demo) {
  const tel = from.replace('whatsapp:+', '');
  const s   = getSession(from);
  const txt = body.toLowerCase().trim();

  // Comandos globales
  if (['hola', 'inicio', 'menu', 'menú', '0', 'reiniciar'].includes(txt)) {
    resetSession(from);
    const ns = getSession(from);
    ns.step = 'menu_principal';
    return twiml(msgBienvenida());
  }

  // Enrutador por step
  switch (s.step) {

    case 'inicio':
      s.step = 'menu_principal';
      return twiml(msgBienvenida());

    case 'menu_principal':
      return handleMenuPrincipal(from, s, txt);

    case 'servicios':
      return handleServicios(from, s, txt);

    case 'turno_especialidad':
      return handleTurnoEspecialidad(from, s, txt);

    case 'turno_profesional':
      return handleTurnoProfesional(from, s, txt);

    case 'turno_nombre':
      return handleTurnoNombre(from, s, body);

    case 'turno_fecha':
      return handleTurnoFecha(from, s, body);

    case 'turno_confirmar':
      return handleTurnoConfirmar(from, s, txt, demo);

    case 'virtual_especialidad':
      return handleVirtualEspecialidad(from, s, txt);

    case 'virtual_profesional':
      return handleVirtualProfesional(from, s, txt);

    case 'virtual_desc':
      return await handleVirtualDesc(from, s, body);

    case 'virtual_pago':
      return await handleVirtualPago(from, s, body, mediaUrl, tel, demo);

    default:
      resetSession(from);
      return twiml(msgBienvenida());
  }
}

// ── Mensajes ─────────────────────────────────

function msgBienvenida() {
  return (
    `¡Hola! Bienvenido/a a *${CENTRO}*.\n\n` +
    `Soy el asistente virtual del centro. ¿En qué puedo ayudarte?\n\n` +
    menu([
      'Ver especialidades',
      'Solicitar turno',
      'Consulta virtual',
      'Horarios y contacto',
    ]) +
    '\n\nRespondé con el número de la opción.'
  );
}

// ── Handlers por step ────────────────────────

function handleMenuPrincipal(from, s, txt) {
  s.step = 'menu_principal';
  switch (txt) {
    case '1': return irServicios(from, s);
    case '2': return irTurnoEspecialidad(from, s);
    case '3': return irVirtualEspecialidad(from, s);
    case '4': return twiml(msgInfo());
    default:
      return twiml(
        'No entendí tu respuesta. Por favor elegí una opción:\n\n' +
        menu(['Ver especialidades','Solicitar turno','Consulta virtual','Horarios y contacto'])
      );
  }
}

// Servicios
function irServicios(from, s) {
  s.step = 'servicios';
  let txt = '*Nuestras especialidades:*\n\n';
  ESPECIALIDADES.forEach((e, i) => {
    const tieneVirtual = profVirtualDeEsp(e.id).length > 0;
    txt += `${i + 1}. ${e.nombre}${tieneVirtual ? ' ✓' : ''}\n`;
  });
  txt += '\n✓ = consulta virtual disponible\n\n';
  txt += 'Escribí el número para ver el detalle, o:\n';
  txt += `${ESPECIALIDADES.length + 1}. Solicitar turno\n`;
  txt += `${ESPECIALIDADES.length + 2}. Volver al menú`;
  return twiml(txt);
}

function handleServicios(from, s, txt) {
  const n = parseInt(txt);
  if (n >= 1 && n <= ESPECIALIDADES.length) {
    const esp  = ESPECIALIDADES[n - 1];
    const prof = profDeEsp(esp.id);
    let msg    = `*${esp.nombre}*\n\nProfesionales:\n`;
    prof.forEach(p => {
      msg += `  - ${p.nombre}${p.virtual ? ' (virtual disponible)' : ''}\n`;
    });
    msg += `\n1. Solicitar turno en ${esp.nombre}\n2. Ver todas las especialidades\n3. Menú principal`;
    s.step = `detalle_${esp.id}`;
    const ss = getSession(from);
    ss.espDetalle = esp.id;
    return twiml(msg);
  }
  if (n === ESPECIALIDADES.length + 1) return irTurnoEspecialidad(from, s);
  if (n === ESPECIALIDADES.length + 2) { resetSession(from); return twiml(msgBienvenida()); }
  return irServicios(from, s);
}

// Turnos
function irTurnoEspecialidad(from, s) {
  s.step = 'turno_especialidad';
  let txt = '¿Para qué especialidad necesitás el turno?\n\n';
  txt += menu(ESPECIALIDADES.map(e => e.nombre));
  return twiml(txt);
}

function handleTurnoEspecialidad(from, s, txt) {
  const n = parseInt(txt);
  if (n >= 1 && n <= ESPECIALIDADES.length) {
    s.esp  = ESPECIALIDADES[n - 1];
    const profs = profDeEsp(s.esp.id);
    if (profs.length === 1) {
      s.prof = profs[0];
      s.step = 'turno_nombre';
      return twiml(
        `*${s.esp.nombre}* es atendida por *${s.prof.nombre}*.\n\n` +
        `¿Cuál es tu nombre completo?`
      );
    }
    s.step = 'turno_profesional';
    let msg = `¿Con qué profesional de *${s.esp.nombre}* preferís atenderte?\n\n`;
    msg += menu(profs.map(p => p.nombre));
    msg += `\n${profs.length + 1}. Sin preferencia`;
    return twiml(msg);
  }
  return irTurnoEspecialidad(from, s);
}

function handleTurnoProfesional(from, s, txt) {
  const profs = profDeEsp(s.esp.id);
  const n     = parseInt(txt);
  if (n >= 1 && n <= profs.length) {
    s.prof = profs[n - 1];
  } else if (n === profs.length + 1) {
    s.prof = { nombre: 'Sin preferencia', tel: null };
  } else {
    let msg = `Opción no válida. ¿Con qué profesional preferís?\n\n`;
    msg += menu(profs.map(p => p.nombre));
    msg += `\n${profs.length + 1}. Sin preferencia`;
    return twiml(msg);
  }
  s.step = 'turno_nombre';
  return twiml('¿Cuál es tu nombre completo?');
}

function handleTurnoNombre(from, s, body) {
  s.nombre = body.trim();
  s.step   = 'turno_fecha';
  return twiml(
    `Gracias, *${s.nombre}*. ¿Para qué fecha preferís el turno?\n\n` +
    `Podés indicar una fecha específica o una preferencia (ej: "próxima semana", "martes a la tarde").`
  );
}

async function handleTurnoFecha(from, s, body) {
  s.fecha = body.trim();
  s.step  = 'turno_confirmar';
  const profNombre = s.prof.nombre === 'Sin preferencia' ? 'Sin preferencia' : s.prof.nombre;
  return twiml(
    `*Resumen de tu solicitud:*\n\n` +
    `Especialidad: ${s.esp.nombre}\n` +
    `Profesional: ${profNombre}\n` +
    `Paciente: ${s.nombre}\n` +
    `Fecha preferida: ${s.fecha}\n\n` +
    `¿Confirmamos el envío a recepción?\n\n1. Confirmar\n2. Cancelar`
  );
}

async function handleTurnoConfirmar(from, s, txt, demo) {
  if (txt === '1') {
    const tel = from.replace('whatsapp:+', '');
    if (!demo) {
      await notificarRecepcion({
        telRecepcion: TEL_RECEPCION,
        esp:          s.esp,
        prof:         s.prof,
        nombre:       s.nombre,
        fecha:        s.fecha,
        pacienteTel:  tel,
      });
    }
    resetSession(from);
    return twiml(
      `✅ *¡Solicitud enviada!*\n\n` +
      `Especialidad: ${s.esp.nombre}\n` +
      `Profesional: ${s.prof.nombre}\n` +
      `Paciente: ${s.nombre}\n` +
      `Fecha solicitada: ${s.fecha}\n\n` +
      `Recepción va a confirmar tu turno y te contactará a la brevedad. ¡Muchas gracias!\n\n` +
      `Escribí *hola* para volver al menú.`
    );
  }
  if (txt === '2') {
    resetSession(from);
    return twiml('Solicitud cancelada. Escribí *hola* para volver al menú.');
  }
  return twiml('Respondé *1* para confirmar o *2* para cancelar.');
}

// Virtual
function irVirtualEspecialidad(from, s) {
  s.step = 'virtual_especialidad';
  const espsConVirtual = ESPECIALIDADES.filter(e => profVirtualDeEsp(e.id).length > 0);
  if (espsConVirtual.length === 0) {
    resetSession(from);
    return twiml(
      'Por el momento no hay profesionales disponibles para consulta virtual.\n' +
      'Escribí *hola* para volver al menú.'
    );
  }
  let msg = '¿Con qué especialidad querés hacer la consulta virtual?\n\n';
  msg += menu(espsConVirtual.map(e => e.nombre));
  s.espsVirtual = espsConVirtual;
  return twiml(msg);
}

function handleVirtualEspecialidad(from, s, txt) {
  const esps = s.espsVirtual || ESPECIALIDADES.filter(e => profVirtualDeEsp(e.id).length > 0);
  const n    = parseInt(txt);
  if (n >= 1 && n <= esps.length) {
    s.esp = esps[n - 1];
    const virtuales = profVirtualDeEsp(s.esp.id);
    if (virtuales.length === 1) {
      s.prof = virtuales[0];
      s.step = 'virtual_desc';
      return twiml(msgPedirDescripcion(s.prof.nombre, s.esp.nombre));
    }
    s.step          = 'virtual_profesional';
    s.profsVirtual  = virtuales;
    let msg = `¿Con qué profesional de *${s.esp.nombre}* querés hacer la consulta?\n\n`;
    msg += menu(virtuales.map(p => p.nombre));
    return twiml(msg);
  }
  return irVirtualEspecialidad(from, s);
}

function handleVirtualProfesional(from, s, txt) {
  const profs = s.profsVirtual || profVirtualDeEsp(s.esp.id);
  const n     = parseInt(txt);
  if (n >= 1 && n <= profs.length) {
    s.prof = profs[n - 1];
    s.step = 'virtual_desc';
    return twiml(msgPedirDescripcion(s.prof.nombre, s.esp.nombre));
  }
  let msg = 'Opción no válida. ¿Con qué profesional querés la consulta?\n\n';
  msg += menu(profs.map(p => p.nombre));
  return twiml(msg);
}

function msgPedirDescripcion(profNombre, espNombre) {
  return (
    `Consulta con *${profNombre}* — *${espNombre}*.\n\n` +
    `Para que el profesional pueda atenderte mejor, contanos con tus palabras:\n\n` +
    `• Tu nombre y edad\n` +
    `• El motivo de la consulta\n` +
    `• Los síntomas que tenés y desde cuándo\n` +
    `• Si tomás alguna medicación actualmente\n` +
    `• Si tenés estudios previos relacionados\n\n` +
    `No hace falta seguir un formato, escribí como quieras.`
  );
}

async function handleVirtualDesc(from, s, body) {
  s.virtDesc = body.trim();
  s.step     = 'virtual_pago';
  return twiml(msgPedirPago(s.prof));
}

function msgPedirPago(prof) {
  return (
    `Para finalizar, la consulta virtual con *${prof.nombre}* tiene un costo de *${prof.precio}*.\n\n` +
    `Podés transferir a:\n*Alias:* ${prof.alias}\n\n` +
    `Cuando hagas la transferencia, mandanos *la foto o captura del comprobante* acá mismo para confirmar la consulta.`
  );
}

async function handleVirtualPago(from, s, body, mediaUrl, tel, demo) {
  if (!mediaUrl) {
    return twiml(
      `Todavía no recibí ningún comprobante 🧾\n\n` +
      `Mandá una *foto o captura de pantalla* de la transferencia para confirmar la consulta con *${s.prof.nombre}*.`
    );
  }

  if (!demo) {
    await derivarAlProfesional({
      prof:           s.prof,
      esp:            s.esp,
      pacienteTel:    tel,
      descripcion:    s.virtDesc,
      comprobanteUrl: mediaUrl,
    });
  }

  resetSession(from);
  return twiml(
    `✅ ¡Comprobante recibido! Tu consulta fue registrada para *${s.esp.nombre}*.\n\n` +
    `*${s.prof.nombre}* va a recibir tu información y el comprobante, y te contactará directamente ` +
    `a este número de WhatsApp en breve.\n\n` +
    `Tiempo estimado: *5–15 minutos*.\n\n` +
    `Escribí *hola* si necesitás algo más.`
  );
}

// Info
function msgInfo() {
  return (
    `*Horarios de atención:*\n` +
    `Lunes a viernes: 7:00–20:00hs\n` +
    `Sábados: 8:00–14:00hs\n\n` +
    `*Dirección:* Av. San Martín 1420, Santiago del Estero\n\n` +
    `*Teléfono:* (0385) 422-0000\n\n` +
    `*Email:* turnos@medcentrosalud.com.ar\n\n` +
    `Escribí *hola* para volver al menú.`
  );
}

module.exports = { handleIncoming };
