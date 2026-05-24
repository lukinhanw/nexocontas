require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const authRoutes = require('./routes/auth');
const billsRoutes = require('./routes/bills');
const paymentsRoutes = require('./routes/payments');
const settingsRoutes = require('./routes/settings');
const authMiddleware = require('./middleware/auth');
const seed = require('./db/seed');
const { startCron } = require('./services/reminderService');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: process.env.NODE_ENV === 'production' ? false : '*' }));
app.use(express.json());

// Public
app.use('/api/auth', authRoutes);

// Protected
app.use('/api/bills', authMiddleware, billsRoutes);
app.use('/api/payments', authMiddleware, paymentsRoutes);
app.use('/api/settings', authMiddleware, settingsRoutes);

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

const clientDistPath = path.resolve(__dirname, '../../client/dist');
const clientIndexPath = path.join(clientDistPath, 'index.html');

if (fs.existsSync(clientIndexPath)) {
  app.use(express.static(clientDistPath));

  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
      return next();
    }
    return res.sendFile(clientIndexPath);
  });
}

seed();
startCron();

app.listen(PORT, () => {
  console.log(`[server] Running on http://localhost:${PORT}`);
});
