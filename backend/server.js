import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createInitialStore } from './data/store.js';
import { getJwtSecret, requireAuth, requireRole } from './middleware/auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

const store = createInitialStore();
let nextOrderNumber = 1004;
let nextProductNumber = 13;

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

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'VoltCart API',
    timestamp: new Date().toISOString(),
  });
});

// Auth: Login
app.post('/api/auth/login', async (req, res) => {
  const { email, password, role } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const user = store.users.find((u) => u.email === normalizedEmail);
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
});

// Auth: Register (Customers only; Admin registration is blocked)
app.post('/api/auth/register', async (req, res) => {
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
  const exists = store.users.some((u) => u.email === normalizedEmail);
  if (exists) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }

  const passwordHash = await bcrypt.hash(String(password), 10);
  const newUser = {
    id: `usr-cust-${Date.now()}`,
    name: String(name).trim(),
    email: normalizedEmail,
    passwordHash,
    role: 'customer',
    createdAt: new Date().toISOString(),
  };

  store.users.push(newUser);
  const token = signUserToken(newUser);
  return res.status(201).json({ token, user: sanitizeUser(newUser) });
});

// Auth: Current user
app.get('/api/auth/me', requireAuth, (req, res) => {
  const user = store.users.find((u) => u.id === req.user.id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  return res.json({ user: sanitizeUser(user) });
});

// Products: List (with optional category and search query)
app.get('/api/products', requireAuth, (req, res) => {
  const { category, search } = req.query;
  let results = [...store.products];

  if (category && category !== 'all') {
    results = results.filter((p) => p.category === String(category).toLowerCase());
  }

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
});

// Products: Create (Admin only)
app.post('/api/products', requireAuth, requireRole('admin'), (req, res) => {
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

  const newProduct = {
    id: `prod-${nextProductNumber++}`,
    name: String(name).trim(),
    category: normalizedCategory,
    price: Math.round(parsedPrice * 100) / 100,
    stock: parsedStock,
    image: image && String(image).trim() ? String(image).trim() : defaultImageByCategory[normalizedCategory],
    specs: parsedSpecs.length > 0 ? parsedSpecs : ['Standard Edition'],
    description: description ? String(description).trim() : 'High-performance VoltCart electronics hardware.',
  };

  store.products.unshift(newProduct);
  return res.status(201).json({ product: newProduct });
});

// Products: Update (Admin only)
app.put('/api/products/:id', requireAuth, requireRole('admin'), (req, res) => {
  const product = store.products.find((p) => p.id === req.params.id);
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }

  const { name, category, price, stock, specs, description, image } = req.body || {};

  if (name !== undefined) product.name = String(name).trim();
  if (category !== undefined) {
    const normalizedCategory = String(category).toLowerCase();
    if (!VALID_CATEGORIES.includes(normalizedCategory)) {
      return res.status(400).json({ error: `Category must be one of: ${VALID_CATEGORIES.join(', ')}` });
    }
    product.category = normalizedCategory;
  }
  if (price !== undefined) {
    const parsedPrice = Number(price);
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      return res.status(400).json({ error: 'Price must be a positive number' });
    }
    product.price = Math.round(parsedPrice * 100) / 100;
  }
  if (stock !== undefined) {
    const parsedStock = Number(stock);
    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      return res.status(400).json({ error: 'Stock must be a non-negative integer' });
    }
    product.stock = parsedStock;
  }
  if (specs !== undefined) {
    product.specs = Array.isArray(specs)
      ? specs.map((s) => String(s).trim()).filter(Boolean)
      : String(specs)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
  }
  if (description !== undefined) product.description = String(description).trim();
  if (image !== undefined && String(image).trim()) product.image = String(image).trim();

  return res.json({ product });
});

// Products: Delete (Admin only)
app.delete('/api/products/:id', requireAuth, requireRole('admin'), (req, res) => {
  const index = store.products.findIndex((p) => p.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Product not found' });
  }
  const [deleted] = store.products.splice(index, 1);
  return res.json({ deleted });
});

// Orders: List (Admin sees all; Customer sees own)
app.get('/api/orders', requireAuth, (req, res) => {
  const orders =
    req.user.role === 'admin'
      ? [...store.orders]
      : store.orders.filter((o) => o.userId === req.user.id);

  orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return res.json({ orders });
});

// Orders: Place new order (Customer)
app.post('/api/orders', requireAuth, requireRole('customer'), (req, res) => {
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

  const resolvedItems = [];
  let total = 0;

  for (const item of items) {
    const qty = Number(item.quantity);
    if (!Number.isInteger(qty) || qty <= 0) {
      return res.status(400).json({ error: 'Invalid item quantity' });
    }
    const product = store.products.find((p) => p.id === item.productId);
    if (!product) {
      return res.status(404).json({ error: `Product not found: ${item.productId}` });
    }
    if (product.stock < qty) {
      return res.status(400).json({
        error: `Insufficient stock for ${product.name} (available: ${product.stock})`,
      });
    }
    resolvedItems.push({
      product,
      quantity: qty,
    });
  }

  const orderItems = resolvedItems.map(({ product, quantity }) => {
    product.stock -= quantity;
    total += product.price * quantity;
    return {
      productId: product.id,
      name: product.name,
      category: product.category,
      price: product.price,
      quantity,
    };
  });

  const newOrder = {
    id: `ORD-${nextOrderNumber++}`,
    userId: req.user.id,
    customerName: String(customerName).trim(),
    address: String(address).trim(),
    items: orderItems,
    total: Math.round(total * 100) / 100,
    status: 'Placed',
    createdAt: new Date().toISOString(),
  };

  store.orders.unshift(newOrder);
  return res.status(201).json({ order: newOrder });
});

// Orders: Update status (Admin only)
app.patch('/api/orders/:id/status', requireAuth, requireRole('admin'), (req, res) => {
  const { status } = req.body || {};
  if (!VALID_ORDER_STATUSES.includes(status)) {
    return res.status(400).json({
      error: `Invalid status. Must be one of: ${VALID_ORDER_STATUSES.join(', ')}`,
    });
  }

  const order = store.orders.find((o) => o.id === req.params.id);
  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }

  order.status = status;
  return res.json({ order });
});

// Admin: Dashboard stats
app.get('/api/admin/stats', requireAuth, requireRole('admin'), (_req, res) => {
  const totalRevenue = store.orders.reduce((sum, order) => sum + order.total, 0);
  const orderCount = store.orders.length;

  const categoryTotals = VALID_CATEGORIES.reduce((acc, cat) => {
    acc[cat] = { category: cat, revenue: 0, units: 0 };
    return acc;
  }, {});

  for (const order of store.orders) {
    for (const item of order.items) {
      const cat = categoryTotals[item.category] ? item.category : 'accessories';
      categoryTotals[cat].revenue += item.price * item.quantity;
      categoryTotals[cat].units += item.quantity;
    }
  }

  const salesByCategory = Object.values(categoryTotals);
  const lowStockProducts = store.products
    .filter((p) => p.stock <= LOW_STOCK_THRESHOLD)
    .sort((a, b) => a.stock - b.stock);

  return res.json({
    totalRevenue,
    orderCount,
    salesByCategory,
    lowStockProducts,
  });
});

app.listen(PORT, () => {
  console.log(`VoltCart API listening on port ${PORT} (CORS allowed: ${FRONTEND_URL})`);
});
