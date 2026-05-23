const cron = require('node-cron');
const db = require('../db/database');
const emailService = require('./emailService');

function getDaysUntilDue(dueDay) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const today = now.getDate();
  let dueDate = new Date(year, month, dueDay);
  if (dueDate < now) {
    // Move to next month
    dueDate = new Date(year, month + 1, dueDay);
  }
  const diff = Math.round((dueDate - new Date(year, month, today)) / (1000 * 60 * 60 * 24));
  return diff;
}

async function checkReminders() {
  const reminderDaysSetting = db.prepare("SELECT value FROM settings WHERE key = 'reminder_days'").get();
  const reminderDays = Number(reminderDaysSetting?.value ?? 5);

  const now = new Date();
  const today = now.getDate();

  const bills = db.prepare('SELECT * FROM bills WHERE active = 1 AND reminder_enabled = 1').all();
  const dueBills = [];

  for (const bill of bills) {
    if (bill.type === 'FIXA' && bill.due_day) {
      const days = getDaysUntilDue(bill.due_day);
      if (days === reminderDays || days === 0) {
        dueBills.push(bill);
      }
    } else if (bill.type === 'UNICA' && bill.due_date) {
      const due = new Date(bill.due_date);
      const diff = Math.round((due - new Date(now.getFullYear(), now.getMonth(), today)) / (1000 * 60 * 60 * 24));
      if (diff === reminderDays || diff === 0) {
        dueBills.push(bill);
      }
    }
  }

  if (dueBills.length > 0) {
    console.log(`[reminder] ${dueBills.length} bill(s) due in ${reminderDays} days. Sending email...`);
    await emailService.sendReminderEmails(dueBills);
  } else {
    console.log(`[reminder] No bills due in ${reminderDays} days. (${new Date().toISOString()})`);
  }
}

function startCron() {
  // Every day at 08:00
  cron.schedule('0 8 * * *', async () => {
    console.log('[cron] Running daily reminder check...');
    await checkReminders();
  });
  console.log('[cron] Reminder cron scheduled (daily at 08:00).');
}

module.exports = { startCron, checkReminders };
