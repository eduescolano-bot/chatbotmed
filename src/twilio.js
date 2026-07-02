// ─────────────────────────────────────────────
//  MÓDULO TWILIO
//  Envía mensajes de WhatsApp salientes.
//  Se usa para derivar al profesional cuando
//  llega una consulta virtual.
// ─────────────────────────────────────────────

const twilio = require('twilio');

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken  = process.env.TWILIO_AUTH_TOKEN;
const fromNumber = process.env.TWILIO_WHATSAPP_NUMBER; // ej: "whatsapp:+14155238886"

let client = null;

function getClient() {
  if (!client) {
    if (!accountSid || !authToken) {
      console.warn('⚠️  Twilio credentials no configuradas. Los mensajes salientes no se enviarán.');
      return null;
    }
    client = twilio(accountSid, authToken);
  }
  return client;
}

/**
 * Envía un mensaje de WhatsApp a un número destino.
 * @param {string} toTel  - Número destino (sin prefijo whatsapp:), ej: "5493854000001"
 * @param {string} cuerpo - Texto del mensaje
 */
async function enviarMensaje(toTel, cuerpo, mediaUrl) {
  const cl = getClient();
  if (!cl) return;
  try {
    const payload = {
      from: fromNumber,
      to:   `whatsapp:+${toTel}`,
      body: cuerpo,
    };
    if (mediaUrl) payload.mediaUrl = [mediaUrl];
    await cl.messages.create(payload);
    console.log(`✅ Mensaje enviado a +${toTel}`);
  } catch (err) {
    console.error(`❌ Error enviando mensaje a +${toTel}:`, err.message);
  }
}

/**
 * Envía el resumen clínico al profesional cuando llega una consulta virtual.
 */
async function derivarAlProfesional({ prof, esp, pacienteTel, descripcion, comprobanteUrl }) {
  if (!prof.tel) {
    console.warn(`Profesional ${prof.nombre} no tiene teléfono configurado.`);
    return;
  }

  const resumen =
    `*Nueva consulta virtual — MED Centro de Salud*\n\n` +
    `Especialidad: ${esp.nombre}\n` +
    `Paciente (WhatsApp): +${pacienteTel.replace('whatsapp:+','')}\n\n` +
    `*Descripción del paciente:*\n${descripcion}\n\n` +
    (comprobanteUrl ? `✅ Comprobante de pago recibido (adjunto).\n\n` : '') +
    `Por favor contactá al paciente directamente por WhatsApp.`;

  await enviarMensaje(prof.tel, resumen, comprobanteUrl);
}

/**
 * Envía la solicitud de turno a recepción.
 */
async function notificarRecepcion({ telRecepcion, esp, prof, nombre, fecha, pacienteTel }) {
  if (!telRecepcion) {
    console.warn('TEL_RECEPCION no configurado.');
    return;
  }

  const profNombre = prof && prof.nombre !== 'Sin preferencia'
    ? prof.nombre
    : 'Sin preferencia';

  const msg =
    `*Nueva solicitud de turno — MED*\n\n` +
    `Paciente: ${nombre}\n` +
    `WhatsApp: +${pacienteTel.replace('whatsapp:+','')}\n` +
    `Especialidad: ${esp.nombre}\n` +
    `Profesional: ${profNombre}\n` +
    `Fecha preferida: ${fecha}\n\n` +
    `Por favor confirmá el turno contactando al paciente.`;

  await enviarMensaje(telRecepcion, msg);
}

module.exports = { enviarMensaje, derivarAlProfesional, notificarRecepcion };
