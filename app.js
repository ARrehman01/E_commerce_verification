import dns from 'dns';

dns.setServers(['8.8.8.8', '1.1.1.1']);
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { OAuth2Client } from 'google-auth-library';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

function loadEnvFile(filePath) {
  if (!existsSync(filePath)) return;
  for (const line of readFileSync(filePath, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const separator = trimmed.indexOf('=');
    if (separator === -1) continue;
    const key = trimmed.slice(0, separator).trim();
    let value = trimmed.slice(separator + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = value;
  }
}

loadEnvFile(join(__dirname, '..', '.env.local'));
loadEnvFile(join(__dirname, '..', '.env'));

const app = express();
const MONGO_URI = process.env.MONGO_URI || '';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || '';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const ADMIN_NAME = process.env.ADMIN_NAME || 'Administrator';
const EMAIL_USER = process.env.EMAIL_USER || '';
const EMAIL_PASS = process.env.EMAIL_PASS || '';
const EMAIL_FROM = process.env.EMAIL_FROM || EMAIL_USER;
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const FACEBOOK_APP_ID = process.env.FACEBOOK_APP_ID || '';
const FACEBOOK_APP_SECRET = process.env.FACEBOOK_APP_SECRET || '';
const BCRYPT_ROUNDS = 10;
const OTP_TTL_MS = 10 * 60 * 1000;

const mailTransport = EMAIL_USER && EMAIL_PASS
  ? nodemailer.createTransport({ service: 'gmail', auth: { user: EMAIL_USER, pass: EMAIL_PASS } })
  : null;

const googleClient = GOOGLE_CLIENT_ID ? new OAuth2Client(GOOGLE_CLIENT_ID) : null;

async function sendOtpEmail(email, otp) {
  if (!mailTransport) {
    console.warn(`Email not configured. OTP for ${email}: ${otp}`);
    return;
  }
  await mailTransport.sendMail({
    from: EMAIL_FROM,
    to: email,
    subject: 'Your GadgetHub password reset code',
    text: `Your password reset code is ${otp}. It expires in 10 minutes. If you did not request this, ignore this email.`,
    html: `<p>Your password reset code is:</p><h2 style="letter-spacing:4px">${otp}</h2><p>This code expires in 10 minutes. If you did not request this, you can ignore this email.</p>`,
  });
}

function generateOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

function validatePasswordStrength(password) {
  return typeof password === 'string' && password.length >= 6;
}

function isBcryptHash(value) {
  return typeof value === 'string' && /^\$2[aby]\$/.test(value);
}

// Verifies a password against either a bcrypt hash or a legacy plaintext value
// (accounts created before hashing was added), so old accounts keep working.
async function verifyAndUpgradePassword(candidate, user, saveUpgrade) {
  if (!user?.password) return false;
  if (isBcryptHash(user.password)) return bcrypt.compare(candidate, user.password);
  if (user.password !== candidate) return false;
  user.password = await bcrypt.hash(candidate, BCRYPT_ROUNDS);
  await saveUpgrade(user);
  return true;
}

const seedProducts = [
  { title: 'Zero Life Signature Chrono', category: 'watches', price: 189, rating: 4.9, thumbnail: 'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=900&q=80', description: 'Minimal steel chronograph with a clean black dial.', brand: 'Zero Life Style', stock: 18, badge: 'Best seller' },
  { title: 'Moonphase Silver Mesh', category: 'watches', price: 214, rating: 4.8, thumbnail: 'https://images.unsplash.com/photo-1507680434567-5739c80be1ac?auto=format&fit=crop&w=900&q=80', description: 'Slim profile with moonphase detail and mesh band.', brand: 'Zero Life Style', stock: 12, badge: 'Limited' },
  { title: 'Apex Smartwatch Pro', category: 'smartwatches', price: 259, rating: 4.7, thumbnail: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80', description: 'Performance tracking, calls, and all-day battery.', brand: 'Zero Life Style', stock: 21, badge: 'New' },
  { title: 'Heritage Leather Strap', category: 'straps', price: 29, rating: 4.9, thumbnail: 'https://images.unsplash.com/photo-1547996160-81dfa63595aa?auto=format&fit=crop&w=900&q=80', description: 'Italian leather strap for everyday watches.', brand: 'Zero Life Style', stock: 48, badge: 'Accessory' },
  { title: 'Orbit Polarized Shades', category: 'eyewear', price: 79, rating: 4.6, thumbnail: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=900&q=80', description: 'Sharp frame with polarized lenses and UV protection.', brand: 'Zero Life Style', stock: 26, badge: 'Summer' },
  { title: 'Steel Link Bracelet', category: 'jewelry', price: 64, rating: 4.8, thumbnail: 'https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=900&q=80', description: 'Polished bracelet that pairs with watches and rings.', brand: 'Zero Life Style', stock: 31, badge: 'Gift pick' },
  { title: 'Everyday Card Wallet', category: 'wallets', price: 42, rating: 4.7, thumbnail: 'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=900&q=80', description: 'Slim wallet with stitched edges and card slots.', brand: 'Zero Life Style', stock: 35, badge: 'Essentials' },
  { title: 'Transit Watch Roll', category: 'travel', price: 88, rating: 4.9, thumbnail: 'https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?auto=format&fit=crop&w=900&q=80', description: 'Travel case for watches, straps, and daily carry.', brand: 'Zero Life Style', stock: 16, badge: 'Travel' },
];

const productSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  category: { type: String, required: true, trim: true },
  price: { type: Number, required: true },
  rating: { type: Number, default: 4.7 },
  thumbnail: { type: String, required: true, trim: true },
  description: { type: String, required: true, trim: true },
  brand: { type: String, default: 'Zero Life Style', trim: true },
  stock: { type: Number, default: 0 },
  badge: { type: String, default: '' },
}, { timestamps: true });

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, trim: true, lowercase: true },
  password: { type: String, default: '' },
  name: { type: String, required: true, trim: true },
  phone: { type: String, default: '' },
  address: { type: String, default: '' },
  city: { type: String, default: '' },
  bio: { type: String, default: '' },
  role: { type: String, enum: ['customer', 'admin'], default: 'customer' },
  googleId: { type: String, default: '' },
  facebookId: { type: String, default: '' },
  resetOtpHash: { type: String, default: '' },
  resetOtpExpires: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now },
});

const orderSchema = new mongoose.Schema({
  email: { type: String, required: true, trim: true, lowercase: true },
  items: { type: Array, default: [] },
  total: { type: Number, required: true },
  paymentMethod: { type: String, default: 'Cash on delivery' },
  shippingName: { type: String, default: '' },
  shippingAddress: { type: String, default: '' },
  shippingPhone: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});

const Product = mongoose.models.Product || mongoose.model('Product', productSchema);
const User = mongoose.models.User || mongoose.model('User', userSchema);
const Order = mongoose.models.Order || mongoose.model('Order', orderSchema);

const STORAGE_FILE = join(__dirname, 'data', 'storage.json');

function loadStoredState() {
  try {
    if (!existsSync(STORAGE_FILE)) {
      return {
        products: seedProducts.map((product, index) => ({ id: `seed-${index + 1}`, ...product })),
        users: [],
        orders: [],
      };
    }
    const raw = JSON.parse(readFileSync(STORAGE_FILE, 'utf8'));
    return {
      products: Array.isArray(raw.products) ? raw.products : seedProducts.map((product, index) => ({ id: `seed-${index + 1}`, ...product })),
      users: Array.isArray(raw.users) ? raw.users : [],
      orders: Array.isArray(raw.orders) ? raw.orders : [],
    };
  } catch (error) {
    console.warn('Unable to load storage file, using defaults:', error.message);
    return {
      products: seedProducts.map((product, index) => ({ id: `seed-${index + 1}`, ...product })),
      users: [],
      orders: [],
    };
  }
}

function saveStoredState() {
  try {
    mkdirSync(dirname(STORAGE_FILE), { recursive: true });
    writeFileSync(STORAGE_FILE, JSON.stringify({
      products: memory.products,
      users: memory.users,
      orders: memory.orders,
    }, null, 2));
  } catch (error) {
    console.warn('Unable to save storage file:', error.message);
  }
}

const memory = loadStoredState();

let mongoReady = false;

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function toClientUser(user) {
  if (!user) return null;
  return {
    id: user._id?.toString?.() || user.id,
    email: user.email,
    name: user.name,
    phone: user.phone || '',
    address: user.address || '',
    city: user.city || '',
    bio: user.bio || '',
    role: user.role || 'customer',
  };
}

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

function validateProductInput(body) {
  const errors = {};
  if (!String(body.title || '').trim()) errors.title = 'Title is required';
  if (!String(body.category || '').trim()) errors.category = 'Category is required';
  if (!(Number(body.price) > 0)) errors.price = 'Price must be greater than 0';
  if (!String(body.thumbnail || '').trim()) errors.thumbnail = 'Thumbnail URL is required';
  if (!String(body.description || '').trim()) errors.description = 'Description is required';
  if (!(Number(body.stock) >= 0)) errors.stock = 'Stock must be 0 or more';
  if (body.rating !== undefined && !(Number(body.rating) >= 0 && Number(body.rating) <= 5)) errors.rating = 'Rating must be between 0 and 5';
  return errors;
}

function validateProfileInput(body) {
  const errors = {};
  if (!String(body.name || '').trim()) errors.name = 'Name is required';
  if (body.phone && !/^[0-9+()\-\s]{7,}$/.test(String(body.phone))) errors.phone = 'Phone number looks invalid';
  if (!String(body.address || '').trim()) errors.address = 'Address is required';
  if (!String(body.city || '').trim()) errors.city = 'City is required';
  return errors;
}

async function connectDatabase() {
  if (!MONGO_URI) return false;
  if (!mongoReady) {
    await mongoose.connect(MONGO_URI);
    mongoReady = true;
  }
  return true;
}

async function ensureAdminSeed() {
  if (!(ADMIN_EMAIL && ADMIN_PASSWORD)) return;
  const email = normalizeEmail(ADMIN_EMAIL);
  const existing = await User.findOne({ email });
  if (!existing) {
    await User.create({
      email,
      password: await bcrypt.hash(ADMIN_PASSWORD, BCRYPT_ROUNDS),
      name: ADMIN_NAME,
      role: 'admin',
      phone: '',
      address: '',
      city: '',
      bio: 'Store administrator',
    });
  }
}

function ensureMemoryAdminSeed() {
  if (!(ADMIN_EMAIL && ADMIN_PASSWORD)) return;
  const email = normalizeEmail(ADMIN_EMAIL);
  const existing = memory.users.find((entry) => entry.email === email && entry.role === 'admin');
  if (!existing) {
    createMemoryUser({
      email,
      password: ADMIN_PASSWORD,
      name: ADMIN_NAME,
      bio: 'Store administrator',
    }, 'admin');
  }
}

async function loadProducts() {
  if (!mongoReady) return memory.products;
  const products = await Product.find({}).sort({ createdAt: -1 }).limit(100);
  if (products.length === 0) {
    await Product.insertMany(seedProducts);
    return Product.find({}).sort({ createdAt: -1 }).limit(100);
  }
  return products;
}

function createMemoryUser(body, role = 'customer') {
  const rawPassword = String(body.password || '');
  const user = {
    id: `${Date.now()}`,
    email: normalizeEmail(body.email),
    password: rawPassword ? bcrypt.hashSync(rawPassword, BCRYPT_ROUNDS) : '',
    name: String(body.name || '').trim(),
    phone: String(body.phone || '').trim(),
    address: String(body.address || '').trim(),
    city: String(body.city || '').trim(),
    bio: String(body.bio || '').trim(),
    role,
    googleId: String(body.googleId || ''),
    facebookId: String(body.facebookId || ''),
    resetOtpHash: '',
    resetOtpExpires: null,
  };
  memory.users.push(user);
  saveStoredState();
  return user;
}

function updateMemoryProfile(email, body) {
  const user = memory.users.find((entry) => entry.email === email);
  if (!user) return null;
  user.name = String(body.name || user.name).trim();
  user.phone = String(body.phone || '').trim();
  user.address = String(body.address || '').trim();
  user.city = String(body.city || '').trim();
  user.bio = String(body.bio || '').trim();
  saveStoredState();
  return user;
}

function requireAdminFromBody(body) {
  const email = normalizeEmail(body.adminEmail || body.email);
  const password = String(body.adminPassword || body.password || '');
  return { email, password };
}

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use((req, res, next) => {
  initializeBackend().then(() => next(), next);
});

app.get('/api/health', (_, res) => res.json({ ok: true, source: mongoReady ? 'mongodb' : 'memory' }));

app.get('/api/products', async (_, res) => {
  try {
    const products = await loadProducts();
    res.json(products.map((product) => ({
      id: product._id?.toString?.() || product.id,
      title: product.title,
      category: product.category,
      price: product.price,
      rating: product.rating,
      thumbnail: product.thumbnail,
      description: product.description,
      brand: product.brand,
      stock: product.stock,
      badge: product.badge || '',
    })));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/register', async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const password = String(req.body.password || '').trim();
    const name = String(req.body.name || '').trim();
    const errors = {};
    if (!validateEmail(email)) errors.email = 'Enter a valid email address';
    if (name.length < 2) errors.name = 'Name must be at least 2 characters';
    if (!password) errors.password = 'Password is required';
    else if (!validatePasswordStrength(password)) errors.password = 'Password must be at least 6 characters';
    if (Object.keys(errors).length) return res.status(400).json({ message: 'Validation failed', errors });

    if (mongoReady) {
      const existing = await User.findOne({ email });
      if (existing) return res.status(409).json({ message: 'User already exists' });
      const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);
      const user = await User.create({ email, password: hashedPassword, name, phone: req.body.phone || '', address: req.body.address || '', city: req.body.city || '', bio: req.body.bio || '', role: 'customer' });
      return res.status(201).json({ user: toClientUser(user) });
    }

    const existing = memory.users.find((entry) => entry.email === email);
    if (existing) return res.status(409).json({ message: 'User already exists' });
    const user = createMemoryUser({ ...req.body, email, name, password }, 'customer');
    return res.status(201).json({ user: toClientUser(user) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const password = String(req.body.password || '').trim();
    if (!validateEmail(email) || !password) return res.status(400).json({ message: 'Valid email and password are required' });

    if (mongoReady) {
      const user = await User.findOne({ email, role: 'customer' });
      const ok = await verifyAndUpgradePassword(password, user, (u) => u.save());
      if (!ok) return res.status(401).json({ message: 'Invalid credentials' });
      return res.json({ user: toClientUser(user) });
    }

    const user = memory.users.find((entry) => entry.email === email && entry.role === 'customer');
    const ok = await verifyAndUpgradePassword(password, user, () => saveStoredState());
    if (!ok) return res.status(401).json({ message: 'Invalid credentials' });
    res.json({ user: toClientUser(user) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/admin/login', async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const password = String(req.body.password || '').trim();
    if (!validateEmail(email) || !password) return res.status(400).json({ message: 'Valid email and password are required' });

    if (mongoReady) {
      const user = await User.findOne({ email, role: 'admin' });
      const ok = await verifyAndUpgradePassword(password, user, (u) => u.save());
      if (!ok) return res.status(401).json({ message: 'Invalid admin credentials' });
      return res.json({ user: toClientUser(user) });
    }

    const user = memory.users.find((entry) => entry.email === email && entry.role === 'admin');
    const ok = await verifyAndUpgradePassword(password, user, () => saveStoredState());
    if (!ok) return res.status(401).json({ message: 'Invalid admin credentials' });
    res.json({ user: toClientUser(user) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/forgot-password', async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    if (!validateEmail(email)) return res.status(400).json({ message: 'Enter a valid email address' });

    const otp = generateOtp();
    const otpHash = await bcrypt.hash(otp, BCRYPT_ROUNDS);
    const expires = new Date(Date.now() + OTP_TTL_MS);

    if (mongoReady) {
      const user = await User.findOne({ email });
      if (!user) return res.status(404).json({ message: 'No account found with this email' });
      user.resetOtpHash = otpHash;
      user.resetOtpExpires = expires;
      await user.save();
    } else {
      const user = memory.users.find((entry) => entry.email === email);
      if (!user) return res.status(404).json({ message: 'No account found with this email' });
      user.resetOtpHash = otpHash;
      user.resetOtpExpires = expires.toISOString();
      saveStoredState();
    }

    await sendOtpEmail(email, otp);
    res.json({ message: 'A verification code has been sent to your email' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/verify-otp', async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const otp = String(req.body.otp || '').trim();
    if (!validateEmail(email) || !/^\d{6}$/.test(otp)) return res.status(400).json({ message: 'Enter the 6-digit code sent to your email' });

    const user = mongoReady ? await User.findOne({ email }) : memory.users.find((entry) => entry.email === email);
    if (!user || !user.resetOtpHash || !user.resetOtpExpires) return res.status(400).json({ message: 'Request a new verification code' });
    if (new Date(user.resetOtpExpires).getTime() < Date.now()) return res.status(400).json({ message: 'This code has expired, please request a new one' });

    const valid = await bcrypt.compare(otp, user.resetOtpHash);
    if (!valid) return res.status(400).json({ message: 'Incorrect verification code' });

    res.json({ message: 'Code verified, you can now set a new password' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/reset-password', async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const otp = String(req.body.otp || '').trim();
    const newPassword = String(req.body.newPassword || '').trim();
    if (!validateEmail(email) || !/^\d{6}$/.test(otp)) return res.status(400).json({ message: 'Enter the 6-digit code sent to your email' });
    if (!validatePasswordStrength(newPassword)) return res.status(400).json({ message: 'Password must be at least 6 characters' });

    if (mongoReady) {
      const user = await User.findOne({ email });
      if (!user || !user.resetOtpHash || !user.resetOtpExpires) return res.status(400).json({ message: 'Request a new verification code' });
      if (new Date(user.resetOtpExpires).getTime() < Date.now()) return res.status(400).json({ message: 'This code has expired, please request a new one' });
      const valid = await bcrypt.compare(otp, user.resetOtpHash);
      if (!valid) return res.status(400).json({ message: 'Incorrect verification code' });

      user.password = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
      user.resetOtpHash = '';
      user.resetOtpExpires = null;
      await user.save();
      return res.json({ message: 'Password reset successfully, please sign in' });
    }

    const user = memory.users.find((entry) => entry.email === email);
    if (!user || !user.resetOtpHash || !user.resetOtpExpires) return res.status(400).json({ message: 'Request a new verification code' });
    if (new Date(user.resetOtpExpires).getTime() < Date.now()) return res.status(400).json({ message: 'This code has expired, please request a new one' });
    const valid = bcrypt.compareSync(otp, user.resetOtpHash);
    if (!valid) return res.status(400).json({ message: 'Incorrect verification code' });

    user.password = bcrypt.hashSync(newPassword, BCRYPT_ROUNDS);
    user.resetOtpHash = '';
    user.resetOtpExpires = null;
    saveStoredState();
    res.json({ message: 'Password reset successfully, please sign in' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/auth/google', async (req, res) => {
  try {
    if (!googleClient) return res.status(503).json({ message: 'Google sign-in is not configured yet' });
    const credential = String(req.body.credential || '');
    if (!credential) return res.status(400).json({ message: 'Missing Google credential' });

    const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: GOOGLE_CLIENT_ID });
    const payload = ticket.getPayload();
    const email = normalizeEmail(payload.email);
    const name = payload.name || email.split('@')[0];

    if (mongoReady) {
      let user = await User.findOne({ email });
      if (!user) {
        user = await User.create({ email, name, googleId: payload.sub, role: 'customer' });
      } else if (!user.googleId) {
        user.googleId = payload.sub;
        await user.save();
      }
      return res.json({ user: toClientUser(user) });
    }

    let user = memory.users.find((entry) => entry.email === email);
    if (!user) user = createMemoryUser({ email, name, googleId: payload.sub }, 'customer');
    else if (!user.googleId) { user.googleId = payload.sub; saveStoredState(); }
    res.json({ user: toClientUser(user) });
  } catch (error) {
    res.status(401).json({ message: 'Google sign-in failed' });
  }
});

app.post('/api/auth/facebook', async (req, res) => {
  try {
    if (!(FACEBOOK_APP_ID && FACEBOOK_APP_SECRET)) return res.status(503).json({ message: 'Facebook sign-in is not configured yet' });
    const accessToken = String(req.body.accessToken || '');
    const userID = String(req.body.userID || '');
    if (!accessToken || !userID) return res.status(400).json({ message: 'Missing Facebook credentials' });

    const appToken = `${FACEBOOK_APP_ID}|${FACEBOOK_APP_SECRET}`;
    const debugUrl = `https://graph.facebook.com/debug_token?input_token=${encodeURIComponent(accessToken)}&access_token=${encodeURIComponent(appToken)}`;
    const debugResponse = await fetch(debugUrl);
    const debugData = await debugResponse.json();
    if (!debugData?.data?.is_valid || debugData.data.user_id !== userID || debugData.data.app_id !== FACEBOOK_APP_ID) {
      return res.status(401).json({ message: 'Facebook sign-in failed' });
    }

    const profileUrl = `https://graph.facebook.com/${encodeURIComponent(userID)}?fields=id,name,email&access_token=${encodeURIComponent(accessToken)}`;
    const profileResponse = await fetch(profileUrl);
    const profile = await profileResponse.json();
    const email = normalizeEmail(profile.email || `${userID}@facebook.gadgethub`);
    const name = profile.name || 'GadgetHub customer';

    if (mongoReady) {
      let user = await User.findOne({ email });
      if (!user) {
        user = await User.create({ email, name, facebookId: userID, role: 'customer' });
      } else if (!user.facebookId) {
        user.facebookId = userID;
        await user.save();
      }
      return res.json({ user: toClientUser(user) });
    }

    let user = memory.users.find((entry) => entry.email === email);
    if (!user) user = createMemoryUser({ email, name, facebookId: userID }, 'customer');
    else if (!user.facebookId) { user.facebookId = userID; saveStoredState(); }
    res.json({ user: toClientUser(user) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/profile/:email', async (req, res) => {
  try {
    const email = normalizeEmail(req.params.email);
    if (!validateEmail(email)) return res.status(400).json({ message: 'Valid email is required' });

    if (mongoReady) {
      const user = await User.findOne({ email });
      if (!user) return res.status(404).json({ message: 'Profile not found' });
      return res.json({ user: toClientUser(user) });
    }

    const user = memory.users.find((entry) => entry.email === email);
    if (!user) return res.status(404).json({ message: 'Profile not found' });
    res.json({ user: toClientUser(user) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.put('/api/profile/:email', async (req, res) => {
  try {
    const email = normalizeEmail(req.params.email);
    const errors = validateProfileInput(req.body);
    if (Object.keys(errors).length) return res.status(400).json({ message: 'Validation failed', errors });

    if (mongoReady) {
      const user = await User.findOneAndUpdate(
        { email },
        {
          name: String(req.body.name || '').trim(),
          phone: String(req.body.phone || '').trim(),
          address: String(req.body.address || '').trim(),
          city: String(req.body.city || '').trim(),
          bio: String(req.body.bio || '').trim(),
        },
        { new: true }
      );
      if (!user) return res.status(404).json({ message: 'Profile not found' });
      return res.json({ user: toClientUser(user) });
    }

    const user = updateMemoryProfile(email, req.body);
    if (!user) return res.status(404).json({ message: 'Profile not found' });
    res.json({ user: toClientUser(user) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/orders', async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const total = Number(req.body.total);
    if (!validateEmail(email) || !(total >= 0)) return res.status(400).json({ message: 'Valid email and order total are required' });

    const payload = {
      email,
      items: Array.isArray(req.body.items) ? req.body.items : [],
      total,
      paymentMethod: String(req.body.paymentMethod || 'Cash on delivery'),
      shippingName: String(req.body.shippingName || '').trim(),
      shippingAddress: String(req.body.shippingAddress || '').trim(),
      shippingPhone: String(req.body.shippingPhone || '').trim(),
      createdAt: new Date(),
    };

    if (mongoReady) {
      const order = await Order.create(payload);
      return res.status(201).json(order);
    }

    const order = { id: `${Date.now()}`, ...payload, createdAt: new Date().toISOString() };
    memory.orders.push(order);
    saveStoredState();
    res.status(201).json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/orders/:email', async (req, res) => {
  try {
    const email = normalizeEmail(req.params.email);
    if (!validateEmail(email)) return res.status(400).json({ message: 'Valid email is required' });

    if (mongoReady) {
      const orders = await Order.find({ email }).sort({ createdAt: -1 });
      return res.json(orders);
    }

    const orders = memory.orders.filter((order) => order.email === email).sort((left, right) => new Date(right.createdAt) - new Date(left.createdAt));
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/admin/orders', async (req, res) => {
  try {
    const { email, password } = req.query;
    const adminEmail = normalizeEmail(email);
    if (!validateEmail(adminEmail) || !String(password || '').trim()) return res.status(400).json({ message: 'Admin credentials are required' });

    if (mongoReady) {
      const admin = await User.findOne({ email: adminEmail, role: 'admin' });
      const ok = await verifyAndUpgradePassword(password, admin, (u) => u.save());
      if (!ok) return res.status(401).json({ message: 'Invalid admin credentials' });
      const orders = await Order.find({}).sort({ createdAt: -1 }).limit(200);
      return res.json(orders);
    }

    const admin = memory.users.find((entry) => entry.email === adminEmail && entry.role === 'admin');
    const ok = await verifyAndUpgradePassword(password, admin, () => saveStoredState());
    if (!ok) return res.status(401).json({ message: 'Invalid admin credentials' });
    const orders = [...memory.orders].sort((left, right) => new Date(right.createdAt) - new Date(left.createdAt));
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/admin/products', async (req, res) => {
  try {
    const { email, password } = requireAdminFromBody(req.body);
    if (!validateEmail(email) || !password) return res.status(400).json({ message: 'Admin credentials are required' });

    const productErrors = validateProductInput(req.body);
    if (Object.keys(productErrors).length) return res.status(400).json({ message: 'Validation failed', errors: productErrors });

    const productData = {
      title: String(req.body.title || '').trim(),
      category: String(req.body.category || '').trim(),
      price: Number(req.body.price),
      rating: Number(req.body.rating || 4.7),
      thumbnail: String(req.body.thumbnail || '').trim(),
      description: String(req.body.description || '').trim(),
      brand: String(req.body.brand || 'Zero Life Style').trim(),
      stock: Number(req.body.stock || 0),
      badge: String(req.body.badge || '').trim(),
    };

    if (mongoReady) {
      const admin = await User.findOne({ email, role: 'admin' });
      const ok = await verifyAndUpgradePassword(password, admin, (u) => u.save());
      if (!ok) return res.status(401).json({ message: 'Invalid admin credentials' });
      const product = await Product.create(productData);
      return res.status(201).json({ product });
    }

    const admin = memory.users.find((entry) => entry.email === email && entry.role === 'admin');
    const ok = await verifyAndUpgradePassword(password, admin, () => saveStoredState());
    if (!ok) return res.status(401).json({ message: 'Invalid admin credentials' });
    const product = { id: `${Date.now()}`, ...productData };
    memory.products.unshift(product);
    saveStoredState();
    res.status(201).json({ product });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

function isMongoReady() {
  return mongoReady;
}

let initPromise = null;

// Connects to MongoDB (once) and seeds the admin account. Safe to call on
// every request in a serverless environment - it only does real work once.
function initializeBackend() {
  if (!initPromise) {
    initPromise = (async () => {
      try {
        if (MONGO_URI) {
          await connectDatabase();
          await ensureAdminSeed();
        }
      } catch (error) {
        console.error('MongoDB connection error:', error.message);
      }
      if (!mongoReady) {
        ensureMemoryAdminSeed();
      }
    })();
  }
  return initPromise;
}

export { app, initializeBackend, isMongoReady };
