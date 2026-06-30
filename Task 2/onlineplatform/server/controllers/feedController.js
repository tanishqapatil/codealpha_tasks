const Post = require('../models/Post');
const Follow = require('../models/Follow');
const Comment = require('../models/Comment');

async function attachCommentCounts(posts, currentUserId) {
const ids = posts.map(p => p._id);
const counts = await Comment.aggregate([
{ $match: { post: { $in: ids } } },
{ $group: { _id: '$post', count: { $sum: 1 } } },
]);
const map = new Map(counts.map(c => [c._id.toString(), c.count]));
return posts.map(p => p.toJSON({
currentUserId,
commentCount: map.get(p._id.toString()) || 0,
}));
}

// Personalized feed: posts from people I follow + my own
exports.following = async (req, res) => {
const follows = await Follow.find({ follower: req.user._id }).select('following');
const ids = follows.map(f => f.following);
ids.push(req.user._id);
const posts = await Post.find({ author: { $in: ids } })
.sort({ createdAt: -1 })
.limit(50)
.populate('author');
res.json({ posts: await attachCommentCounts(posts, req.user._id) });
};

// Global / explore feed
exports.explore = async (req, res) => {
const posts = await Post.find()
.sort({ createdAt: -1 })
.limit(50)
.populate('author');
const currentUserId = req.user ? req.user._id : null;
res.json({ posts: await attachCommentCounts(posts, currentUserId) });
};
