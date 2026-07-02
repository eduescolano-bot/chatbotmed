const express = require('express');
const path    = require('path');
const { handleIncoming } = require('./bot');
const app = express();

app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

app.get('/', (req, res) => res.send('MED Chatbot — OK'));

app.post('/webhook', async (req, res) => {
  try {
    const from     = req.body.From;
    const body     = (req.body.Body || '').trim();
    const numMedia = parseInt(req.body.NumMedia || '0', 10);
    const mediaUrl = numMedia > 0 ? req.body.MediaUrl0 : null;
    const twiml    = await handleIncoming(from, body, mediaUrl);
    res.type('text/xml').send(twiml);
  } catch (err) {
    console.error('Webhook error:', err);
    res.type('text/xml').send('<Response><Message>Ocurrió un error. Por favor intentá de nuevo.</Message></Response>');
  }
});

// ── Demo web (modo prueba, sin enviar notificaciones reales) ──
app.post('/demo-chat', async (req, res) => {
  try {
    const sessionId = req.body.sessionId || 'demo-default';
    const from       = `demo:${sessionId}`;
    const body       = (req.body.message || '').trim();
    const mediaUrl   = req.body.simulateMedia ? 'demo-comprobante' : null;
    const twimlXml   = await handleIncoming(from, body, mediaUrl, true);
    const match      = twimlXml.match(/<Message>([\s\S]*?)<\/Message>/);
    const reply       = match
      ? match[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
      : '';
    res.json({ reply });
  } catch (err) {
    console.error('Demo error:', err);
    res.status(500).json({ reply: 'Ocurrió un error en el demo. Probá de nuevo.' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor corriendo en puerto ${PORT}`));
