const router = require('express').Router();
const { requireAuth } = require('../middleware/auth');
const c = require('../controllers/commentController');

router.delete('/:id', requireAuth, c.remove);
router.post('/:id/like', requireAuth, c.toggleLike);

module.exports = router;
