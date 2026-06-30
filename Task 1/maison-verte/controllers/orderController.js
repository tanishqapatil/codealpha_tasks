const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const { requireAuth } = require('../middleware/auth');

exports.list = [requireAuth, async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user.id }).populate('items.product').sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) { next(err); }
}];

exports.getOne = [requireAuth, async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).populate('items.product');
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.user && order.user.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not your order' });
    }
    res.json(order);
  } catch (err) { next(err); }
}];

exports.create = [requireAuth, async (req, res, next) => {
  try {
    const { items: rawItems, shippingAddress, email } = req.body;
    if (!rawItems?.length) return res.status(400).json({ message: 'Cart is empty' });

    // Hydrate products and compute subtotal server-side (never trust client prices)
    const items = [];
    let subtotal = 0;
    for (const item of rawItems) {
      const product = await Product.findById(item.productId || item.product);
      if (!product) continue;
      const qty = Math.max(1, item.qty);
      items.push({ product: product._id, name: product.name, price: product.price, qty });
      subtotal += product.price * qty;
    }
    if (items.length === 0) return res.status(400).json({ message: 'No valid items' });

    const order = await Order.create({
      user: req.user?.id,
      email,
      items,
      shippingAddress,
      subtotal
    });

    // Clear cart
    if (req.user) {
      await User.findByIdAndUpdate(req.user.id, { $set: { cart: [] } });
    }

    res.status(201).json(order);
  } catch (err) { next(err); }
}];
