// ─────────────────────────────────────────────
//  CONFIGURACIÓN CENTRAL — MED Centro de Salud
//  Editá este archivo para agregar/modificar
//  especialidades y profesionales.
// ─────────────────────────────────────────────

const CENTRO = "MED Centro de Salud Cardiovascular y Deportiva";

const PROFESIONALES = [
  {
    id: "pereyra",
    nombre: "Dr. Hugo Pereyra",
    especialidades: ["cardio", "doppler"],
    virtual: true,
    tel: process.env.TEL_PEREYRA || null,   // ej: "5493854000001"
    precio: "$0000",        // ← EDITAR: monto de la consulta virtual
    alias: "alias.pendiente", // ← EDITAR: alias o CBU para transferir
  },
  {
    id: "reinaga",
    nombre: "Lic. Nadia Reinaga",
    especialidades: ["psico"],
    virtual: true,
    tel: process.env.TEL_REINAGA || null,
    precio: "$0000",
    alias: "alias.pendiente",
  },
  {
    id: "mansilla",
    nombre: "Lic. Valeria Mansilla",
    especialidades: ["psico"],
    virtual: false,
    tel: null,
  },
  {
    id: "ledesma",
    nombre: "Dr. Claudio Ledesma",
    especialidades: ["psiqui"],
    virtual: true,
    tel: process.env.TEL_LEDESMA || null,
    precio: "$0000",
    alias: "alias.pendiente",
  },
  {
    id: "enriquez",
    nombre: "Dr. Boris Enríquez",
    especialidades: ["psiqui"],
    virtual: false,
    tel: null,
  },
  {
    id: "debonis",
    nombre: "Lic. Renzo De Bonis",
    especialidades: ["kine"],
    virtual: true,
    tel: process.env.TEL_DEBONIS || null,
    precio: "$0000",
    alias: "alias.pendiente",
  },
  {
    id: "llanos",
    nombre: "Lic. Maximilian Llanos",
    especialidades: ["kine"],
    virtual: false,
    tel: null,
  },
  {
    id: "vechetti",
    nombre: "Lourdes Vechetti",
    especialidades: ["fono"],
    virtual: true,
    tel: process.env.TEL_VECHETTI || null,
    precio: "$0000",
    alias: "alias.pendiente",
  },
  {
    id: "cruz",
    nombre: "María José Cruz",
    especialidades: ["eeg"],
    virtual: false,
    tel: null,
  },
  {
    id: "nieva",
    nombre: "Hector Nieva",
    especialidades: ["eco"],
    virtual: false,
    tel: null,
  },
];

const ESPECIALIDADES = [
  { id: "cardio",  nombre: "Cardiología" },
  { id: "doppler", nombre: "Doppler Vascular" },
  { id: "psico",   nombre: "Psicología" },
  { id: "psiqui",  nombre: "Psiquiatría" },
  { id: "kine",    nombre: "Kinesiología" },
  { id: "fono",    nombre: "Fonoaudiología" },
  { id: "eeg",     nombre: "Electroencefalograma" },
  { id: "eco",     nombre: "Ecografías" },
];

// Número de recepción — recibe TODAS las solicitudes de turno
const TEL_RECEPCION = process.env.TEL_RECEPCION || null;

// Helpers
function profDeEsp(espId) {
  return PROFESIONALES.filter(p => p.especialidades.includes(espId));
}

function profVirtualDeEsp(espId) {
  return PROFESIONALES.filter(p => p.especialidades.includes(espId) && p.virtual);
}

function getEsp(espId) {
  return ESPECIALIDADES.find(e => e.id === espId) || null;
}

function getProf(profId) {
  return PROFESIONALES.find(p => p.id === profId) || null;
}

module.exports = { CENTRO, ESPECIALIDADES, PROFESIONALES, TEL_RECEPCION, profDeEsp, profVirtualDeEsp, getEsp, getProf };
