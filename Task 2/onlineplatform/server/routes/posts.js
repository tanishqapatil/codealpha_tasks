const router = require('express').Router();
const { requireAuth, optionalAuth } = require('../middleware/auth');
const postController = require('../controllers/postController');
const commentController = require('../controllers/commentController');

router.get('/', optionalAuth, postController.list);
router.get('/:id', optionalAuth, postController.get);
router.post('/', requireAuth, postController.create);
router.delete('/:id', requireAuth, postController.remove);
router.post('/:id/like', requireAuth, postController.toggleLike);
router.get('/:id/comments', optionalAuth, postController.comments);
router.post('/:id/comments', requireAuth, commentController.create);

module.exports = router;
