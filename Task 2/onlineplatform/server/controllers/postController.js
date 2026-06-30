const Post = require('../models/Post');
const Comment = require('../models/Comment');

exports.list = async (req, res) => {
const posts = await Post.find().sort({ createdAt: -1 }).limit(50).populate('author');
const ids = posts.map(p => p._id);
const counts = await Comment.aggregate([
{ $match: { post: { $in: ids } } },
{ $group: { _id: '$post', count: { $sum: 1 } } },
]);
const map = new Map(counts.map(c => [c._id.toString(), c.count]));
const currentUserId = req.user ? req.user._id : null;
res.json({ posts: posts.map(p => p.toJSON({ currentUserId, commentCount: map.get(p._id.toString()) || 0 })) });
};

exports.get = async (req, res) => {
const post = await Post.findById(req.params.id).populate('author');
if (!post) return res.status(404).json({ error: 'Post not found' });
const count = await Comment.countDocuments({ post: post._id });
const currentUserId = req.user ? req.user._id : null;
res.json({ post: post.toJSON({ currentUserId, commentCount: count }) });
};

exports.create = async (req, res) => {
const { text, imageUrl } = req.body;
if (!text || !text.trim()) return res.status(400).json({ error: 'Post text is required' });
const post = await Post.create({ author: req.user._id, text: text.trim(), imageUrl: imageUrl || '' });
await post.populate('author');
res.status(201).json({ post: post.toJSON({ currentUserId: req.user._id, commentCount: 0 }) });
};

exports.remove = async (req, res) => {
const post = await Post.findById(req.params.id);
if (!post) return res.status(404).json({ error: 'Post not found' });
if (post.author.toString() !== req.user._id.toString()) return res.status(403).json({ error: 'Not allowed' });
await Comment.deleteMany({ post: post._id });
await post.deleteOne();
res.json({ ok: true });
};

exports.toggleLike = async (req, res) => {
const post = await Post.findById(req.params.id);
if (!post) return res.status(404).json({ error: 'Post not found' });
const userId = req.user._id.toString();
const idx = post.likes.findIndex(id => id.toString() === userId);
if (idx >= 0) post.likes.splice(idx, 1);
else post.likes.push(req.user._id);
await post.save();
res.json({ liked: idx < 0, likeCount: post.likes.length });
};

exports.comments = async (req, res) => {
const comments = await Comment.find({ post: req.params.id })
.sort({ createdAt: 1 })
.populate('author');
const currentUserId = req.user ? req.user._id : null;
res.json({ comments: comments.map(c => c.toJSON({ currentUserId })) });
};
