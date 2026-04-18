// ══════════════════════════════════════════════
//  مدار الصحة — dashboard.js
// ══════════════════════════════════════════════

let currentUser = null;

document.addEventListener('DOMContentLoaded', async () => {
  currentUser = await requireLogin('login.html');
  if (!currentUser) return;

  renderUser();
  loadStats();
  loadLogs();
  loadReminders();
  loadWeightHistory();
  setupForms();
  checkMedicineAlerts();
});

/* ── Render User Info ── */
function renderUser() {
  document.querySelectorAll('.user-name').forEach(el => el.textContent = currentUser.name);
  document.querySelectorAll('.user-level').forEach(el => el.textContent = currentUser.level || 'مبتدئ');
  document.querySelectorAll('.user-points').forEach(el => el.textContent = (currentUser.points || 0) + ' نقطة');

  const bmi = calcBMI(currentUser.weight, currentUser.height);
  const cat = getBMICategory(parseFloat(bmi));
  const el = document.getElementById('bmiValue');
  if (el) { el.textContent = bmi; el.style.color = cat.color; }
  const bmiCat = document.getElementById('bmiCategory');
  if (bmiCat) bmiCat.textContent = cat.label;

  const pointer = document.getElementById('bmiPointer');
  if (pointer) pointer.style.left = `${cat.pos}%`;

  // Progress bar for level
  const levelBar = document.getElementById('levelBar');
  if (levelBar) {
    const pts = currentUser.points || 0;
    const nextLevel = pts < 50 ? 50 : pts < 150 ? 150 : pts < 300 ? 300 : 500;
    const pct = Math.min((pts / nextLevel) * 100, 100);
    levelBar.style.width = pct + '%';
  }
}

/* ── Load Stats ── */
async function loadStats() {
  try {
    const logs = await apiCall('/get-logs');
    const glucoseLogs = logs.filter(l => l.glucose && !l.type === 'weight');
    const latestGlucose = logs.filter(l => l.glucose).sort((a, b) => new Date(b.date) - new Date(a.date))[0];

    if (latestGlucose) {
      const status = getGlucoseStatus(latestGlucose.glucose);
      const el = document.getElementById('latestGlucose');
      if (el) el.textContent = latestGlucose.glucose + ' mg/dL';

      const badge = document.getElementById('glucoseBadge');
      if (badge) { badge.textContent = status.label; badge.className = 'badge ' + status.badge; }

      // Show alert if needed
      if (status.alert) {
        const alertArea = document.getElementById('glucoseAlert');
        if (alertArea) {
          alertArea.innerHTML = `<div class="alert alert-${status.alert}">${status.msg}</div>`;
        }
      }
    }

    // Count today's logs
    const today = new Date().toDateString();
    const todayLogs = logs.filter(l => new Date(l.date).toDateString() === today);
    const el2 = document.getElementById('todayLogs');
    if (el2) el2.textContent = todayLogs.length;

    // Draw glucose chart
    const recent = logs.filter(l => l.glucose)
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .slice(-10);

    if (recent.length > 0) {
      setTimeout(() => {
        drawLineChart(
          'glucoseChart',
          recent.map(l => formatDate(l.date)),
          recent.map(l => l.glucose),
          'السكر',
          '#2ec4b6'
        );
      }, 100);
    }

  } catch (err) { console.warn('Stats load error:', err); }
}

/* ── Load Glucose Logs Table ── */
async function loadLogs() {
  const tbody = document.getElementById('logsTableBody');
  if (!tbody) return;

  try {
    const logs = await apiCall('/get-logs');
    const glucoseLogs = logs.filter(l => l.glucose).slice(0, 20);

    if (glucoseLogs.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:30px">لا توجد سجلات بعد</td></tr>';
      return;
    }

    tbody.innerHTML = glucoseLogs.map(log => {
      const status = getGlucoseStatus(log.glucose);
      return `<tr>
        <td>${formatDate(log.date)}</td>
        <td>${formatTime(log.date)}</td>
        <td><strong>${log.glucose}</strong> mg/dL</td>
        <td>${log.type || 'عشوائي'}</td>
        <td><span class="badge ${status.badge}">${status.label}</span></td>
      </tr>`;
    }).join('');
  } catch (err) { console.warn(err); }
}

/* ── Load Reminders ── */
async function loadReminders() {
  const container = document.getElementById('remindersContainer');
  if (!container) return;

  try {
    const reminders = await apiCall('/get-reminders');
    if (reminders.length === 0) {
      container.innerHTML = '<p style="text-align:center;color:var(--text-muted);padding:20px">لا توجد تذكيرات بعد</p>';
      return;
    }

    container.innerHTML = reminders.map(r => `
      <div class="reminder-item" style="display:flex;align-items:center;gap:14px;padding:14px;border:1px solid var(--border);border-radius:var(--radius);margin-bottom:10px;background:white">
        <div style="width:42px;height:42px;background:rgba(13,92,115,0.08);border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:20px">💊</div>
        <div style="flex:1">
          <div style="font-weight:700;font-size:15px">${r.medicine}</div>
          <div style="font-size:13px;color:var(--text-muted);margin-top:2px">🕐 ${r.time} ${r.notes ? '· ' + r.notes : ''}</div>
        </div>
        <button onclick="deleteReminder('${r.id}')" style="background:rgba(224,92,92,0.1);color:var(--danger);border:none;border-radius:8px;padding:6px 12px;font-size:13px;cursor:pointer">حذف</button>
      </div>
    `).join('');
  } catch (err) { console.warn(err); }
}

/* ── Load Weight History ── */
async function loadWeightHistory() {
  try {
    const history = await apiCall('/weight-history');
    if (history.length > 0) {
      setTimeout(() => {
        drawLineChart(
          'weightChart',
          history.map(l => formatDate(l.date)),
          history.map(l => l.weight),
          'الوزن',
          '#1a8fa8'
        );
      }, 200);
    }

    const el = document.getElementById('currentWeight');
    if (el && currentUser.weight) el.textContent = currentUser.weight + ' كغ';
  } catch {}
}

/* ── Setup Forms ── */
function setupForms() {
  // Glucose Form
  const glucoseForm = document.getElementById('glucoseForm');
  if (glucoseForm) {
    glucoseForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const glucose = document.getElementById('glucoseInput').value;
      const type = document.getElementById('glucoseType')?.value || 'عشوائي';
      const note = document.getElementById('glucoseNote')?.value || '';

      if (!glucose || glucose < 20 || glucose > 600) {
        showToast('يرجى إدخال قيمة صحيحة للسكر (20-600)', 'warning');
        return;
      }

      const btn = glucoseForm.querySelector('button[type=submit]');
      btn.innerHTML = '<span class="spinner"></span>';
      btn.disabled = true;

      const data = await apiCall('/add-log', 'POST', { glucose: parseFloat(glucose), type, note });
      if (data.error) { showToast(data.error, 'danger'); }
      else {
        showToast('✅ تم حفظ قراءة السكر! +5 نقاط', 'success');
        glucoseForm.reset();
        currentUser.points = (currentUser.points || 0) + 5;
        renderUser();
        loadStats();
        loadLogs();

        const status = getGlucoseStatus(parseFloat(glucose));
        if (status.alert) {
          setTimeout(() => showToast(status.msg, status.alert, 6000), 1500);
        }
      }
      btn.innerHTML = 'حفظ القراءة'; btn.disabled = false;
    });
  }

  // Reminder Form
  const reminderForm = document.getElementById('reminderForm');
  if (reminderForm) {
    reminderForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const medicine = document.getElementById('medicineInput').value.trim();
      const time = document.getElementById('timeInput').value;
      const notes = document.getElementById('reminderNotes')?.value || '';

      if (!medicine || !time) { showToast('يرجى إدخال اسم الدواء والوقت', 'warning'); return; }

      const data = await apiCall('/add-reminder', 'POST', { medicine, time, notes });
      if (data.error) { showToast(data.error, 'danger'); }
      else {
        showToast('✅ تم إضافة التذكير! +10 نقاط', 'success');
        reminderForm.reset();
        currentUser.points = (currentUser.points || 0) + 10;
        renderUser();
        loadReminders();
      }
    });
  }

  // Weight Form
  const weightForm = document.getElementById('weightForm');
  if (weightForm) {
    weightForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const weight = document.getElementById('weightInput').value;
      if (!weight || weight < 20 || weight > 300) { showToast('يرجى إدخال وزن صحيح', 'warning'); return; }

      const data = await apiCall('/add-weight', 'POST', { weight: parseFloat(weight) });
      if (data.error) { showToast(data.error, 'danger'); }
      else {
        showToast('✅ تم تحديث وزنك', 'success');
        currentUser = data.user;
        renderUser();
        loadWeightHistory();
        weightForm.reset();
      }
    });
  }
}

/* ── Delete Reminder ── */
async function deleteReminder(id) {
  if (!confirm('هل أنت متأكد من حذف هذا التذكير؟')) return;
  const data = await apiCall('/delete-reminder/' + id, 'DELETE');
  if (data.success) {
    showToast('تم حذف التذكير', 'info');
    loadReminders();
  }
}

/* ── Medicine Alerts ── */
function checkMedicineAlerts() {
  const now = new Date();
  const currentTime = now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0');

  setInterval(async () => {
    try {
      const reminders = await apiCall('/get-reminders');
      const nowTime = new Date();
      const cTime = nowTime.getHours().toString().padStart(2, '0') + ':' + nowTime.getMinutes().toString().padStart(2, '0');

      reminders.forEach(r => {
        if (r.time === cTime) {
          showToast(`💊 وقت دواءك: ${r.medicine}`, 'warning', 8000);
          // Browser notification
          if (Notification.permission === 'granted') {
            new Notification('مدار الصحة - تذكير دواء', {
              body: `حان وقت تناول: ${r.medicine}`,
              icon: '/favicon.ico'
            });
          }
        }
      });
    } catch {}
  }, 60000); // check every minute

  // Request notification permission
  if (Notification && Notification.permission === 'default') {
    Notification.requestPermission();
  }
}

/* ── Sidebar Navigation ── */
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.sidebar-nav a[data-section]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const section = link.dataset.section;
      document.querySelectorAll('.dashboard-section').forEach(s => s.style.display = 'none');
      const target = document.getElementById(section);
      if (target) { target.style.display = 'block'; target.scrollIntoView({ behavior: 'smooth' }); }
      document.querySelectorAll('.sidebar-nav a').forEach(a => a.classList.remove('active'));
      link.classList.add('active');
    });
  });
});
