const User = require('../models/User');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const Follow = require('../models/Follow');

exports.getByUsername = async (req, res) => {
const user = await User.findOne({ username: req.params.username.toLowerCase() });
if (!user) return res.status(404).json({ error: 'User not found' });
const currentUserId = req.user ? req.user._id : null;
const [followersCount, followingCount, isFollowing] = await Promise.all([
Follow.countDocuments({ following: user._id }),
Follow.countDocuments({ follower: user._id }),
currentUserId ? Follow.exists({ follower: currentUserId, following: user._id }) : false,
]);
res.json({
user: user.toSafeJSON(),
followersCount,
followingCount,
isFollowing: !!isFollowing,
isSelf: currentUserId && currentUserId.toString() === user._id.toString(),
});
};

exports.getPosts = async (req, res) => {
const user = await User.findOne({ username: req.params.username.toLowerCase() });
if (!user) return res.status(404).json({ error: 'User not found' });
const posts = await Post.find({ author: user._id }).sort({ createdAt: -1 }).populate('author');
const ids = posts.map(p => p._id);
const counts = await Comment.aggregate([
{ $match: { post: { $in: ids } } },
{ $group: { _id: '$post', count: { $sum: 1 } } },
]);
const map = new Map(counts.map(c => [c._id.toString(), c.count]));
const currentUserId = req.user ? req.user._id : null;
res.json({ posts: posts.map(p => p.toJSON({ currentUserId, commentCount: map.get(p._id.toString()) || 0 })) });
};

exports.update = async (req, res) => {
const { displayName, bio, avatarUrl, bannerUrl } = req.body;
const u = req.user;
if (typeof displayName === 'string') u.displayName = displayName.slice(0, 40);
if (typeof bio === 'string') u.bio = bio.slice(0, 200);
if (typeof avatarUrl === 'string') u.avatarUrl = avatarUrl.slice(0, 500);
if (typeof bannerUrl === 'string') u.bannerUrl = bannerUrl.slice(0, 500);
await u.save();
res.json({ user: u.toSafeJSON() });
};

exports.toggleFollow = async (req, res) => {
const target = await User.findOne({ username: req.params.username.toLowerCase() });
if (!target) return res.status(404).json({ error: 'User not found' });
if (target._id.toString() === req.user._id.toString()) return res.status(400).json({ error: 'Cannot follow yourself' });
const existing = await Follow.findOne({ follower: req.user._id, following: target._id });
if (existing) {
await existing.deleteOne();
return res.json({ following: false });
}
await Follow.create({ follower: req.user._id, following: target._id });
res.json({ following: true });
};

exports.followers = async (req, res) => {
const user = await User.findOne({ username: req.params.username.toLowerCase() });
if (!user) return res.status(404).json({ error: 'User not found' });
const follows = await Follow.find({ following: user._id }).populate('follower');
res.json({ users: follows.map(f => f.follower.toSafeJSON()) });
};

exports.following = async (req, res) => {
const user = await User.findOne({ username: req.params.username.toLowerCase() });
if (!user) return res.status(404).json({ error: 'User not found' });
const follows = await Follow.find({ follower: user._id }).populate('following');
res.json({ users: follows.map(f => f.following.toSafeJSON()) });
};
