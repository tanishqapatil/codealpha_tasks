const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  orderNumber: { type: String, required: true, unique: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  items: [{
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: String,
    price: Number,
    qty: { type: Number, required: true, min: 1 }
  }],
  shippingAddress: {
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    address: { type: String, required: true },
    city: { type: String, required: true },
    zip: { type: String, required: true },
    country: { type: String, required: true }
  },
  email: { type: String, required: true },
  subtotal: { type: Number, required: true, min: 0 },
  shipping: { type: Number, default: 0, min: 0 },
  total: { type: Number, required: true, min: 0 },
  status: {
    type: String,
    enum: ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'],
    default: 'Pending',
    index: true
  }
}, { timestamps: true });

orderSchema.pre('validate', function(next) {
  if (!this.orderNumber) {
    this.orderNumber = 'MV-' + new Date().getFullYear() + '-' +
      Math.floor(1000 + Math.random() * 9000);
  }
  if (this.items && this.subtotal != null) {
    this.shipping = this.subtotal >= 75 ? 0 : 8;
    this.total = this.subtotal + this.shipping;
  }
  next();
});

module.exports = mongoose.model('Order', orderSchema);
