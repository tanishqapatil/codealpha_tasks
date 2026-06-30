const jwt = require('jsonwebtoken');
const User = require('../models/User');

async function requireAuth(req, res, next) {
try {
const token = req.cookies?.plume_token;
if (!token) return res.status(401).json({ error: 'Authentication required' });
const payload = jwt.verify(token, process.env.JWT_SECRET);
const user = await User.findById(payload.userId);
if (!user) return res.status(401).json({ error: 'Invalid session' });
req.user = user;
next();
} catch (e) {
return res.status(401).json({ error: 'Invalid or expired session' });
}
}

function optionalAuth(req, res, next) {
const token = req.cookies?.plume_token;
if (!token) return next();
try {
const payload = jwt.verify(token, process.env.JWT_SECRET);
User.findById(payload.userId).then(user => {
if (user) req.user = user;
next();
}).catch(() => next());
} catch (e) {
next();
}
}

module.exports = { requireAuth, optionalAuth };
