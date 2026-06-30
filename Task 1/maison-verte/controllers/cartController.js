const User = require('../models/User');
const Product = require('../models/Product');
const { softAuth } = require('../middleware/auth');

// GET /api/cart — returns cart from logged-in user, or session
exports.get = [softAuth, async (req, res, next) => {
  try {
    if (req.user) {
      const user = await User.findById(req.user.id).populate('cart.productId');
      return res.json(user.cart);
    }
    res.json(req.session.cart || []);
  } catch (err) { next(err); }
}];

// POST /api/cart — { productId, qty }
exports.add = [softAuth, async (req, res, next) => {
  try {
    const { productId, qty = 1 } = req.body;
    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    if (req.user) {
      const user = await User.findById(req.user.id);
      const existing = user.cart.find(i => i.productId.equals(productId));
      if (existing) existing.qty += qty;
      else user.cart.push({ productId, qty });
      await user.save();
      return res.json(user.cart);
    }

    req.session.cart = req.session.cart || [];
    const existing = req.session.cart.find(i => i.productId === productId);
    if (existing) existing.qty += qty;
    else req.session.cart.push({ productId, qty });
    res.json(req.session.cart);
  } catch (err) { next(err); }
}];

// PUT /api/cart/:productId — { qty }
exports.update = [softAuth, async (req, res, next) => {
  try {
    const { productId } = req.params;
    const { qty } = req.body;
    if (req.user) {
      const user = await User.findById(req.user.id);
      const item = user.cart.find(i => i.productId.equals(productId));
      if (!item) return res.status(404).json({ message: 'Item not in cart' });
      if (qty <= 0) user.cart = user.cart.filter(i => !i.productId.equals(productId));
      else item.qty = qty;
      await user.save();
      return res.json(user.cart);
    }
    req.session.cart = req.session.cart || [];
    const item = req.session.cart.find(i => i.productId === productId);
    if (!item) return res.status(404).json({ message: 'Item not in cart' });
    if (qty <= 0) req.session.cart = req.session.cart.filter(i => i.productId !== productId);
    else item.qty = qty;
    res.json(req.session.cart);
  } catch (err) { next(err); }
}];

// DELETE /api/cart/:productId
exports.remove = [softAuth, async (req, res, next) => {
  try {
    const { productId } = req.params;
    if (req.user) {
      const user = await User.findById(req.user.id);
      user.cart = user.cart.filter(i => !i.productId.equals(productId));
      await user.save();
      return res.json(user.cart);
    }
    req.session.cart = (req.session.cart || []).filter(i => i.productId !== productId);
    res.json(req.session.cart);
  } catch (err) { next(err); }
}];
