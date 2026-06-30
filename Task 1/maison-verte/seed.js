require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('./models/Product');
const User = require('./models/User');

const products = [
  { name: 'Handloom Cotton Duvet Set', slug: 'handloom-cotton-duvet-set', category: 'linens', price: 285, badge: 'New',
    description: 'Pure cotton handwoven on pit looms in Varanasi. Stonewashed in small batches for that lived-in softness. Set includes duvet cover and two pillowcases. Naturally temperature-regulating.',
    images: ['/img/cotton_duvet.png'],
    material: '100% handloom cotton', maker: 'Bunkar Weaves, Varanasi', stock: 42 },
  { name: 'Hand-thrown Stoneware Vase', slug: 'hand-thrown-stoneware-vase', category: 'ceramics', price: 145,
    description: 'Wheel-thrown by Priya in her Khurja studio. Each piece carries the small irregularities of a human hand — no two are identical.',
    images: ['/img/stoneware_vase.png'], material: 'Glazed stoneware', maker: 'Priya Sharma, Khurja', stock: 18 },
  { name: 'Sheesham Wood Cutting Board', slug: 'sheesham-wood-cutting-board', category: 'ceramics', price: 78, badge: 'Last 12',
    description: 'Hand-carved from sustainably sourced Sheesham wood in Saharanpur. Finished with a food-safe coconut oil and beeswax blend.',
    images: ['/img/wood_cutting_board.png'], material: 'Indian Sheesham wood', maker: 'Gupta Woodcraft, Saharanpur', stock: 12 },
  { name: 'Tulsi & Eucalyptus Steam Bundle', slug: 'tulsi-eucalyptus-steam-bundle', category: 'botanicals', price: 32,
    description: 'A bundle of dried tulsi and eucalyptus branches for the shower. The steam releases natural essential oils and fills your space with calm.',
    images: ['/img/eucalyptus_bundle.png'], material: 'Dried tulsi & eucalyptus', maker: 'Aaranyam Botanicals, Auroville', stock: 65 },
  { name: 'Khadi Cotton Sheet Set', slug: 'khadi-cotton-sheet-set', category: 'linens', price: 215,
    description: 'Fitted sheet, flat sheet, and two pillowcases in hand-spun khadi cotton. Breathable in summer, insulating in winter.',
    images: ['/img/khadi_sheet.png'], material: '100% hand-spun khadi cotton', maker: 'Bunkar Weaves, Varanasi', stock: 30 },
  { name: 'Beeswax Pillar Candle', slug: 'beeswax-pillar-candle', category: 'apothecary', price: 38,
    description: 'Pure beeswax with a cotton wick. Burns clean for 60+ hours with a faint honey scent. Hand-poured in small batches in Kodaikanal.',
    images: ['/img/beeswax_candle.png'], material: 'Pure beeswax, cotton wick', maker: 'Nilgiri Apiary, Kodaikanal', stock: 80 },
  { name: 'Neem & Tulsi Soap', slug: 'neem-tulsi-soap', category: 'apothecary', price: 18,
    description: 'Cold-process soap cured for six weeks. Neem purifies, tulsi soothes. No palm oil, no synthetic fragrance. Made with traditional Ayurvedic wisdom.',
    images: ['/img/neem_soap.png'], material: 'Coconut oil, neem, tulsi', maker: 'Maison Verte Apothecary, Rishikesh', stock: 200 },
  { name: 'Potted Money Plant in Terracotta', slug: 'potted-money-plant-terracotta', category: 'botanicals', price: 95, badge: 'New',
    description: 'A thriving money plant in a hand-made Rajasthani terracotta pot. Shipped with care instructions and a hand-thrown saucer.',
    images: ['/img/money_plant.png'], material: 'Live plant, terracotta', maker: 'Aaranyam Botanicals, Auroville', stock: 14 },
  { name: 'Blue Pottery Dinner Plates, Set of 4', slug: 'blue-pottery-dinner-plates-set', category: 'ceramics', price: 168,
    description: 'Traditional Jaipur blue pottery plates with hand-painted floral motifs. Microwave safe. Sold in sets of four.',
    images: ['/img/blue_pottery_plates.png'], material: 'Blue pottery ceramic', maker: 'Kripal Singh Pottery, Jaipur', stock: 25 },
  { name: 'Handloom Cotton Throw Blanket', slug: 'handloom-cotton-throw-blanket', category: 'linens', price: 125,
    description: 'Heavyweight handloom cotton throw with hand-knotted fringe. Perfect for the foot of a bed or the arm of a chair.',
    images: ['/img/cotton_throw.png'], material: '100% handloom cotton', maker: 'Bunkar Weaves, Varanasi', stock: 38 },
];

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/maison_verte');
  console.log('✓ Connected — seeding…');
  await Product.deleteMany({});
  await Product.insertMany(products);
  console.log(`✓ Seeded ${products.length} products`);

  // Demo admin user
  await User.deleteMany({ email: 'hello@maisonverte.com' });
  await User.create({
    name: 'Maison Admin',
    email: 'hello@maisonverte.com',
    password: 'maison-admin-2024',
    role: 'admin'
  });
  console.log('✓ Demo admin: hello@maisonverte.com / maison-admin-2024');

  await mongoose.disconnect();
  console.log('✓ Done.');
  process.exit(0);
}

seed().catch(err => { console.error(err); process.exit(1); });
