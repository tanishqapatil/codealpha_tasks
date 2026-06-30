const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true },
  description: { type: String, required: true },
  category: {
    type: String,
    required: true,
    enum: ['linens', 'ceramics', 'botanicals', 'apothecary'],
    index: true
  },
  price: { type: Number, required: true, min: 0 },
  badge: { type: String, enum: ['New', 'Last 12', 'Bestseller', null], default: null },
  images: [{ type: String, required: true }],
  material: { type: String, default: '' },
  maker: { type: String, default: '' },
  stock: { type: Number, default: 100, min: 0 },
  isActive: { type: Boolean, default: true, index: true }
}, { timestamps: true });

productSchema.index({ name: 'text', description: 'text' });

module.exports = mongoose.model('Product', productSchema);
