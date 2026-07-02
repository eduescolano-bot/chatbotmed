# MED Chatbot WhatsApp
**MED Centro de Salud Cardiovascular y Deportiva**

Chatbot de WhatsApp construido con Node.js + Express + Twilio.  
Permite consultar especialidades, solicitar turnos y derivar consultas virtuales al profesional correspondiente.

---

## Estructura del proyecto

```
med-chatbot/
├── src/
│   ├── index.js      → Servidor Express + webhook
│   ├── bot.js        → Lógica completa de conversación
│   ├── session.js    → Manejo de sesiones por usuario
│   └── twilio.js     → Envío de mensajes salientes
├── config/
│   └── datos.js      → Especialidades y profesionales ← editá acá
├── .env.example      → Variables de entorno de ejemplo
├── package.json
└── README.md
```

---

## Instalación

### 1. Requisitos previos
- Node.js 18 o superior
- Cuenta en [Twilio](https://twilio.com) (gratuita para empezar)
- Cuenta en [ngrok](https://ngrok.com) para desarrollo local

### 2. Clonar e instalar dependencias
```bash
git clone <tu-repo>
cd med-chatbot
npm install
```

### 3. Configurar variables de entorno
```bash
cp .env.example .env
# Editá .env con tus datos reales
```

### 4. Configurar Twilio Sandbox (desarrollo)
1. Ingresá a [console.twilio.com](https://console.twilio.com)
2. Ir a **Messaging → Try it out → Send a WhatsApp message**
3. Seguí las instrucciones para activar el sandbox en tu celular
4. En **Sandbox Settings**, configurá el webhook:
   - **When a message comes in:** `https://TU-URL/webhook`

### 5. Exponer el servidor local con ngrok
```bash
# Terminal 1 — levantar el bot
npm run dev

# Terminal 2 — exponer al exterior
ngrok http 3000
```
Copiá la URL de ngrok (ej: `https://abc123.ngrok.io`) y pegala en el webhook de Twilio.

---

## Deploy en producción

### Opción A — Railway (recomendado, gratis para empezar)
1. Creá una cuenta en [railway.app](https://railway.app)
2. Conectá tu repositorio de GitHub
3. Agregá las variables de entorno en el panel de Railway
4. Railway genera una URL pública automáticamente → usala como webhook en Twilio

### Opción B — Render
1. Creá una cuenta en [render.com](https://render.com)
2. Nuevo → Web Service → conectá tu repo
3. Build command: `npm install`
4. Start command: `npm start`
5. Agregá las variables de entorno

### Opción C — VPS propio
```bash
# En el servidor
git clone <tu-repo> && cd med-chatbot
npm install --production
# Configurar .env con los datos reales
# Usar PM2 para mantener el proceso activo
npm install -g pm2
pm2 start src/index.js --name med-chatbot
pm2 save && pm2 startup
```

---

## Configuración del centro

Todo lo que necesitás editar está en **`config/datos.js`**:

### Agregar una especialidad nueva
```js
{ id: "dermato", nombre: "Dermatología" },
```

### Agregar un profesional
```js
{
  id: "nuevo",
  nombre: "Dr. Nombre Apellido",
  especialidades: ["dermato"],
  virtual: true,                          // false si no hace virtual
  tel: process.env.TEL_NUEVO || null,     // agregar TEL_NUEVO en .env
},
```

### Activar/desactivar virtual de un profesional
Cambiar `virtual: true` a `virtual: false` en `config/datos.js`.

---

## Flujo de conversación

```
Paciente escribe "hola"
        ↓
   Menú principal
   1. Ver especialidades
   2. Solicitar turno      → recopila datos → notifica a recepción
   3. Consulta virtual     → recopila descripción → deriva al profesional
   4. Horarios y contacto
```

### Comandos que reinician la sesión
El paciente puede escribir en cualquier momento:
- `hola`
- `inicio`
- `menu` / `menú`
- `0`
- `reiniciar`

---

## Variables de entorno

| Variable | Descripción |
|---|---|
| `TWILIO_ACCOUNT_SID` | Account SID de Twilio |
| `TWILIO_AUTH_TOKEN` | Auth Token de Twilio |
| `TWILIO_WHATSAPP_NUMBER` | Número Twilio con prefijo `whatsapp:+` |
| `TEL_RECEPCION` | Número de recepción (recibe solicitudes de turno) |
| `TEL_PEREYRA` | WhatsApp del Dr. Hugo Pereyra |
| `TEL_REINAGA` | WhatsApp de Lic. Nadia Reinaga |
| `TEL_LEDESMA` | WhatsApp del Dr. Claudio Ledesma |
| `TEL_DEBONIS` | WhatsApp del Lic. Renzo De Bonis |
| `TEL_VECHETTI` | WhatsApp de Lourdes Vechetti |
| `PORT` | Puerto del servidor (default: 3000) |

---

## Próximos pasos sugeridos

- Conectar el número de WhatsApp Business real del centro (vía Meta Business API)
- Agregar base de datos para registrar turnos y consultas
- Panel de administración web para gestionar la agenda
- Recordatorios automáticos de turno 24hs antes
- Encuesta de satisfacción post-consulta
