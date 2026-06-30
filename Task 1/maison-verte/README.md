# Maison Verte
A premium natural-home-goods storefront — Express + MongoDB + vanilla JS frontend.

Brand. Linen, ceramics, botanicals, apothecary. Made slowly by named makers.

Stack. Express 4, Mongoose 8, JWT auth + sessions for cart, bcrypt-hashedpasswords, vanilla JS frontend (no framework, no build step).

## Quick start
```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env

# edit .env — set MONGODB_URI, JWT_SECRET, SESSION_SECRET
# 3. Make sure MongoDB is running locally, or use MongoDB Atlas

# 4. Seed the database (10 products + demo admin user)
npm run seed

# 5. Start the server
npm run dev
# → http://localhost:4000
```

## Demo credentials
After seeding:

Email: hello@maisonverte.com
Password: maison-admin-2024
