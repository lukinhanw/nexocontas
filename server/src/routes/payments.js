const router = require('express').Router();
const c = require('../controllers/paymentsController');

router.get('/summary', c.summary);
router.get('/month', c.listByMonth);
router.get('/bill/:billId', c.listByBill);
router.post('/mark', c.markPaid);
router.post('/unmark', c.unmarkPaid);

module.exports = router;
