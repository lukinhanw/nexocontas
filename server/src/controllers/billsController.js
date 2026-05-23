const db = require('../db/database');

function list(req, res) {
  const { category, type, active } = req.query;
  let query = 'SELECT * FROM bills WHERE 1=1';
  const params = [];
  if (category) { query += ' AND category = ?'; params.push(category); }
  if (type) { query += ' AND type = ?'; params.push(type); }
  if (active !== undefined) { query += ' AND active = ?'; params.push(Number(active)); }
  else { query += ' AND active = 1'; }
  query += ' ORDER BY due_day ASC NULLS LAST, name ASC';
  const bills = db.prepare(query).all(...params);
  return res.json(bills);
}

function get(req, res) {
  const bill = db.prepare('SELECT * FROM bills WHERE id = ?').get(req.params.id);
  if (!bill) return res.status(404).json({ error: 'Conta não encontrada.' });
  return res.json(bill);
}

function create(req, res) {
  const {
    name, category, provider, ip_address, email, account, type,
    due_day, due_date, value, notes, active, reminder_enabled,
  } = req.body;
  if (!name || !category || !type || value === undefined) {
    return res.status(400).json({ error: 'Campos obrigatórios: name, category, type, value.' });
  }
  const result = db.prepare(`
    INSERT INTO bills (name, category, provider, ip_address, email, account, type, due_day, due_date, value, notes, active, reminder_enabled)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    name, category, provider ?? null, ip_address ?? null, email ?? null,
    account ?? null, type, due_day ?? null, due_date ?? null,
    value, notes ?? null, active ?? 1, reminder_enabled ?? 1
  );
  const bill = db.prepare('SELECT * FROM bills WHERE id = ?').get(result.lastInsertRowid);
  return res.status(201).json(bill);
}

function update(req, res) {
  const existing = db.prepare('SELECT id FROM bills WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Conta não encontrada.' });
  const {
    name, category, provider, ip_address, email, account, type,
    due_day, due_date, value, notes, active, reminder_enabled,
  } = req.body;
  db.prepare(`
    UPDATE bills SET
      name = ?, category = ?, provider = ?, ip_address = ?, email = ?,
      account = ?, type = ?, due_day = ?, due_date = ?, value = ?,
      notes = ?, active = ?, reminder_enabled = ?
    WHERE id = ?
  `).run(
    name, category, provider ?? null, ip_address ?? null, email ?? null,
    account ?? null, type, due_day ?? null, due_date ?? null,
    value, notes ?? null, active ?? 1, reminder_enabled ?? 1,
    req.params.id
  );
  const bill = db.prepare('SELECT * FROM bills WHERE id = ?').get(req.params.id);
  return res.json(bill);
}

function remove(req, res) {
  const existing = db.prepare('SELECT id FROM bills WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Conta não encontrada.' });
  db.prepare('UPDATE bills SET active = 0 WHERE id = ?').run(req.params.id);
  return res.json({ message: 'Conta arquivada.' });
}

function deletePermanent(req, res) {
  const existing = db.prepare('SELECT id FROM bills WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Conta não encontrada.' });
  db.prepare('DELETE FROM bills WHERE id = ?').run(req.params.id);
  return res.json({ message: 'Conta excluída permanentemente.' });
}

module.exports = { list, get, create, update, remove, deletePermanent };
