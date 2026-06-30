const router = require('express').Router();
const ctrl = require('../controllers/orderController');

router.get('/', ctrl.list);
router.get('/:id', ctrl.getOne);
router.post('/', ctrl.create);

module.exports = router;
