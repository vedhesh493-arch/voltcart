import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import dns from 'dns';
import { User } from './models/User.js';
import { Product } from './models/Product.js';
import { Order } from './models/Order.js';
import { seedDatabase } from './data/seed.js';
import { getJwtSecret, requireAuth, requireRole } from './middleware/auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

const VALID_CATEGORIES = ['mobiles', 'laptops', 'audio', 'wearables', 'accessories'];
const VALID_ORDER_STATUSES = ['Placed', 'Shipped', 'Delivered'];
const LOW_STOCK_THRESHOLD = 5;

app.use(
  cors({
    origin: FRONTEND_URL,
    credentials: true,
  })
);
app.use(express.json());
app.use('/images', express.static(path.join(__dirname, 'public', 'images')));

function signUserToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name, role: user.role },
    getJwtSecret(),
    { expiresIn: '24h' }
  );
}

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

async function getNextSequenceId(model, prefix, startNumber) {
  const docs = await model.find({}, { id: 1, _id: 0 }).lean();
  let maxNum = startNumber - 1;
  for (const doc of docs) {
    if (typeof doc.id === 'string' && doc.id.startsWith(prefix)) {
      const parsed = Number.parseInt(doc.id.slice(prefix.length), 10);
      if (Number.isFinite(parsed) && parsed > maxNum) {
        maxNum = parsed;
      }
    }
  }
  return `${prefix}${maxNum + 1}`;
}

// Health check with database status
app.get('/api/health', (_req, res) => {
  const dbStates = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  const database = dbStates[mongoose.connection.readyState] || 'unknown';
  const isConnected = database === 'connected';

  res.status(isConnected ? 200 : 503).json({
    status: isConnected ? 'ok' : 'degraded',
    service: 'VoltCart API',
    database,
    timestamp: new Date().toISOString(),
  });
});

// Auth: Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password, role } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).lean();
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const passwordValid = await bcrypt.compare(String(password), user.passwordHash);
    if (!passwordValid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (role && user.role !== role) {
      return res.status(403).json({
        error: `This account is registered as ${user.role}, not ${role}`,
      });
    }

    const token = signUserToken(user);
    return res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    return res.status(500).json({ error: 'Authentication failed' });
  }
});

// Auth: Register (Customers only; Admin registration is blocked)
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body || {};

    if (role && role !== 'customer') {
      return res.status(403).json({ error: 'Admin registration is not allowed' });
    }

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }

    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const exists = await User.findOne({ email: normalizedEmail }).lean();
    if (exists) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const newUser = await User.create({
      id: `usr-cust-${Date.now()}`,
      name: String(name).trim(),
      email: normalizedEmail,
      passwordHash,
      role: 'customer',
      createdAt: new Date(),
    });

    const token = signUserToken(newUser);
    return res.status(201).json({ token, user: sanitizeUser(newUser) });
  } catch (err) {
    return res.status(500).json({ error: 'Registration failed' });
  }
});

// Auth: Current user
app.get('/api/auth/me', requireAuth, async (req, res) => {
  try {
    const user = await User.findOne({ id: req.user.id }).lean();
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.json({ user: sanitizeUser(user) });
  } catch {
    return res.status(500).json({ error: 'Failed to load user' });
  }
});

// Products: List (with optional category and search query)
app.get('/api/products', requireAuth, async (req, res) => {
  try {
    const { category, search } = req.query;
    const query = {};

    if (category && category !== 'all') {
      query.category = String(category).toLowerCase();
    }

    let results = await Product.find(query).lean();

    if (search) {
      const q = String(search).trim().toLowerCase();
      results = results.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.specs.some((s) => s.toLowerCase().includes(q))
      );
    }

    return res.json({ products: results });
  } catch {
    return res.status(500).json({ error: 'Failed to load products' });
  }
});

// Products: Create (Admin only)
app.post('/api/products', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const { name, category, price, stock, specs, description, image } = req.body || {};

    if (!name || !category || price === undefined || stock === undefined) {
      return res.status(400).json({ error: 'Name, category, price, and stock are required' });
    }

    const normalizedCategory = String(category).toLowerCase();
    if (!VALID_CATEGORIES.includes(normalizedCategory)) {
      return res.status(400).json({ error: `Category must be one of: ${VALID_CATEGORIES.join(', ')}` });
    }

    const parsedPrice = Number(price);
    const parsedStock = Number(stock);
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      return res.status(400).json({ error: 'Price must be a positive number' });
    }
    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      return res.status(400).json({ error: 'Stock must be a non-negative integer' });
    }

    const parsedSpecs = Array.isArray(specs)
      ? specs.map((s) => String(s).trim()).filter(Boolean)
      : String(specs || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

    const defaultImageByCategory = {
      mobiles: '/images/voltphone-x15.svg',
      laptops: '/images/aerobook-16.svg',
      audio: '/images/sonicwave-buds.svg',
      wearables: '/images/chronopulse-s4.svg',
      accessories: '/images/gan-charger.svg',
    };

    const nextId = await getNextSequenceId(Product, 'prod-', 13);
    const newProduct = await Product.create({
      id: nextId,
      name: String(name).trim(),
      category: normalizedCategory,
      price: Math.round(parsedPrice * 100) / 100,
      stock: parsedStock,
      image: image && String(image).trim() ? String(image).trim() : defaultImageByCategory[normalizedCategory],
      specs: parsedSpecs.length > 0 ? parsedSpecs : ['Standard Edition'],
      description: description ? String(description).trim() : 'High-performance VoltCart electronics hardware.',
    });

    return res.status(201).json({ product: newProduct.toObject() });
  } catch {
    return res.status(500).json({ error: 'Failed to create product' });
  }
});

// Products: Update (Admin only)
app.put('/api/products/:id', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const { name, category, price, stock, specs, description, image } = req.body || {};
    const updates = {};

    if (name !== undefined) updates.name = String(name).trim();
    if (category !== undefined) {
      const normalizedCategory = String(category).toLowerCase();
      if (!VALID_CATEGORIES.includes(normalizedCategory)) {
        return res.status(400).json({ error: `Category must be one of: ${VALID_CATEGORIES.join(', ')}` });
      }
      updates.category = normalizedCategory;
    }
    if (price !== undefined) {
      const parsedPrice = Number(price);
      if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
        return res.status(400).json({ error: 'Price must be a positive number' });
      }
      updates.price = Math.round(parsedPrice * 100) / 100;
    }
    if (stock !== undefined) {
      const parsedStock = Number(stock);
      if (!Number.isInteger(parsedStock) || parsedStock < 0) {
        return res.status(400).json({ error: 'Stock must be a non-negative integer' });
      }
      updates.stock = parsedStock;
    }
    if (specs !== undefined) {
      updates.specs = Array.isArray(specs)
        ? specs.map((s) => String(s).trim()).filter(Boolean)
        : String(specs)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
    }
    if (description !== undefined) updates.description = String(description).trim();
    if (image !== undefined && String(image).trim()) updates.image = String(image).trim();

    const product = await Product.findOneAndUpdate(
      { id: req.params.id },
      { $set: updates },
      { new: true }
    ).lean();

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    return res.json({ product });
  } catch {
    return res.status(500).json({ error: 'Failed to update product' });
  }
});

// Products: Delete (Admin only)
app.delete('/api/products/:id', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const deleted = await Product.findOneAndDelete({ id: req.params.id }).lean();
    if (!deleted) {
      return res.status(404).json({ error: 'Product not found' });
    }
    return res.json({ deleted });
  } catch {
    return res.status(500).json({ error: 'Failed to delete product' });
  }
});

// Orders: List (Admin sees all; Customer sees own)
app.get('/api/orders', requireAuth, async (req, res) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { userId: req.user.id };
    const orders = await Order.find(filter).sort({ createdAt: -1 }).lean();
    return res.json({ orders });
  } catch {
    return res.status(500).json({ error: 'Failed to load orders' });
  }
});

// Orders: Place new order (Customer)
app.post('/api/orders', requireAuth, requireRole('customer'), async (req, res) => {
  try {
    const { customerName, address, items } = req.body || {};

    if (!customerName || !String(customerName).trim()) {
      return res.status(400).json({ error: 'Customer name is required' });
    }
    if (!address || !String(address).trim()) {
      return res.status(400).json({ error: 'Shipping address is required' });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Order must include at least one item' });
    }

    const decremented = [];
    const orderItems = [];
    let total = 0;

    try {
      for (const item of items) {
        const qty = Number(item.quantity);
        if (!Number.isInteger(qty) || qty <= 0) {
          return res.status(400).json({ error: 'Invalid item quantity' });
        }

        const existing = await Product.findOne({ id: item.productId }).lean();
        if (!existing) {
          for (const d of decremented) {
            await Product.updateOne({ id: d.id }, { $inc: { stock: d.qty } });
          }
          return res.status(404).json({ error: `Product not found: ${item.productId}` });
        }

        const updatedProduct = await Product.findOneAndUpdate(
          { id: item.productId, stock: { $gte: qty } },
          { $inc: { stock: -qty } },
          { new: true }
        ).lean();

        if (!updatedProduct) {
          for (const d of decremented) {
            await Product.updateOne({ id: d.id }, { $inc: { stock: d.qty } });
          }
          return res.status(400).json({
            error: `Insufficient stock for ${existing.name} (available: ${existing.stock})`,
          });
        }

        decremented.push({ id: updatedProduct.id, qty });
        total += updatedProduct.price * qty;
        orderItems.push({
          productId: updatedProduct.id,
          name: updatedProduct.name,
          category: updatedProduct.category,
          price: updatedProduct.price,
          quantity: qty,
        });
      }

      const nextOrderId = await getNextSequenceId(Order, 'ORD-', 1001);
      const newOrder = await Order.create({
        id: nextOrderId,
        userId: req.user.id,
        customerName: String(customerName).trim(),
        address: String(address).trim(),
        items: orderItems,
        total: Math.round(total * 100) / 100,
        status: 'Placed',
        createdAt: new Date(),
      });

      return res.status(201).json({ order: newOrder.toObject() });
    } catch (innerErr) {
      for (const d of decremented) {
        await Product.updateOne({ id: d.id }, { $inc: { stock: d.qty } });
      }
      throw innerErr;
    }
  } catch {
    return res.status(500).json({ error: 'Failed to place order' });
  }
});

// Orders: Update status (Admin only)
app.patch('/api/orders/:id/status', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const { status } = req.body || {};
    if (!VALID_ORDER_STATUSES.includes(status)) {
      return res.status(400).json({
        error: `Invalid status. Must be one of: ${VALID_ORDER_STATUSES.join(', ')}`,
      });
    }

    const order = await Order.findOneAndUpdate(
      { id: req.params.id },
      { $set: { status } },
      { new: true }
    ).lean();

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    return res.json({ order });
  } catch {
    return res.status(500).json({ error: 'Failed to update order status' });
  }
});

// Admin: Dashboard stats
app.get('/api/admin/stats', requireAuth, requireRole('admin'), async (_req, res) => {
  try {
    const [orders, lowStockProducts] = await Promise.all([
      Order.find().lean(),
      Product.find({ stock: { $lte: LOW_STOCK_THRESHOLD } })
        .sort({ stock: 1 })
        .lean(),
    ]);

    const totalRevenue = orders.reduce((sum, order) => sum + order.total, 0);
    const orderCount = orders.length;

    const categoryTotals = VALID_CATEGORIES.reduce((acc, cat) => {
      acc[cat] = { category: cat, revenue: 0, units: 0 };
      return acc;
    }, {});

    for (const order of orders) {
      for (const item of order.items) {
        const cat = categoryTotals[item.category] ? item.category : 'accessories';
        categoryTotals[cat].revenue += item.price * item.quantity;
        categoryTotals[cat].units += item.quantity;
      }
    }

    const salesByCategory = Object.values(categoryTotals);

    return res.json({
      totalRevenue,
      orderCount,
      salesByCategory,
      lowStockProducts,
    });
  } catch {
    return res.status(500).json({ error: 'Failed to compute admin stats' });
  }
});

async function startServer() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.error('Error: MONGODB_URI environment variable is missing.');
    process.exit(1);
  }

  try {
    if (mongoUri.startsWith('mongodb+srv://')) {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
    }
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB');
    await seedDatabase();
    console.log('Database seed check complete');

    app.listen(PORT, () => {
      console.log(`VoltCart API listening on port ${PORT} (CORS allowed: ${FRONTEND_URL})`);
    });
  } catch (err) {
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
  }
}

startServer();
