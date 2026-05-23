const router = require('express').Router();
const c = require('../controllers/billsController');

router.get('/', c.list);
router.get('/:id', c.get);
router.post('/', c.create);
router.put('/:id', c.update);
router.patch('/:id/archive', c.remove);
router.delete('/:id', c.deletePermanent);

module.exports = router;
