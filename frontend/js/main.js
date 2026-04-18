// ══════════════════════════════════════════════
//  مدار الصحة — main.js
//  Shared utilities, navigation, chatbot, animations
// ══════════════════════════════════════════════

const API = 'http://localhost:3000';

/* ── Notification Toast ── */
function showToast(msg, type = 'success', duration = 3500) {
  let t = document.querySelector('.notification-toast');
  if (!t) {
    t = document.createElement('div');
    t.className = 'notification-toast';
    document.body.appendChild(t);
  }
  const icons = { success: '✅', danger: '⚠️', warning: '🔔', info: 'ℹ️' };
  t.className = `notification-toast ${type}`;
  t.innerHTML = `<span>${icons[type] || '✅'}</span> ${msg}`;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), duration);
}

/* ── API Helper ── */
async function apiCall(endpoint, method = 'GET', data = null) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include'
  };
  if (data) opts.body = JSON.stringify(data);
  const res = await fetch(API + endpoint, opts);
  return res.json();
}

/* ── Auth Guards ── */
async function requireLogin(redirect = 'login.html') {
  try {
    const user = await apiCall('/me');
    if (user.error) { window.location.href = redirect; return null; }
    return user;
  } catch {
    window.location.href = redirect;
    return null;
  }
}

async function redirectIfLoggedIn(redirect = 'dashboard.html') {
  try {
    const user = await apiCall('/me');
    if (!user.error) window.location.href = redirect;
  } catch {}
}

/* ── Active Nav Link ── */
function setActiveNav() {
  const page = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a').forEach(a => {
    const href = a.getAttribute('href');
    if (href && (href === page || page.includes(href.replace('.html', '')))) {
      a.classList.add('active');
    }
  });
}

/* ── Hamburger ── */
function initHamburger() {
  const hamburger = document.querySelector('.hamburger');
  const navLinks = document.querySelector('.nav-links');
  if (!hamburger || !navLinks) return;
  hamburger.addEventListener('click', () => {
    navLinks.style.display = navLinks.style.display === 'flex' ? 'none' : 'flex';
    navLinks.style.flexDirection = 'column';
    navLinks.style.position = 'absolute';
    navLinks.style.top = '70px';
    navLinks.style.right = '0';
    navLinks.style.width = '100%';
    navLinks.style.background = '#083d4f';
    navLinks.style.padding = '16px';
    navLinks.style.gap = '4px';
  });
}

/* ── Scroll Animations ── */
function initScrollAnimations() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        observer.unobserve(e.target);
      }
    });
  }, { threshold: 0.12 });

  document.querySelectorAll('.fade-in').forEach(el => observer.observe(el));
}

/* ── Tabs ── */
function initTabs() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const group = btn.closest('.tab-group') || btn.parentElement.parentElement;
      group.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const target = btn.dataset.tab;
      document.querySelectorAll('.tab-content').forEach(c => {
        c.classList.toggle('active', c.id === target);
      });
    });
  });
}

/* ── Chatbot ── */
const chatResponses = {
  'ماذا آكل': `🥗 **نصيحتي الغذائية:**\n• وجبات صغيرة كل 3-4 ساعات\n• أطعمة منخفضة الجلايسيميك: خضروات ورقية، حبوب كاملة\n• تجنب السكريات المكررة والمشروبات الغازية\n• ابدأ بالخضروات أولاً في كل وجبة`,
  'سكري مرتفع': `⚠️ **عند ارتفاع السكر:**\n• اشرب الماء بكميات كافية\n• تجنب الأكل حتى ينخفض المستوى\n• مارس نشاطاً خفيفاً كالمشي\n• اتصل بطبيبك إذا تجاوز 300 ملغ/دل\n• تحقق من جرعة أدويتك`,
  'سكري منخفض': `🍬 **عند انخفاض السكر:**\n• تناول 15-20 جرام سكر سريع (عصير، حلوى)\n• انتظر 15 دقيقة وأعد القياس\n• إذا لم يرتفع، كرر العملية\n• أبلغ طبيبك عند تكرار الحادثة`,
  'كم سعرة': `🔢 **حساب السعرات:**\n• استخدم حاسبة السعرات في صفحة السمنة\n• متوسط احتياج النساء: 1600-2000 سعرة\n• متوسط احتياج الرجال: 2000-2500 سعرة\n• قلل 500 سعرة يومياً لخسارة 0.5 كغ أسبوعياً`,
  'ماء': `💧 **الترطيب المهم:**\n• اشرب 8-10 أكواب ماء يومياً\n• ابدأ الصباح بكوب ماء فاتر\n• الماء يساعد في ضبط مستوى السكر\n• تجنب المشروبات السكرية والغازية`,
  'تمرين': `🏃 **التمارين لمريض السكري:**\n• 150 دقيقة نشاط متوسط أسبوعياً\n• المشي السريع ممتاز للسيطرة على السكر\n• ابدأ ببطء وزد التدريج تدريجياً\n• راقب السكر قبل وبعد التمرين`,
  'وزن': `⚖️ **إدارة الوزن:**\n• كل كيلوغرام تفقده يحسن مستوى السكر\n• احرص على فقدان 0.5-1 كغ أسبوعياً\n• الجمع بين النظام الغذائي والرياضة أفضل\n• استشر اختصاصي تغذية للخطة المناسبة`,
  'default': `🤖 **مرحباً!** أنا مساعدك الصحي الذكي.\n\nيمكنني مساعدتك في:\n• نصائح التغذية 🥗\n• إدارة مستوى السكر 💉\n• خطط التمارين 🏃\n• حساب السعرات 🔢\n• الترطيب والماء 💧\n\nاكتب سؤالك أو اختر من الأسئلة السريعة أدناه`
};

function getChatResponse(msg) {
  const lower = msg.toLowerCase();
  for (const [key, val] of Object.entries(chatResponses)) {
    if (key !== 'default' && lower.includes(key)) return val;
  }
  return chatResponses.default;
}

function formatMsg(text) {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>')
    .replace(/• /g, '<span style="color:var(--accent)">●</span> ');
}

function initChatbot() {
  const fab = document.querySelector('.chatbot-fab');
  const panel = document.querySelector('.chatbot-panel');
  const closeBtn = document.querySelector('.close-chat');
  const input = document.querySelector('.chat-input');
  const sendBtn = document.querySelector('.send-btn');
  const messages = document.querySelector('.chat-messages');
  const quickBtns = document.querySelectorAll('.quick-btn');

  if (!fab || !panel) return;

  fab.addEventListener('click', () => panel.classList.toggle('open'));
  if (closeBtn) closeBtn.addEventListener('click', () => panel.classList.remove('open'));

  function addMessage(text, isUser = false) {
    const div = document.createElement('div');
    div.className = `msg ${isUser ? 'msg-user' : 'msg-bot'}`;
    div.innerHTML = isUser ? text : formatMsg(text);
    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;
  }

  function sendMessage(text) {
    if (!text.trim()) return;
    addMessage(text, true);
    if (input) input.value = '';
    setTimeout(() => addMessage(getChatResponse(text)), 600);
  }

  if (sendBtn) sendBtn.addEventListener('click', () => sendMessage(input?.value));
  if (input) input.addEventListener('keydown', e => { if (e.key === 'Enter') sendMessage(input.value); });
  quickBtns.forEach(b => b.addEventListener('click', () => sendMessage(b.textContent)));
}

/* ── BMI Calculator ── */
function calcBMI(weight, height) {
  const h = height / 100;
  return (weight / (h * h)).toFixed(1);
}

function getBMICategory(bmi) {
  if (bmi < 18.5) return { label: 'نقص الوزن', color: '#f5a623', pos: 10 };
  if (bmi < 25)   return { label: 'طبيعي', color: '#3cba8a', pos: 35 };
  if (bmi < 30)   return { label: 'زيادة وزن', color: '#f5a623', pos: 60 };
  return { label: 'سمنة', color: '#e05c5c', pos: 85 };
}

/* ── Calorie Calculator (Mifflin-St Jeor) ── */
function calcCalories(weight, height, age, gender, activity) {
  let bmr = gender === 'male'
    ? 10 * weight + 6.25 * height - 5 * age + 5
    : 10 * weight + 6.25 * height - 5 * age - 161;

  const factors = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, very_active: 1.9 };
  return Math.round(bmr * (factors[activity] || 1.2));
}

/* ── Diet Plan Generator ── */
const dietPlans = {
  low_cal: {
    breakfast: [
      { name: 'شوفان بالحليب قليل الدسم', cal: 280, protein: 12, carbs: 45, fat: 6 },
      { name: 'بيضتان مسلوقتان + خبز حبوب', cal: 240, protein: 14, carbs: 22, fat: 10 }
    ],
    lunch: [
      { name: 'صدر دجاج مشوي + أرز بني + سلطة', cal: 480, protein: 35, carbs: 52, fat: 10 },
      { name: 'سمك مشوي + خضروات بالبخار', cal: 420, protein: 38, carbs: 30, fat: 12 }
    ],
    dinner: [
      { name: 'شوربة عدس + خبز توست', cal: 320, protein: 18, carbs: 42, fat: 6 },
      { name: 'تونة مع خضروات مشكلة', cal: 280, protein: 25, carbs: 18, fat: 8 }
    ]
  }
};

function generateDietPlan(calories) {
  const plan = dietPlans.low_cal;
  const b = plan.breakfast[Math.floor(Math.random() * plan.breakfast.length)];
  const l = plan.lunch[Math.floor(Math.random() * plan.lunch.length)];
  const d = plan.dinner[Math.floor(Math.random() * plan.dinner.length)];
  return { breakfast: b, lunch: l, dinner: d };
}

/* ── Workout Plans ── */
const workoutPlans = {
  'مبتدئ': [
    { icon: '🚶', name: 'مشي سريع', details: 'في الهواء الطلق أو جهاز', duration: '20 دق', sets: '' },
    { icon: '🤸', name: 'تمارين إطالة', details: 'كامل الجسم', duration: '10 دق', sets: '' },
    { icon: '🪑', name: 'تمرين الكرسي', details: 'لتقوية الأرجل', duration: '3 × 10', sets: '' },
    { icon: '💪', name: 'ضغط على الجدار', details: 'لتقوية الصدر والذراعين', duration: '3 × 8', sets: '' }
  ],
  'متوسط': [
    { icon: '🏃', name: 'ركض خفيف', details: 'تدريب تفاوتي', duration: '30 دق', sets: '' },
    { icon: '🏋️', name: 'تمارين وزن الجسم', details: 'سكوات، لانج', duration: '4 × 12', sets: '' },
    { icon: '🚴', name: 'دراجة ثابتة', details: 'كارديو متوسط', duration: '25 دق', sets: '' },
    { icon: '🤜', name: 'ضغط أرضي', details: 'تقوية الجزء العلوي', duration: '4 × 10', sets: '' }
  ],
  'متقدم': [
    { icon: '⚡', name: 'تدريب HIIT', details: 'تفاوت عالي الشدة', duration: '30 دق', sets: '' },
    { icon: '🏋️', name: 'رفع أثقال', details: 'مجموعات متعددة', duration: '5 × 8', sets: '' },
    { icon: '🏊', name: 'سباحة', details: 'كارديو شامل', duration: '40 دق', sets: '' },
    { icon: '🧗', name: 'تمارين مركبة', details: 'ديدليفت، سكوات ثقيل', duration: '5 × 6', sets: '' }
  ]
};

/* ── Risk Test Questions ── */
const riskQuestions = [
  { q: 'كم عمرك؟', opts: [{ t: 'أقل من 35', s: 0 }, { t: '35-45', s: 1 }, { t: '46-55', s: 2 }, { t: 'أكثر من 55', s: 3 }] },
  { q: 'ما هو مؤشر كتلة جسمك؟', opts: [{ t: 'طبيعي (18.5-25)', s: 0 }, { t: 'زيادة وزن (25-30)', s: 1 }, { t: 'سمنة (أكثر من 30)', s: 3 }] },
  { q: 'هل يوجد في عائلتك مريض سكري؟', opts: [{ t: 'لا', s: 0 }, { t: 'نعم، قريب من الدرجة الثانية', s: 1 }, { t: 'نعم، أحد الوالدين أو الأشقاء', s: 3 }] },
  { q: 'مستوى نشاطك الجسدي؟', opts: [{ t: 'نشط جداً', s: 0 }, { t: 'متوسط النشاط', s: 1 }, { t: 'خامل قليل الحركة', s: 2 }] },
  { q: 'هل سبق وكان ضغط دمك مرتفعاً؟', opts: [{ t: 'لا', s: 0 }, { t: 'أحياناً', s: 1 }, { t: 'نعم، مستمر', s: 2 }] },
  { q: 'هل تعاني من السمنة حول البطن؟', opts: [{ t: 'لا', s: 0 }, { t: 'نعم قليلاً', s: 1 }, { t: 'نعم، بشكل واضح', s: 2 }] }
];

function getRiskLevel(score) {
  if (score <= 3) return { level: 'منخفض', color: '#3cba8a', bg: 'rgba(60,186,138,0.15)', desc: 'خطر منخفض للإصابة بالسكري. استمر في نمط حياتك الصحي.' };
  if (score <= 7) return { level: 'متوسط', color: '#f5a623', bg: 'rgba(245,166,35,0.15)', desc: 'خطر متوسط. ننصح بفحوصات دورية وتحسين نمط الحياة.' };
  return { level: 'مرتفع', color: '#e05c5c', bg: 'rgba(224,92,92,0.15)', desc: 'خطر مرتفع. يُنصح بمراجعة الطبيب وإجراء الفحوصات اللازمة.' };
}

/* ── Glucose Alert Check ── */
function getGlucoseStatus(value) {
  if (value < 70) return { label: 'منخفض خطر', badge: 'badge-low', alert: 'danger', msg: '⚠️ مستوى السكر منخفض! تناول شيئاً سكرياً فوراً واتصل بطبيبك.' };
  if (value <= 100) return { label: 'طبيعي', badge: 'badge-normal', alert: null };
  if (value <= 140) return { label: 'طبيعي بعد الأكل', badge: 'badge-normal', alert: null };
  if (value <= 200) return { label: 'مرتفع قليلاً', badge: 'badge-high', alert: 'warning', msg: '🔔 مستوى السكر مرتفع قليلاً. راقب النظام الغذائي وأخبر طبيبك.' };
  return { label: 'مرتفع', badge: 'badge-high', alert: 'danger', msg: '🚨 مستوى السكر مرتفع جداً! يرجى التواصل مع طبيبك فوراً.' };
}

/* ── Simple Chart with Canvas ── */
function drawLineChart(canvasId, labels, data, label, color = '#2ec4b6') {
  const canvas = document.getElementById(canvasId);
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width = canvas.offsetWidth;
  const H = canvas.height = canvas.offsetHeight || 200;

  ctx.clearRect(0, 0, W, H);

  if (!data || data.length === 0) {
    ctx.fillStyle = '#8fa3ae';
    ctx.font = '14px Cairo';
    ctx.textAlign = 'center';
    ctx.fillText('لا توجد بيانات بعد', W / 2, H / 2);
    return;
  }

  const pad = { top: 20, right: 20, bottom: 40, left: 50 };
  const cW = W - pad.left - pad.right;
  const cH = H - pad.top - pad.bottom;

  const min = Math.min(...data) - 10;
  const max = Math.max(...data) + 10;
  const range = max - min || 1;

  // Grid
  ctx.strokeStyle = '#e8f0f4';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = pad.top + (cH / 4) * i;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(W - pad.right, y);
    ctx.stroke();
    ctx.fillStyle = '#8fa3ae';
    ctx.font = '11px Cairo';
    ctx.textAlign = 'right';
    ctx.fillText(Math.round(max - (range / 4) * i), pad.left - 6, y + 4);
  }

  // Gradient fill
  const grad = ctx.createLinearGradient(0, pad.top, 0, H - pad.bottom);
  grad.addColorStop(0, color + '40');
  grad.addColorStop(1, color + '00');

  const pts = data.map((v, i) => ({
    x: pad.left + (i / (data.length - 1 || 1)) * cW,
    y: pad.top + ((max - v) / range) * cH
  }));

  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  if (pts.length > 1) {
    for (let i = 1; i < pts.length; i++) {
      const cp1x = (pts[i - 1].x + pts[i].x) / 2;
      ctx.bezierCurveTo(cp1x, pts[i - 1].y, cp1x, pts[i].y, pts[i].x, pts[i].y);
    }
  }
  ctx.lineTo(pts[pts.length - 1].x, H - pad.bottom);
  ctx.lineTo(pts[0].x, H - pad.bottom);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Line
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  if (pts.length > 1) {
    for (let i = 1; i < pts.length; i++) {
      const cp1x = (pts[i - 1].x + pts[i].x) / 2;
      ctx.bezierCurveTo(cp1x, pts[i - 1].y, cp1x, pts[i].y, pts[i].x, pts[i].y);
    }
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Dots & Labels
  pts.forEach((p, i) => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = 'white';
    ctx.lineWidth = 2;
    ctx.stroke();

    if (labels[i]) {
      ctx.fillStyle = '#8fa3ae';
      ctx.font = '10px Cairo';
      ctx.textAlign = 'center';
      ctx.fillText(labels[i], p.x, H - pad.bottom + 14);
    }
  });
}

/* ── Date Formatting ── */
function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('ar-OM', { day: 'numeric', month: 'short' });
}

function formatTime(iso) {
  const d = new Date(iso);
  return d.toLocaleTimeString('ar-OM', { hour: '2-digit', minute: '2-digit' });
}

/* ── Water Reminder ── */
function initWaterReminder() {
  let count = parseInt(localStorage.getItem('water_today') || '0');
  const goal = 8;

  function update() {
    const el = document.getElementById('waterCount');
    const bar = document.getElementById('waterBar');
    if (el) el.textContent = count;
    if (bar) bar.style.width = `${Math.min((count / goal) * 100, 100)}%`;
  }

  const addBtn = document.getElementById('addWater');
  if (addBtn) {
    addBtn.addEventListener('click', () => {
      if (count < 12) {
        count++;
        localStorage.setItem('water_today', count);
        update();
        if (count === goal) showToast('🎉 أحسنت! وصلت لهدف الماء اليوم!', 'success');
      }
    });
  }

  // Reset at midnight
  const today = new Date().toDateString();
  if (localStorage.getItem('water_date') !== today) {
    localStorage.setItem('water_date', today);
    localStorage.setItem('water_today', '0');
    count = 0;
  }

  update();
}

/* ── Init ── */
document.addEventListener('DOMContentLoaded', () => {
  setActiveNav();
  initHamburger();
  initScrollAnimations();
  initTabs();
  initChatbot();
  initWaterReminder();
});

/* ════════════════════════════════════
   RESPONSIVE UPGRADES v2.0
════════════════════════════════════ */

// Mobile nav drawer (replaces old hamburger logic)
function initMobileNav() {
  const hamburger = document.querySelector('.hamburger');
  const drawer    = document.querySelector('.mobile-nav-drawer');
  if (!hamburger) return;

  // Build drawer from existing nav-links if not present in HTML
  if (!drawer) {
    const d = document.createElement('div');
    d.className = 'mobile-nav-drawer';
    const links = document.querySelector('.nav-links');
    const actions = document.querySelector('.nav-actions');
    if (links) {
      links.querySelectorAll('a').forEach(a => {
        const clone = a.cloneNode(true);
        d.appendChild(clone);
      });
    }
    if (actions) {
      const actDiv = document.createElement('div');
      actDiv.className = 'mobile-nav-actions';
      actions.querySelectorAll('button').forEach(b => {
        const clone = b.cloneNode(true);
        // re-attach onclick
        const oc = b.getAttribute('onclick');
        if (oc) clone.setAttribute('onclick', oc);
        actDiv.appendChild(clone);
      });
      d.appendChild(actDiv);
    }
    document.querySelector('.navbar').after(d);
  }

  const finalDrawer = document.querySelector('.mobile-nav-drawer');

  hamburger.addEventListener('click', () => {
    const open = finalDrawer.classList.toggle('open');
    hamburger.classList.toggle('open', open);
    document.body.style.overflow = open ? 'hidden' : '';
  });

  // Close on link click
  finalDrawer?.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      finalDrawer.classList.remove('open');
      hamburger.classList.remove('open');
      document.body.style.overflow = '';
    });
  });

  // Close on outside click
  document.addEventListener('click', e => {
    if (finalDrawer?.classList.contains('open') &&
        !finalDrawer.contains(e.target) &&
        !hamburger.contains(e.target)) {
      finalDrawer.classList.remove('open');
      hamburger.classList.remove('open');
      document.body.style.overflow = '';
    }
  });
}

// Dashboard sidebar toggle for mobile/tablet
function initSidebarToggle() {
  const toggle  = document.querySelector('.sidebar-toggle');
  const sidebar = document.querySelector('.sidebar');
  if (!toggle || !sidebar) return;

  // Create overlay if needed
  let overlay = document.querySelector('.sidebar-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.className = 'sidebar-overlay';
    document.body.appendChild(overlay);
  }

  toggle.addEventListener('click', () => {
    sidebar.classList.toggle('open');
    overlay.classList.toggle('open');
    document.body.style.overflow = sidebar.classList.contains('open') ? 'hidden' : '';
  });

  overlay.addEventListener('click', () => {
    sidebar.classList.remove('open');
    overlay.classList.remove('open');
    document.body.style.overflow = '';
  });

  // Close sidebar on nav link click (mobile)
  sidebar.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      if (window.innerWidth <= 1024) {
        sidebar.classList.remove('open');
        overlay.classList.remove('open');
        document.body.style.overflow = '';
      }
    });
  });
}

// Viewport height fix for mobile browsers (address bar)
function fixMobileVh() {
  const setVh = () => {
    document.documentElement.style.setProperty('--real-vh', window.innerHeight * 0.01 + 'px');
  };
  setVh();
  window.addEventListener('resize', setVh);
  window.addEventListener('orientationchange', () => setTimeout(setVh, 200));
}

// Re-init on DOM ready (overrides old initHamburger)
document.addEventListener('DOMContentLoaded', () => {
  fixMobileVh();
  initMobileNav();
  initSidebarToggle();
});
