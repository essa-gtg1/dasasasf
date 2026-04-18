// ══════════════════════════════════════════════
//  مدار الصحة — auth.js
// ══════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', async () => {

  /* ── Register Form ── */
  const registerForm = document.getElementById('registerForm');
  if (registerForm) {
    await redirectIfLoggedIn('dashboard.html');

    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = registerForm.querySelector('button[type=submit]');
      const name = document.getElementById('name').value.trim();
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;
      const confirmPassword = document.getElementById('confirmPassword').value;
      const age = document.getElementById('age').value;
      const weight = document.getElementById('weight').value;
      const height = document.getElementById('height').value;

      if (!name || !email || !password) { showToast('يرجى ملء جميع الحقول المطلوبة', 'danger'); return; }
      if (password !== confirmPassword) { showToast('كلمتا المرور غير متطابقتان', 'danger'); return; }
      if (password.length < 6) { showToast('كلمة المرور يجب أن تكون 6 أحرف على الأقل', 'warning'); return; }

      btn.innerHTML = '<span class="spinner"></span> جاري التسجيل...';
      btn.disabled = true;

      try {
        const data = await apiCall('/register', 'POST', { name, email, password, age, weight, height });
        if (data.error) { showToast(data.error, 'danger'); btn.innerHTML = 'إنشاء الحساب'; btn.disabled = false; return; }
        showToast('تم التسجيل بنجاح! جارٍ التحويل...', 'success');
        setTimeout(() => window.location.href = 'dashboard.html', 1200);
      } catch {
        showToast('تعذر الاتصال بالخادم', 'danger');
        btn.innerHTML = 'إنشاء الحساب'; btn.disabled = false;
      }
    });
  }

  /* ── Login Form ── */
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    await redirectIfLoggedIn('dashboard.html');

    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = loginForm.querySelector('button[type=submit]');
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;

      if (!email || !password) { showToast('يرجى إدخال البريد وكلمة المرور', 'danger'); return; }

      btn.innerHTML = '<span class="spinner"></span> جاري الدخول...';
      btn.disabled = true;

      try {
        const data = await apiCall('/login', 'POST', { email, password });
        if (data.error) { showToast(data.error, 'danger'); btn.innerHTML = 'تسجيل الدخول'; btn.disabled = false; return; }
        showToast('مرحباً ' + data.user.name + '!', 'success');
        setTimeout(() => window.location.href = 'dashboard.html', 900);
      } catch {
        showToast('تعذر الاتصال بالخادم', 'danger');
        btn.innerHTML = 'تسجيل الدخول'; btn.disabled = false;
      }
    });
  }

  /* ── Logout ── */
  document.querySelectorAll('.logout-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      await apiCall('/logout', 'POST');
      window.location.href = 'index.html';
    });
  });

  /* ── Password Toggle ── */
  document.querySelectorAll('.toggle-password').forEach(btn => {
    btn.addEventListener('click', () => {
      const input = btn.previousElementSibling;
      const isPass = input.type === 'password';
      input.type = isPass ? 'text' : 'password';
      btn.textContent = isPass ? '🙈' : '👁️';
    });
  });
});
