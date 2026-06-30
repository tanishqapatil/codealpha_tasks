const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

function issueCookie(res, user) {
const token = jwt.sign({ userId: user._id.toString() }, process.env.JWT_SECRET, { expiresIn: '30d' });
const isProd = process.env.NODE_ENV === 'production';
res.cookie('plume_token', token, {
httpOnly: true,
sameSite: 'strict',
secure: isProd,
maxAge: 30 * 24 * 60 * 60 * 1000,
});
}

exports.register = async (req, res) => {
const { username, email, password, displayName } = req.body;
if (!username || !email || !password) return res.status(400).json({ error: 'Missing fields' });
if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });
const exists = await User.findOne({ $or: [{ email }, { username: username.toLowerCase() }] });
if (exists) return res.status(409).json({ error: 'Username or email already in use' });
const passwordHash = await bcrypt.hash(password, 12);
const user = await User.create({ username, email, passwordHash, displayName: displayName || '' });
issueCookie(res, user);
res.status(201).json({ user: user.toSafeJSON() });
};

exports.login = async (req, res) => {
const { email, password } = req.body;
const user = await User.findOne({ email: (email || '').toLowerCase() });
if (!user) return res.status(401).json({ error: 'Invalid credentials' });
const ok = await bcrypt.compare(password, user.passwordHash);
if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
issueCookie(res, user);
res.json({ user: user.toSafeJSON() });
};

exports.logout = (req, res) => {
res.clearCookie('plume_token');
res.json({ ok: true });
};

exports.me = (req, res) => {
res.json({ user: req.user ? req.user.toSafeJSON() : null });
};
