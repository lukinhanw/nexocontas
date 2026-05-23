const bcrypt = require('bcryptjs');
const db = require('./database');

function seed() {
  // ----- USER -----
  const existingUser = db.prepare('SELECT id FROM users WHERE username = ?').get('admin');
  if (!existingUser) {
    const hash = bcrypt.hashSync('admin123', 10);
    db.prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)').run('admin', hash);
    console.log('[seed] Admin user created: admin / admin123');
  }

  // ----- SETTINGS -----
  const defaultSettings = {
    smtp_host: '',
    smtp_port: '587',
    smtp_user: '',
    smtp_password: '',
    smtp_from: '',
    recipient_email: '',
    reminder_days: '5',
  };
  const upsertSetting = db.prepare(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO NOTHING'
  );
  for (const [key, value] of Object.entries(defaultSettings)) {
    upsertSetting.run(key, value);
  }

  // ----- BILLS -----
  const existingBills = db.prepare('SELECT COUNT(*) as count FROM bills').get();
  if (existingBills.count > 0) return;

  const insertBill = db.prepare(`
    INSERT INTO bills (name, category, provider, ip_address, email, account, type, due_day, value, notes, active, reminder_enabled)
    VALUES (@name, @category, @provider, @ip_address, @email, @account, @type, @due_day, @value, @notes, @active, @reminder_enabled)
  `);

  const bills = [
    // --- SERVIDORES ---
    {
      name: 'Main Flussonic',
      category: 'SERVIDOR',
      provider: 'BattleHost (Gabriel Amorim)',
      ip_address: '37.148.135.124',
      email: 'umamaquinaxrm@outlook.com',
      account: null,
      type: 'FIXA',
      due_day: 2,
      value: 156.00,
      notes: null,
      active: 1,
      reminder_enabled: 1,
    },
    {
      name: 'Edge Flussonic (01)',
      category: 'SERVIDOR',
      provider: 'TynaHost',
      ip_address: '190.102.40.190',
      email: 'lucasm.gg@icloud.com',
      account: null,
      type: 'FIXA',
      due_day: 5,
      value: 770.00,
      notes: null,
      active: 1,
      reminder_enabled: 1,
    },
    {
      name: 'Edge Flussonic (02)',
      category: 'SERVIDOR',
      provider: 'TynaHost',
      ip_address: '200.9.154.13',
      email: 'lucasm.gg@icloud.com',
      account: null,
      type: 'FIXA',
      due_day: 16,
      value: 650.00,
      notes: null,
      active: 1,
      reminder_enabled: 1,
    },
    {
      name: 'LB Painel Novo',
      category: 'SERVIDOR',
      provider: 'TynaHost',
      ip_address: '200.9.154.45',
      email: 'lucasm.gg@icloud.com',
      account: null,
      type: 'FIXA',
      due_day: 4,
      value: 700.00,
      notes: null,
      active: 1,
      reminder_enabled: 1,
    },
    {
      name: 'Main XUI Painel Novo',
      category: 'SERVIDOR',
      provider: 'OneProvider (São Paulo)',
      ip_address: '109.104.155.94',
      email: null,
      account: null,
      type: 'FIXA',
      due_day: 15,
      value: 165.00,
      notes: null,
      active: 1,
      reminder_enabled: 1,
    },
    {
      name: 'VPS Painel Clientes - Crypto',
      category: 'SERVIDOR',
      provider: 'Contabo',
      ip_address: '173.212.246.90',
      email: null,
      account: 'umamaquinax',
      type: 'FIXA',
      due_day: 11,
      value: 35.00,
      notes: 'NOVO',
      active: 1,
      reminder_enabled: 1,
    },
    // --- DOMÍNIOS ---
    {
      name: 'Domínios (mufaka, hubstream)',
      category: 'DOMÍNIO',
      provider: 'Spaceship',
      ip_address: null,
      email: null,
      account: 'umamaquinax',
      type: 'FIXA',
      due_day: null,
      value: 0.00,
      notes: 'Sites: mufaka e hubstream. Definir dia de vencimento.',
      active: 1,
      reminder_enabled: 1,
    },
    // --- STREAMING ---
    {
      name: 'ZappingTV',
      category: 'STREAMING',
      provider: null,
      ip_address: null,
      email: null,
      account: 'umamaquinax (Original)',
      type: 'FIXA',
      due_day: null,
      value: 89.90,
      notes: null,
      active: 1,
      reminder_enabled: 1,
    },
    {
      name: 'Sky',
      category: 'STREAMING',
      provider: null,
      ip_address: null,
      email: null,
      account: 'lukinhanw (Original)',
      type: 'FIXA',
      due_day: null,
      value: 99.00,
      notes: null,
      active: 1,
      reminder_enabled: 1,
    },
    {
      name: 'Disney+',
      category: 'STREAMING',
      provider: null,
      ip_address: null,
      email: null,
      account: 'Original',
      type: 'FIXA',
      due_day: null,
      value: 46.90,
      notes: null,
      active: 1,
      reminder_enabled: 1,
    },
    {
      name: 'ITTV',
      category: 'STREAMING',
      provider: null,
      ip_address: null,
      email: null,
      account: 'umamaquinax (Original)',
      type: 'FIXA',
      due_day: null,
      value: 39.90,
      notes: null,
      active: 1,
      reminder_enabled: 1,
    },
    {
      name: 'Globoplay',
      category: 'STREAMING',
      provider: null,
      ip_address: null,
      email: null,
      account: 'umamaquinax (Original)',
      type: 'FIXA',
      due_day: null,
      value: 39.90,
      notes: null,
      active: 1,
      reminder_enabled: 1,
    },
    {
      name: 'Vivo',
      category: 'STREAMING',
      provider: null,
      ip_address: null,
      email: null,
      account: 'Compartilhada',
      type: 'FIXA',
      due_day: null,
      value: 30.00,
      notes: null,
      active: 1,
      reminder_enabled: 1,
    },
  ];

  const insertMany = db.transaction((rows) => {
    for (const row of rows) {
      insertBill.run(row);
    }
  });
  insertMany(bills);
  console.log(`[seed] ${bills.length} bills inserted.`);
}

module.exports = seed;
