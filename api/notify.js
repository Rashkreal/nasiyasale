// Saytga tashrif bo'lganda egasiga Telegram xabari yuboradi.
// Token va chat ID faqat Vercel "Environment Variables"da turadi, kodda emas.
const HOST = 'nasiyasale.vercel.app';
let lastSent = 0;

const clean = (v, max) => String(v || '').replace(/[^\p{L}\p{N} ·'\/_-]/gu, '').slice(0, max);

module.exports = async (req, res) => {
  const { TELEGRAM_BOT_TOKEN: token, TELEGRAM_CHAT_ID: chat } = process.env;
  if (req.method !== 'POST') return res.status(405).end();
  if (req.headers.origin !== `https://${HOST}`) return res.status(403).end();
  if (!token || !chat) return res.status(503).end();
  // Spamga qarshi oddiy chegara: 10 soniyada bitta xabar
  if (Date.now() - lastSent < 10000) return res.status(429).end();
  lastSent = Date.now();

  const body = req.body || {};
  const text = [
    body.bot === true ? '🤖 Bot kirdi' : '👤 Saytga odam kirdi',
    `Qurilma: ${clean(body.device, 60)}`,
    `Sahifa: ${clean(body.page, 100)}`,
    `Ro'yxat: https://${HOST}/admin`,
  ].join('\n');

  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: chat, text, disable_web_page_preview: true }),
    });
    return res.status(r.ok ? 204 : 502).end();
  } catch {
    return res.status(502).end();
  }
};
