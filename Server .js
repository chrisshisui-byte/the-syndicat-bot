const express = require('express');
const cors = require('cors');
const path = require('path');
const P = require('pino');
const { default: makeWASocket, useMultiFileAuthState } = require('@whiskeysockets/baileys');
const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));
let sock;
async function startBot(number) {
  const { state, saveCreds } = await useMultiFileAuthState('auth-' + number);
  sock = makeWASocket({ auth: state, logger: P({ level: 'silent' }), printQRInTerminal: false });
  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', (u) => { if (u.connection === 'open') console.log('SYNDICAT CONNECTE !'); });
  sock.ev.on('messages.upsert', async ({ messages }) => {
    const m = messages[0];
    if (!m.message || m.key.fromMe) return;
    const text = m.message.conversation || m.message.extendedTextMessage?.text || '';
    const from = m.key.remoteJid;
    if (text.toLowerCase() === '!ping') await sock.sendMessage(from, { text: 'Pong ! THE SYNDICAT BOT en ligne Boss !' });
    if (text.toLowerCase() === '!menu') await sock.sendMessage(from, { text: 'MENU THE SYNDICAT BOT\n\n!ping - tester\n!menu - voir menu' });
  });
  return sock;
}
app.post('/pair', async (req, res) => {
  try {
    let number = req.body.number.replace(/[^0-9]/g, '');
    if (!number.startsWith('225')) number = '225' + number.replace(/^0/, '');
    const s = await startBot(number);
    setTimeout(async () => {
      try { const code = await s.requestPairingCode(number); res.json({ code }); }
      catch (e) { res.json({ error: e.message }); }
    }, 3000);
  } catch (e) { res.json({ error: e.message }); }
});
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Serveur SYNDICAT sur ' + PORT));
