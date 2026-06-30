const router = require('express').Router();
const ctrl = require('../controllers/cartController');

router.get('/', ctrl.get);
router.post('/', ctrl.add);
router.put('/:productId', ctrl.update);
router.delete('/:productId', ctrl.remove);

module.exports = router;
