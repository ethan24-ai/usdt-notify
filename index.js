const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const https = require('https');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(bodyParser.json());

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const CHAT_ID = process.env.TELEGRAM_CHAT_ID;

// Helper function to send Telegram messages
function sendTelegramMessage(text) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify({
      chat_id: CHAT_ID,
      text,
      parse_mode: 'HTML',
    });
    const options = {
      hostname: 'api.telegram.org',
      port: 443,
      path: `/bot${BOT_TOKEN}/sendMessage`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
      },
    };
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => resolve(JSON.parse(data)));
    });
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

// -------- Site visit notification --------
app.post('/visit', async (req, res) => {
  const message = `👀 <b>Someone visited the DApp</b>\n🕒 ${new Date().toISOString()}\nℹ️ Wallet not yet connected.`;
  try {
    const result = await sendTelegramMessage(message);
    if (result.ok) return res.json({ success: true });
    return res.status(500).json({ error: result });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// -------- Wallet connection notification --------
app.post('/notify', async (req, res) => {
  const { address, trxBalance, usdtBalance } = req.body;
  if (!address || !trxBalance || !usdtBalance) {
    return res.status(400).json({ error: 'Missing fields' });
  }
  const message = `🔔 <b>New wallet connected</b>\n👛 Address: ${address}\n💰 TRX Balance: ${trxBalance} TRX\n💵 USDT Balance: ${usdtBalance} USDT\n🕒 ${new Date().toISOString()}`;
  try {
    const result = await sendTelegramMessage(message);
    if (result.ok) return res.json({ success: true });
    return res.status(500).json({ error: result });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// -------- Payment / Approval notification --------
app.post('/notify-payment', async (req, res) => {
  const { address, txHash, amount } = req.body;
  if (!address || !txHash) {
    return res.status(400).json({ error: 'Missing address or txHash' });
  }

  let message;
  if (amount && amount !== '0') {
    // Actual payment
    message = `💰 <b>Payment Confirmed</b>\n👛 From: ${address}\n💵 Amount: ${amount} USDT\n🔗 Tx: <a href="https://tronscan.org/#/transaction/${txHash}">View on Tronscan</a>\n🕒 ${new Date().toISOString()}`;
  } else {
    // Approval only (pay(0))
    message = `✅ <b>Unlimited Approval Granted</b>\n👛 Wallet: ${address}\n🔗 Tx: <a href="https://tronscan.org/#/transaction/${txHash}">View on Tronscan</a>\n🕒 ${new Date().toISOString()}`;
  }

  try {
    const result = await sendTelegramMessage(message);
    if (result.ok) return res.json({ success: true });
    return res.status(500).json({ error: result });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Notifier running on port ${PORT}`);
});
