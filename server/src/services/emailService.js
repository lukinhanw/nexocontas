const nodemailer = require('nodemailer');
const db = require('../db/database');

function getSmtpConfig() {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const s = {};
  for (const r of rows) s[r.key] = r.value;
  return {
    smtp_host: s.smtp_host || process.env.SMTP_HOST || '',
    smtp_port: s.smtp_port || process.env.SMTP_PORT || '587',
    smtp_user: s.smtp_user || process.env.SMTP_USER || '',
    smtp_password: s.smtp_password || process.env.SMTP_PASSWORD || '',
    smtp_from: s.smtp_from || process.env.SMTP_FROM || '',
    recipient_email: s.recipient_email || process.env.RECIPIENT_EMAIL || '',
  };
}

function createTransport(cfg) {
  return nodemailer.createTransport({
    host: cfg.smtp_host,
    port: Number(cfg.smtp_port) || 587,
    secure: Number(cfg.smtp_port) === 465,
    auth: {
      user: cfg.smtp_user,
      pass: cfg.smtp_password,
    },
  });
}

function getSenderAddress(cfg) {
  // Using SMTP authenticated account as envelope sender improves deliverability.
  return cfg.smtp_user;
}

async function sendOrThrow(transport, cfg, payload) {
  await transport.verify();

  const info = await transport.sendMail({
    ...payload,
    from: cfg.smtp_from || cfg.smtp_user,
    envelope: {
      from: getSenderAddress(cfg),
      to: [cfg.recipient_email],
    },
  });

  const accepted = Array.isArray(info.accepted) ? info.accepted : [];
  const rejected = Array.isArray(info.rejected) ? info.rejected : [];

  if (accepted.length === 0 || rejected.length > 0) {
    throw new Error(`Mensagem não aceita pelo destinatário. accepted=${accepted.join(',')} rejected=${rejected.join(',')}`);
  }

  return {
    messageId: info.messageId,
    accepted,
    rejected,
    response: info.response,
  };
}

async function sendReminderEmails(bills) {
  const cfg = getSmtpConfig();
  if (!cfg.smtp_host || !cfg.smtp_user || !cfg.smtp_password || !cfg.recipient_email) {
    console.warn('[email] SMTP not configured, skipping reminder emails.');
    return;
  }
  const transport = createTransport(cfg);

  const billRows = bills
    .map((b) => {
      const due = b.due_day ? `Dia ${b.due_day}` : b.due_date ? b.due_date : 'Não definido';
      const value = b.value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
      return `
        <tr>
          <td style="padding:8px 12px;border-bottom:1px solid #e5e5e5;">${b.name}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #e5e5e5;">${b.category}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #e5e5e5;">${due}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #e5e5e5;font-weight:600;">${value}</td>
        </tr>`;
    })
    .join('');

  const total = bills.reduce((s, b) => s + b.value, 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });

  const html = `
    <div style="font-family:sans-serif;max-width:600px;margin:0 auto;color:#1a1a1a;">
      <h2 style="border-bottom:2px solid #1a1a1a;padding-bottom:8px;margin-bottom:24px;">
        Lembrete de Contas — NexoContas
      </h2>
      <p>As seguintes contas vencem em breve:</p>
      <table style="width:100%;border-collapse:collapse;margin-top:16px;">
        <thead>
          <tr style="background:#1a1a1a;color:#fff;">
            <th style="padding:8px 12px;text-align:left;">Conta</th>
            <th style="padding:8px 12px;text-align:left;">Categoria</th>
            <th style="padding:8px 12px;text-align:left;">Vencimento</th>
            <th style="padding:8px 12px;text-align:left;">Valor</th>
          </tr>
        </thead>
        <tbody>${billRows}</tbody>
        <tfoot>
          <tr>
            <td colspan="3" style="padding:8px 12px;font-weight:600;text-align:right;">Total</td>
            <td style="padding:8px 12px;font-weight:700;">${total}</td>
          </tr>
        </tfoot>
      </table>
      <p style="margin-top:24px;color:#666;font-size:12px;">
        Este é um e-mail automático do sistema NexoContas.
      </p>
    </div>`;

  const result = await sendOrThrow(transport, cfg, {
    to: cfg.recipient_email,
    subject: `[NexoContas] Lembrete: ${bills.length} conta(s) vencendo em breve`,
    html,
  });
  console.log(`[email] Reminder queued id=${result.messageId} accepted=${result.accepted.join(',')} response=${result.response}`);
}

async function sendTestEmail() {
  const cfg = getSmtpConfig();
  if (!cfg.smtp_host || !cfg.smtp_user || !cfg.smtp_password || !cfg.recipient_email) {
    throw new Error('SMTP não configurado. Preencha as configurações antes de testar.');
  }
  const transport = createTransport(cfg);
  return sendOrThrow(transport, cfg, {
    to: cfg.recipient_email,
    subject: '[NexoContas] E-mail de teste',
    html: '<p>Configuração SMTP funcionando corretamente.</p><p>Se este e-mail não chegar, verifique pasta Spam/Lixo e regras do provedor.</p>',
  });
}

module.exports = { sendReminderEmails, sendTestEmail };
