import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Product } from '../models/Product.js';
import { Order } from '../models/Order.js';

const SALT_ROUNDS = 10;

export async function seedDatabase() {
  const demoUsers = [
    {
      id: 'usr-cust-1',
      name: process.env.DEMO_CUSTOMER_1_NAME || 'Alex Mercer',
      email: (process.env.DEMO_CUSTOMER_1_EMAIL || 'alex@voltcart.io').toLowerCase(),
      password: process.env.DEMO_CUSTOMER_1_PASSWORD || 'customer123',
      role: 'customer',
      createdAt: new Date('2026-12-01T10:00:00.000Z'),
    },
    {
      id: 'usr-cust-2',
      name: process.env.DEMO_CUSTOMER_2_NAME || 'Maya Lin',
      email: (process.env.DEMO_CUSTOMER_2_EMAIL || 'maya@voltcart.io').toLowerCase(),
      password: process.env.DEMO_CUSTOMER_2_PASSWORD || 'customer456',
      role: 'customer',
      createdAt: new Date('2026-12-03T14:30:00.000Z'),
    },
    {
      id: 'usr-admin-1',
      name: process.env.DEMO_ADMIN_NAME || 'VoltAdmin',
      email: (process.env.DEMO_ADMIN_EMAIL || 'admin@voltcart.io').toLowerCase(),
      password: process.env.DEMO_ADMIN_PASSWORD || 'admin123',
      role: 'admin',
      createdAt: new Date('2026-11-20T09:00:00.000Z'),
    },
  ];

  for (const u of demoUsers) {
    const existing = await User.findOne({ email: u.email }).lean();
    if (!existing) {
      const passwordHash = await bcrypt.hash(u.password, SALT_ROUNDS);
      await User.create({
        id: u.id,
        name: u.name,
        email: u.email,
        passwordHash,
        role: u.role,
        createdAt: u.createdAt,
      });
    }
  }

  const initialProducts = [
    {
      id: 'prod-1',
      name: 'VoltPhone X15 Pro',
      category: 'mobiles',
      price: 999,
      stock: 14,
      image: '/images/voltphone-x15.svg',
      specs: ['6.7" LTPO OLED 120Hz', 'Snapdragon 8 Gen 4', '256GB UFS 4.0', '5000mAh / 80W'],
      description: 'Flagship titanium smartphone with pro triple-lens optics and all-day battery.',
    },
    {
      id: 'prod-2',
      name: 'NovaFold Z7',
      category: 'mobiles',
      price: 1499,
      stock: 4,
      image: '/images/novafold-z7.svg',
      specs: ['7.6" Foldable AMOLED', '12GB LPDDR5X', '512GB Storage', 'IPX8 Water Resistant'],
      description: 'Ultra-thin dual-screen foldable engineered for pocket-sized multitasking.',
    },
    {
      id: 'prod-3',
      name: 'PulsePhone Lite 5G',
      category: 'mobiles',
      price: 449,
      stock: 22,
      image: '/images/pulsephone-lite.svg',
      specs: ['6.4" AMOLED 90Hz', 'Dimensity 7300', '128GB Storage', '64MP OIS Camera'],
      description: 'Sleek everyday 5G handset with vivid OLED display and fast charging.',
    },
    {
      id: 'prod-4',
      name: 'AeroBook 16 Ultra',
      category: 'laptops',
      price: 1799,
      stock: 9,
      image: '/images/aerobook-16.svg',
      specs: ['16" 3K Tandem OLED', 'Core Ultra 9 / 32GB', '1TB PCIe 4.0 SSD', '18h Battery'],
      description: 'Featherweight CNC aluminum creator laptop with silent vapor-chamber cooling.',
    },
    {
      id: 'prod-5',
      name: 'CyberBlade 14 RTX',
      category: 'laptops',
      price: 2199,
      stock: 3,
      image: '/images/cyberblade-14.svg',
      specs: ['14" QHD+ 240Hz', 'RTX 4070 8GB', '32GB DDR5 / 1TB', 'Per-Key RGB'],
      description: 'Compact gaming powerhouse built for high-FPS esports and 3D rendering.',
    },
    {
      id: 'prod-6',
      name: 'ZenStation Pro 15',
      category: 'laptops',
      price: 1299,
      stock: 11,
      image: '/images/zenstation-15.svg',
      specs: ['15.3" IPS Anti-Glare', 'Ryzen 7 AI / 16GB', '512GB NVMe SSD', 'Wi-Fi 7 + Thunderbolt'],
      description: 'Reliable developer workstation with tactile keyboard and dual-display output.',
    },
    {
      id: 'prod-7',
      name: 'SonicWave ANC Buds',
      category: 'audio',
      price: 189,
      stock: 28,
      image: '/images/sonicwave-buds.svg',
      specs: ['-48dB Hybrid ANC', 'LDAC Hi-Res Audio', '36h Total Battery', 'IP55 Sweatproof'],
      description: 'Precision-tuned wireless earbuds with adaptive spatial audio and multipoint.',
    },
    {
      id: 'prod-8',
      name: 'BassCore Studio Over-Ear',
      category: 'audio',
      price: 329,
      stock: 5,
      image: '/images/basscore-studio.svg',
      specs: ['45mm Beryllium Drivers', 'USB-C Lossless DAC', '50h ANC Playback', 'Memory Foam'],
      description: 'Reference-grade wireless headphones with deep sub-bass and studio clarity.',
    },
    {
      id: 'prod-9',
      name: 'ChronoPulse Watch S4',
      category: 'wearables',
      price: 349,
      stock: 16,
      image: '/images/chronopulse-s4.svg',
      specs: ['1.5" Sapphire AMOLED', 'Dual-Band GPS', 'ECG + SpO2 Sensors', '7-Day Battery'],
      description: 'Rugged titanium smartwatch with biometric telemetry and offline topo maps.',
    },
    {
      id: 'prod-10',
      name: 'FitBand Neo OLED',
      category: 'wearables',
      price: 119,
      stock: 30,
      image: '/images/fitband-neo.svg',
      specs: ['1.1" Curved OLED', '5ATM Swimproof', 'Sleep & HRV Tracking', '14-Day Battery'],
      description: 'Minimalist fitness band that tracks recovery, strain, and heart rate 24/7.',
    },
    {
      id: 'prod-11',
      name: 'GaN 140W HyperCharger',
      category: 'accessories',
      price: 89,
      stock: 19,
      image: '/images/gan-charger.svg',
      specs: ['140W PD 3.1 Output', '3x USB-C + 1x USB-A', 'GaN III Thermal Tech', 'Foldable Prongs'],
      description: 'Pocket-sized multi-port GaN brick capable of fast-charging two laptops at once.',
    },
    {
      id: 'prod-12',
      name: 'MagDock 3-in-1 Station',
      category: 'accessories',
      price: 129,
      stock: 4,
      image: '/images/magdock-3in1.svg',
      specs: ['15W Qi2 Magnetic', 'Watch + Buds Pads', 'Weighted Alloy Base', 'LED Night Dimmer'],
      description: 'Anodized aluminum desk dock that powers phone, watch, and earbuds cleanly.',
    },
  ];

  for (const prod of initialProducts) {
    await Product.updateOne(
      { id: prod.id },
      { $setOnInsert: prod },
      { upsert: true }
    );
  }

  const orderCount = await Order.countDocuments();
  if (orderCount === 0) {
    await Order.insertMany([
      {
        id: 'ORD-1001',
        userId: 'usr-cust-1',
        customerName: 'Alex Mercer',
        address: '420 Quantum Way, Suite 12, San Jose, CA 95113',
        items: [
          { productId: 'prod-1', name: 'VoltPhone X15 Pro', category: 'mobiles', price: 999, quantity: 1 },
          { productId: 'prod-7', name: 'SonicWave ANC Buds', category: 'audio', price: 189, quantity: 1 },
        ],
        total: 1188,
        status: 'Delivered',
        createdAt: new Date('2026-12-18T11:20:00.000Z'),
      },
      {
        id: 'ORD-1002',
        userId: 'usr-cust-2',
        customerName: 'Maya Lin',
        address: '88 Neon Plaza, Apt 5B, Austin, TX 78701',
        items: [
          { productId: 'prod-4', name: 'AeroBook 16 Ultra', category: 'laptops', price: 1799, quantity: 1 },
          { productId: 'prod-11', name: 'GaN 140W HyperCharger', category: 'accessories', price: 89, quantity: 1 },
        ],
        total: 1888,
        status: 'Shipped',
        createdAt: new Date('2026-12-22T15:45:00.000Z'),
      },
      {
        id: 'ORD-1003',
        userId: 'usr-cust-1',
        customerName: 'Alex Mercer',
        address: '420 Quantum Way, Suite 12, San Jose, CA 95113',
        items: [
          { productId: 'prod-9', name: 'ChronoPulse Watch S4', category: 'wearables', price: 349, quantity: 1 },
        ],
        total: 349,
        status: 'Placed',
        createdAt: new Date('2026-12-24T09:10:00.000Z'),
      },
    ]);
  }
}
