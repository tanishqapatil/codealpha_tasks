const router = require('express').Router();
const { requireAuth, optionalAuth } = require('../middleware/auth');
const c = require('../controllers/feedController');

router.get('/following', requireAuth, c.following);
router.get('/explore', optionalAuth, c.explore);

module.exports = router;
