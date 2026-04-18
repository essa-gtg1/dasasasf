const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const session = require('express-session');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 10000;

// مهم لـ Render
app.set('trust proxy', 1);

// Middleware
app.use(cors({
  origin: true,
  credentials: true
}));

app.use(express.json());

// ✅ إصلاح مسار frontend (يتأكد من المكان الصحيح)
let FRONTEND_PATH = path.join(__dirname, 'frontend');
if (!fs.existsSync(FRONTEND_PATH)) {
  FRONTEND_PATH = path.join(__dirname, '../frontend');
}

app.use(express.static(FRONTEND_PATH));

// ✅ إصلاح session
app.use(session({
  secret: 'madar-health-secret-2024',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 24 * 60 * 60 * 1000
  }
}));

// Data paths
const DATA_DIR = path.join(__dirname, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const LOGS_FILE = path.join(DATA_DIR, 'logs.json');
const REMINDERS_FILE = path.join(DATA_DIR, 'reminders.json');

// تأكد من وجود مجلد data
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR);
}

// Helpers
function readJSON(file) {
  try {
    if (!fs.existsSync(file)) return [];
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return [];
  }
}

function writeJSON(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
}

// Auth middleware
function requireAuth(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'غير مصرح' });
  }
  next();
}

// ───────── AUTH ─────────

app.post('/register', async (req, res) => {
  try {
    const { name, email, password, age, weight, height } = req.body;

    if (!name || !email || !password)
      return res.status(400).json({ error: 'جميع الحقول مطلوبة' });

    const users = readJSON(USERS_FILE);

    if (users.find(u => u.email === email))
      return res.status(409).json({ error: 'البريد مستخدم' });

    const hashed = await bcrypt.hash(password, 10);

    const newUser = {
      id: uuidv4(),
      name,
      email,
      password: hashed,
      age: +age || 0,
      weight: +weight || 0,
      height: +height || 0,
      points: 0,
      level: 'مبتدئ',
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    writeJSON(USERS_FILE, users);

    req.session.userId = newUser.id;

    const { password: _, ...safe } = newUser;
    res.json({ success: true, user: safe });

  } catch {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

app.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const users = readJSON(USERS_FILE);
    const user = users.find(u => u.email === email);

    if (!user)
      return res.status(404).json({ error: 'غير موجود' });

    const ok = await bcrypt.compare(password, user.password);

    if (!ok)
      return res.status(401).json({ error: 'كلمة المرور خطأ' });

    req.session.userId = user.id;

    const { password: _, ...safe } = user;
    res.json({ success: true, user: safe });

  } catch {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

app.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.json({ success: true });
  });
});

app.get('/me', requireAuth, (req, res) => {
  const users = readJSON(USERS_FILE);
  const user = users.find(u => u.id === req.session.userId);

  if (!user) return res.status(404).json({ error: 'غير موجود' });

  const { password: _, ...safe } = user;
  res.json(safe);
});

// ───────── LOGS ─────────

app.post('/add-log', requireAuth, (req, res) => {
  const { glucose } = req.body;

  if (!glucose)
    return res.status(400).json({ error: 'مطلوب' });

  const logs = readJSON(LOGS_FILE);

  const log = {
    id: uuidv4(),
    userId: req.session.userId,
    glucose: +glucose,
    date: new Date().toISOString()
  };

  logs.push(log);
  writeJSON(LOGS_FILE, logs);

  res.json({ success: true });
});

app.get('/get-logs', requireAuth, (req, res) => {
  const logs = readJSON(LOGS_FILE)
    .filter(l => l.userId === req.session.userId);

  res.json(logs);
});

// ───────── FIX المشكلة ─────────

// الصفحة الرئيسية
app.get('/', (req, res) => {
  const filePath = path.join(FRONTEND_PATH, 'index.html');

  if (fs.existsSync(filePath)) {
    res.sendFile(filePath);
  } else {
    res.send('Server is running ✅');
  }
});

// fallback بدون كسر API
app.get('*', (req, res, next) => {
  if (
    req.path.startsWith('/api') ||
    req.path.startsWith('/login') ||
    req.path.startsWith('/register')
  ) {
    return next();
  }

  const filePath = path.join(FRONTEND_PATH, 'index.html');

  if (fs.existsSync(filePath)) {
    res.sendFile(filePath);
  } else {
    res.status(404).send('Not Found');
  }
});

// ───────── START ─────────

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});