const router = require('express').Router();
const c = require('../controllers/settingsController');

router.get('/', c.getSettings);
router.put('/', c.updateSettings);
router.post('/test-email', c.testEmail);

module.exports = router;
