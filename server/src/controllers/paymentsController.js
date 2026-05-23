const db = require('../db/database');

function listByBill(req, res) {
  const payments = db.prepare(
    'SELECT * FROM payments WHERE bill_id = ? ORDER BY year DESC, month DESC'
  ).all(req.params.billId);
  return res.json(payments);
}

function listByMonth(req, res) {
  const { year, month } = req.query;
  if (!year || !month) return res.status(400).json({ error: 'year e month são obrigatórios.' });
  const payments = db.prepare(`
    SELECT p.*, b.name as bill_name, b.category, b.value
    FROM payments p
    JOIN bills b ON p.bill_id = b.id
    WHERE p.year = ? AND p.month = ?
    ORDER BY b.name ASC
  `).all(Number(year), Number(month));
  return res.json(payments);
}

function markPaid(req, res) {
  const { bill_id, year, month, notes } = req.body;
  if (!bill_id || !year || !month) {
    return res.status(400).json({ error: 'bill_id, year e month são obrigatórios.' });
  }
  const bill = db.prepare('SELECT id FROM bills WHERE id = ?').get(bill_id);
  if (!bill) return res.status(404).json({ error: 'Conta não encontrada.' });

  try {
    const result = db.prepare(`
      INSERT INTO payments (bill_id, year, month, notes)
      VALUES (?, ?, ?, ?)
    `).run(bill_id, year, month, notes ?? null);
    const payment = db.prepare('SELECT * FROM payments WHERE id = ?').get(result.lastInsertRowid);
    return res.status(201).json(payment);
  } catch (err) {
    if (err.message.includes('UNIQUE')) {
      return res.status(409).json({ error: 'Pagamento já registrado para este mês.' });
    }
    throw err;
  }
}

function unmarkPaid(req, res) {
  const { bill_id, year, month } = req.body;
  if (!bill_id || !year || !month) {
    return res.status(400).json({ error: 'bill_id, year e month são obrigatórios.' });
  }
  const result = db.prepare(
    'DELETE FROM payments WHERE bill_id = ? AND year = ? AND month = ?'
  ).run(bill_id, year, month);
  if (result.changes === 0) return res.status(404).json({ error: 'Pagamento não encontrado.' });
  return res.json({ message: 'Pagamento removido.' });
}

function summary(req, res) {
  const { year, month } = req.query;
  if (!year || !month) return res.status(400).json({ error: 'year e month são obrigatórios.' });

  const bills = db.prepare('SELECT * FROM bills WHERE active = 1').all();
  const payments = db.prepare(
    'SELECT bill_id FROM payments WHERE year = ? AND month = ?'
  ).all(Number(year), Number(month));

  const paidIds = new Set(payments.map((p) => p.bill_id));
  const total = bills.reduce((sum, b) => sum + b.value, 0);
  const paid = bills.filter((b) => paidIds.has(b.id)).reduce((sum, b) => sum + b.value, 0);
  const pending = total - paid;

  const byCategory = {};
  for (const b of bills) {
    byCategory[b.category] = (byCategory[b.category] || 0) + b.value;
  }

  return res.json({ total, paid, pending, byCategory, paidCount: paidIds.size, totalCount: bills.length });
}

module.exports = { listByBill, listByMonth, markPaid, unmarkPaid, summary };
