// ─────────────────────────────────────────────
//  SESIONES EN MEMORIA
//  Guarda el estado de cada conversación por
//  número de WhatsApp. En producción podés
//  reemplazar esto por Redis o una BD.
// ─────────────────────────────────────────────

const sesiones = new Map();

const SESSION_TTL_MS = 30 * 60 * 1000; // 30 minutos de inactividad

function getSession(tel) {
  const existing = sesiones.get(tel);
  if (existing) {
    existing.lastActivity = Date.now();
    return existing;
  }
  const nueva = {
    step: 'inicio',
    esp: null,
    prof: null,
    nombre: null,
    fecha: null,
    virtDesc: null,
    lastActivity: Date.now(),
  };
  sesiones.set(tel, nueva);
  return nueva;
}

function resetSession(tel) {
  sesiones.delete(tel);
}

// Limpieza automática de sesiones viejas cada 10 minutos
setInterval(() => {
  const ahora = Date.now();
  for (const [tel, s] of sesiones.entries()) {
    if (ahora - s.lastActivity > SESSION_TTL_MS) {
      sesiones.delete(tel);
    }
  }
}, 10 * 60 * 1000);

module.exports = { getSession, resetSession };
