const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const { sequelize, User, Product } = require('./models');

// Routes Import
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const orderRoutes = require('./routes/orders');
const dashboardRoutes = require('./routes/dashboard');

const app = express();
const PORT = process.env.PORT || 3000;

// Standard Middlewares
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve frontend client static assets
app.use(express.static(path.join(__dirname, 'public')));

// Register API Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Fallback to index.html for Single Page Application routing compatibility
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Seed data function to ensure out-of-the-box premium experience
async function seedDatabase() {
  try {
    // 1. Seed Users if table is empty
    const userCount = await User.count();
    if (userCount === 0) {
      console.log('Seeding default User credentials...');
      const salt = await bcrypt.genSalt(10);
      
      const adminPassHash = await bcrypt.hash('admin123', salt);
      await User.create({
        username: 'admin',
        email: 'admin@aurastore.com',
        password: adminPassHash,
        role: 'Admin'
      });

      const userPassHash = await bcrypt.hash('user123', salt);
      await User.create({
        username: 'alex',
        email: 'alex@aurastore.com',
        password: userPassHash,
        role: 'User'
      });
      console.log('Default credentials loaded:');
      console.log('  Admin -> Username: admin, Password: admin123');
      console.log('  User  -> Username: alex,  Password: user123');
    }

    // 2. Seed Products if table is empty
    const productCount = await Product.count();
    if (productCount === 0) {
      console.log('Seeding product catalog...');
      await Product.bulkCreate([
        {
          name: 'Aura Space Keyboard',
          description: 'Mechanical keyboard with anodized aluminum body, hot-swappable custom linear switches, and ambient sound-damping sheets.',
          price: 189.99,
          imageUrl: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600&auto=format&fit=crop&q=80',
          category: 'Electronics',
          stock: 12
        },
        {
          name: 'Aura Nomad Pack',
          description: 'Friction-lock waterproof rolltop backpack constructed from recycled ballistic nylon. Features magnetic quick-release clasps.',
          price: 145.00,
          imageUrl: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600&auto=format&fit=crop&q=80',
          category: 'Apparel',
          stock: 18
        },
        {
          name: 'Aura Smart Glasses',
          description: 'Minimalist glasses engineered with dual-layered blue-light filtering lens technology and premium stainless steel structural frame.',
          price: 79.99,
          imageUrl: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=600&auto=format&fit=crop&q=80',
          category: 'Design',
          stock: 35
        },
        {
          name: 'Aura Hydro Vessel',
          description: 'Double-walled vacuum insulated flask with durable powder-coat finish, maintaining beverage temperature up to 24 hours.',
          price: 45.00,
          imageUrl: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=600&auto=format&fit=crop&q=80',
          category: 'Wellness',
          stock: 50
        },
        {
          name: 'Aura Wool Desk Pad',
          description: 'Premium merino wool felt desk mat providing tactile precision tracking and visual structural warmth to workspaces.',
          price: 59.00,
          imageUrl: 'https://images.unsplash.com/photo-1632292224971-0d45778b3002?w=600&auto=format&fit=crop&q=80',
          category: 'Design',
          stock: 25
        },
        {
          name: 'Aura Charger Stand',
          description: 'Multi-device magnetic Qi-wireless charging stand with floating alignment, constructed from aircraft-grade aluminum.',
          price: 119.00,
          imageUrl: 'https://images.unsplash.com/photo-1622445262465-2481c4574875?w=600&auto=format&fit=crop&q=80',
          category: 'Electronics',
          stock: 4
        },
        {
          name: 'Aura Ultrasonic Diffuser',
          description: 'Handcrafted ceramic aromatherapy diffuser emitting fine micro-mists using silent ultrasonic vibration technology.',
          price: 68.00,
          imageUrl: 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?w=600&auto=format&fit=crop&q=80',
          category: 'Wellness',
          stock: 22
        }
      ]);
      console.log('Product catalog seeded successfully!');
    }
  } catch (err) {
    console.error('Error seeding database:', err);
  }
}

// Synchronize database models and start listening
sequelize.sync({ force: false }) // Will not drop tables if they exist
  .then(async () => {
    console.log('Database synced successfully.');
    await seedDatabase();
    
    app.listen(PORT, () => {
      console.log(`===================================================`);
      console.log(`  AURA STORE SERVER RUNNING SUCCESSFULLY AT:        `);
      console.log(`  http://localhost:${PORT}                           `);
      console.log(`===================================================`);
    });
  })
  .catch(err => {
    console.error('Database connection synchronization failure:', err);
    process.exit(1);
  });
