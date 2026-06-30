const router = require('express').Router();
const { requireAuth, optionalAuth } = require('../middleware/auth');
const c = require('../controllers/userController');

router.get('/:username', optionalAuth, c.getByUsername);
router.get('/:username/posts', optionalAuth, c.getPosts);
router.put('/me', requireAuth, c.update);
router.post('/:username/follow', requireAuth, c.toggleFollow);
router.get('/:username/followers', optionalAuth, c.followers);
router.get('/:username/following', optionalAuth, c.following);

module.exports = router;
