const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('trust proxy', 1);

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Pure-JS JSON Database (no node-gyp / C++ build tools needed)
const dbPath = path.join(__dirname, 'data.json');

function loadDB() {
  if (!fs.existsSync(dbPath)) {
    const initial = {
      admins: [
        {
          id: 1,
          username: 'admin',
          password: bcrypt.hashSync('dolys123', 10)
        }
      ],
      site_settings: {
        brand_name: 'Dolys Cakes',
        hero_title: 'Handcrafted Celebration Cakes',
        hero_subtitle: 'Freshly baked to order with premium ingredients and custom designs.',
        phone: '+91 98765 43210',
        email: 'orders@dolyscakes.com',
        address: 'Guptipara, West Bengal, India',
        instagram: 'https://instagram.com',
        whatsapp: 'https://wa.me/919876543210',
        hours: 'Mon - Sun: 9:00 AM - 9:00 PM',
        logo_img: 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=200',
        hero_banner_1: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=1600',
        hero_banner_2: 'https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=1600',
        about_img: 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=800',
        about_text: 'At Dolys Cakes, every sponge is baked fresh daily. From rich Belgian chocolate truffles to delicate floral wedding tiers, we craft edible art for your sweetest moments.'
      },
      cakes: [],
      nextCakeId: 1
    };
    fs.writeFileSync(dbPath, JSON.stringify(initial, null, 2));
    console.log('Default admin created -> Username: admin | Password: dolys123');
    return initial;
  }
  return JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
}

function saveDB(data) {
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
}

// Initialize DB on startup
loadDB();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  secret: process.env.SESSION_SECRET || 'dolys-cakes-super-secret-key-2026',
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 1000 * 60 * 60 * 24,
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    secure: process.env.NODE_ENV === 'production'
  }
}));

// Multer Storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, unique + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

// Auth Middleware
function requireAdmin(req, res, next) {
  if (req.session && req.session.adminId) return next();
  return res.status(401).json({ error: 'Unauthorized. Please log in.' });
}

// ================= PUBLIC API =================
app.get('/api/storefront', (req, res) => {
  const db = loadDB();
  const cakes = [...db.cakes].sort((a, b) => b.id - a.id);
  res.json({ settings: db.site_settings, cakes });
});

// ================= AUTH API =================
app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body;
  const db = loadDB();
  const admin = db.admins.find(a => a.username === username);
  if (!admin || !bcrypt.compareSync(password, admin.password)) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }
  req.session.adminId = admin.id;
  req.session.username = admin.username;
  res.json({ success: true, username: admin.username });
});

app.post('/api/admin/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true });
});

app.get('/api/admin/me', (req, res) => {
  if (req.session && req.session.adminId) {
    return res.json({ loggedIn: true, username: req.session.username });
  }
  res.json({ loggedIn: false });
});

app.post('/api/admin/credentials', requireAdmin, (req, res) => {
  const { newUsername, newPassword } = req.body;
  if (!newUsername || !newPassword) {
    return res.status(400).json({ error: 'Username and password required' });
  }
  const db = loadDB();
  const admin = db.admins.find(a => a.id === req.session.adminId);
  if (!admin) return res.status(404).json({ error: 'Admin not found' });

  admin.username = newUsername;
  admin.password = bcrypt.hashSync(newPassword, 10);
  saveDB(db);
  req.session.username = newUsername;
  res.json({ success: true, message: 'Admin credentials updated!' });
});

// ================= SETTINGS & SITE PHOTOS API =================
app.post('/api/admin/settings', requireAdmin, (req, res) => {
  const db = loadDB();
  for (const [key, value] of Object.entries(req.body)) {
    db.site_settings[key] = value;
  }
  saveDB(db);
  res.json({ success: true, message: 'Site details updated!' });
});

app.post('/api/admin/site-photo', requireAdmin, upload.single('photo'), (req, res) => {
  const { key } = req.body;
  if (!req.file || !key) {
    return res.status(400).json({ error: 'Photo file and setting key required' });
  }
  const db = loadDB();
  const url = '/uploads/' + req.file.filename;
  db.site_settings[key] = url;
  saveDB(db);
  res.json({ success: true, url });
});

// ================= CAKES API (2+ Images Required) =================
app.post('/api/admin/cakes', requireAdmin, upload.fields([
  { name: 'image1', maxCount: 1 },
  { name: 'image2', maxCount: 1 }
]), (req, res) => {
  const { name, category, price, description } = req.body;
  if (!req.files || !req.files.image1 || !req.files.image2) {
    return res.status(400).json({ error: 'Please upload at least 2 images for each cake.' });
  }
  const db = loadDB();
  const newCake = {
    id: db.nextCakeId++,
    name,
    category,
    price,
    description,
    image1: '/uploads/' + req.files.image1[0].filename,
    image2: '/uploads/' + req.files.image2[0].filename,
    created_at: new Date().toISOString()
  };
  db.cakes.push(newCake);
  saveDB(db);

  res.json({ success: true, message: 'Cake added successfully!' });
});

app.delete('/api/admin/cakes/:id', requireAdmin, (req, res) => {
  const db = loadDB();
  const id = Number(req.params.id);
  db.cakes = db.cakes.filter(c => c.id !== id);
  saveDB(db);
  res.json({ success: true });
});

app.listen(PORT, () => console.log(`Dolys Cakes running at http://localhost:${PORT}`));