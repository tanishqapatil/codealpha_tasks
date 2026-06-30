const Comment = require('../models/Comment');
const Post = require('../models/Post');

exports.create = async (req, res) => {
const { text, parentComment } = req.body;
if (!text || !text.trim()) return res.status(400).json({ error: 'Comment text required' });
const post = await Post.findById(req.params.id);
if (!post) return res.status(404).json({ error: 'Post not found' });
if (parentComment) {
const parent = await Comment.findById(parentComment);
if (!parent || parent.post.toString() !== post._id.toString()) {
return res.status(400).json({ error: 'Invalid parent comment' });
}
}
const comment = await Comment.create({
post: post._id,
author: req.user._id,
text: text.trim(),
parentComment: parentComment || null,
});
await comment.populate('author');
res.status(201).json({ comment: comment.toJSON({ currentUserId: req.user._id }) });
};

exports.remove = async (req, res) => {
const comment = await Comment.findById(req.params.id);
if (!comment) return res.status(404).json({ error: 'Comment not found' });
if (comment.author.toString() !== req.user._id.toString()) return res.status(403).json({ error: 'Not allowed' });
// Delete children too
await Comment.deleteMany({ $or: [{ _id: comment._id }, { parentComment: comment._id }] });
res.json({ ok: true });
};

exports.toggleLike = async (req, res) => {
const comment = await Comment.findById(req.params.id);
if (!comment) return res.status(404).json({ error: 'Comment not found' });
const userId = req.user._id.toString();
const idx = comment.likes.findIndex(id => id.toString() === userId);
if (idx >= 0) comment.likes.splice(idx, 1);
else comment.likes.push(req.user._id);
await comment.save();
res.json({ liked: idx < 0, likeCount: comment.likes.length });
};
