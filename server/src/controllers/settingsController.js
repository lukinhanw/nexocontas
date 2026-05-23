const db = require('../db/database');
const emailService = require('../services/emailService');

function getSettings(req, res) {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const settings = {};
  for (const row of rows) settings[row.key] = row.value;
  // Never expose SMTP password to frontend
  const safe = { ...settings };
  if (safe.smtp_password) safe.smtp_password = safe.smtp_password ? '••••••••' : '';
  return res.json(safe);
}

function updateSettings(req, res) {
  const allowed = ['smtp_host', 'smtp_port', 'smtp_user', 'smtp_from', 'recipient_email', 'reminder_days'];
  const upsert = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
  const update = db.transaction(() => {
    for (const key of allowed) {
      if (req.body[key] !== undefined) upsert.run(key, String(req.body[key]));
    }
    // Password only updated if provided and not masked
    if (req.body.smtp_password && req.body.smtp_password !== '••••••••') {
      upsert.run('smtp_password', req.body.smtp_password);
    }
  });
  update();
  return res.json({ message: 'Configurações salvas.' });
}

async function testEmail(req, res) {
  try {
    const result = await emailService.sendTestEmail();
    return res.json({
      message: 'E-mail de teste aceito pelo servidor SMTP.',
      details: {
        messageId: result.messageId,
        accepted: result.accepted,
        rejected: result.rejected,
        response: result.response,
      },
    });
  } catch (err) {
    return res.status(500).json({ error: `Falha ao enviar e-mail: ${err.message}` });
  }
}

module.exports = { getSettings, updateSettings, testEmail };
