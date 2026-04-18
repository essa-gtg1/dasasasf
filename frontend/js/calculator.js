// ══════════════════════════════════════════════
//  مدار الصحة — calculator.js
//  BMI, Calories, Diet, Workout, Risk Test
// ══════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', () => {
  initBMICalc();
  initCalorieCalc();
  initRiskTest();
  initWorkoutSelector();
});

/* ── BMI Calculator ── */
function initBMICalc() {
  const form = document.getElementById('bmiForm');
  if (!form) return;

  const weightInput = document.getElementById('bmiWeight');
  const heightInput = document.getElementById('bmiHeight');

  function updateBMI() {
    const w = parseFloat(weightInput?.value);
    const h = parseFloat(heightInput?.value);
    if (!w || !h || w < 20 || h < 50) return;

    const bmi = calcBMI(w, h);
    const cat = getBMICategory(parseFloat(bmi));

    const result = document.getElementById('bmiResult');
    if (!result) return;
    result.style.display = 'block';
    result.style.animation = 'fadeInUp 0.4s ease';

    const numEl = document.getElementById('bmiNum');
    if (numEl) { numEl.textContent = bmi; numEl.style.color = cat.color; }

    const catEl = document.getElementById('bmiCat');
    if (catEl) { catEl.textContent = cat.label; catEl.style.color = cat.color; }

    const pointer = document.getElementById('bmiPointer');
    if (pointer) { setTimeout(() => pointer.style.left = `${cat.pos}%`, 100); }

    // BMI advice
    const adviceEl = document.getElementById('bmiAdvice');
    if (adviceEl) {
      const advices = {
        'نقص الوزن': 'يُنصح بزيادة السعرات الحرارية وتناول وجبات غنية بالبروتين والدهون الصحية. استشر طبيبك.',
        'طبيعي': '🎉 وزنك في النطاق الصحي الطبيعي. حافظ على نمط حياتك الصحي!',
        'زيادة وزن': 'تحتاج إلى تقليل السعرات الحرارية بـ 300-500 يومياً وممارسة الرياضة منتظماً.',
        'سمنة': 'يُنصح بمراجعة طبيب أو أخصائي تغذية للحصول على خطة علاجية متكاملة.'
      };
      adviceEl.textContent = advices[cat.label] || '';
    }
  }

  form.addEventListener('input', updateBMI);
  form.addEventListener('submit', e => { e.preventDefault(); updateBMI(); });
}

/* ── Calorie Calculator ── */
function initCalorieCalc() {
  const form = document.getElementById('calorieForm');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const weight = parseFloat(document.getElementById('calWeight').value);
    const height = parseFloat(document.getElementById('calHeight').value);
    const age = parseInt(document.getElementById('calAge').value);
    const gender = document.getElementById('calGender').value;
    const activity = document.getElementById('calActivity').value;
    const goal = document.getElementById('calGoal')?.value || 'maintain';

    if (!weight || !height || !age) { showToast('يرجى ملء جميع الحقول', 'warning'); return; }

    let calories = calcCalories(weight, height, age, gender, activity);
    if (goal === 'lose') calories -= 500;
    else if (goal === 'gain') calories += 500;

    const result = document.getElementById('calorieResult');
    if (!result) return;
    result.style.display = 'block';
    result.style.animation = 'fadeInUp 0.4s ease';

    const calNum = document.getElementById('calNum');
    if (calNum) calNum.textContent = calories.toLocaleString('ar');

    // Macro split
    const protein = Math.round((calories * 0.3) / 4);
    const carbs = Math.round((calories * 0.45) / 4);
    const fat = Math.round((calories * 0.25) / 9);

    const macroEls = {
      'macroProtein': protein + ' غ',
      'macroCarbs': carbs + ' غ',
      'macroFat': fat + ' غ'
    };

    Object.entries(macroEls).forEach(([id, val]) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    });

    // Generate diet plan
    generateAndShowDietPlan(calories, weight, goal);
  });
}

/* ── Diet Plan Display ── */
function generateAndShowDietPlan(targetCal, weight, goal) {
  const container = document.getElementById('dietPlanContainer');
  if (!container) return;

  const plan = generateDietPlan(targetCal);
  const meals = [
    { time: 'الإفطار ☀️', data: plan.breakfast, emoji: '🥣' },
    { time: 'الغداء 🌤️', data: plan.lunch, emoji: '🍽️' },
    { time: 'العشاء 🌙', data: plan.dinner, emoji: '🥗' }
  ];

  // Snacks
  const snacks = [
    { name: 'تفاحة + ملعقة زبدة الفول', cal: 160 },
    { name: 'زبادي يوناني قليل الدسم', cal: 120 },
    { name: 'حفنة مكسرات غير مملحة', cal: 180 }
  ];

  container.style.display = 'block';
  container.innerHTML = `
    <h3 style="font-size:1.2rem;font-weight:800;margin-bottom:20px;color:var(--primary)">
      🍽️ خطتك الغذائية اليومية (${targetCal.toLocaleString('ar')} سعرة)
    </h3>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px">
      ${meals.map(m => `
        <div class="meal-card">
          <div class="meal-time">${m.emoji} ${m.time}</div>
          <div class="meal-item">📌 ${m.data.name}</div>
          <div class="meal-item">🔥 ${m.data.cal} سعرة حرارية</div>
          <div class="macros">
            <div class="macro-pill macro-p">بروتين<br>${m.data.protein}غ</div>
            <div class="macro-pill macro-c">كربوهيد<br>${m.data.carbs}غ</div>
            <div class="macro-pill macro-f">دهون<br>${m.data.fat}غ</div>
          </div>
        </div>
      `).join('')}
    </div>
    <div style="margin-top:16px;background:rgba(46,196,182,0.06);border-radius:var(--radius);padding:16px;border:1px solid rgba(46,196,182,0.15)">
      <div style="font-weight:700;margin-bottom:10px;color:var(--primary)">🥜 وجبات خفيفة بين الوجبات</div>
      ${snacks.map(s => `<div class="meal-item">• ${s.name} <span style="color:var(--text-muted);font-size:12px">(${s.cal} سعرة)</span></div>`).join('')}
    </div>
    <div style="margin-top:16px" class="alert alert-info">
      💡 تذكر: تناول 8 أكواب ماء يومياً وتجنب السكريات المضافة والمشروبات الغازية.
    </div>
  `;
}

/* ── Workout Selector ── */
function initWorkoutSelector() {
  const container = document.getElementById('workoutContainer');
  if (!container) return;

  document.querySelectorAll('.level-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.level-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const level = btn.dataset.level;
      showWorkoutPlan(level);
    });
  });

  // Default: beginner
  showWorkoutPlan('مبتدئ');
  const defaultBtn = document.querySelector('.level-btn[data-level="مبتدئ"]');
  if (defaultBtn) defaultBtn.classList.add('active');
}

function showWorkoutPlan(level) {
  const container = document.getElementById('workoutContainer');
  if (!container) return;

  const exercises = workoutPlans[level] || workoutPlans['مبتدئ'];
  container.innerHTML = `
    <div style="margin-bottom:16px;font-size:14px;color:var(--text-secondary)">
      خطة تدريب <strong style="color:var(--primary)">${level}</strong> — 4 تمارين
    </div>
    <div style="display:flex;flex-direction:column;gap:12px">
      ${exercises.map(ex => `
        <div class="exercise-card">
          <div class="ex-icon">${ex.icon}</div>
          <div class="ex-info">
            <div class="ex-name">${ex.name}</div>
            <div class="ex-details">${ex.details}</div>
          </div>
          <div class="ex-duration">${ex.duration}</div>
        </div>
      `).join('')}
    </div>
    <div style="margin-top:16px;padding:14px;background:rgba(60,186,138,0.06);border-radius:var(--radius);border:1px solid rgba(60,186,138,0.15);font-size:14px;color:var(--text-secondary)">
      🔥 احرص على الإحماء 5 دقائق قبل التمرين والتبريد 5 دقائق بعده.
      اشرب الماء خلال التمرين وأوقف مباشرةً عند الشعور بألم غير طبيعي.
    </div>
  `;
}

/* ── Risk Test ── */
function initRiskTest() {
  const container = document.getElementById('riskContainer');
  if (!container) return;

  let scores = {};

  // Render questions
  container.innerHTML = riskQuestions.map((q, qi) => `
    <div class="risk-question" id="rq_${qi}">
      <div class="risk-q-text">${qi + 1}. ${q.q}</div>
      <div class="risk-options">
        ${q.opts.map((o, oi) => `
          <button class="risk-opt" data-q="${qi}" data-score="${o.s}" data-oi="${oi}">${o.t}</button>
        `).join('')}
      </div>
    </div>
  `).join('') + `
    <button id="calcRisk" class="btn btn-solid" style="display:none">احسب درجة الخطر</button>
    <div class="risk-result" id="riskResult"></div>
  `;

  container.querySelectorAll('.risk-opt').forEach(btn => {
    btn.addEventListener('click', () => {
      const qi = btn.dataset.q;
      // Deselect others in same question
      container.querySelectorAll(`.risk-opt[data-q="${qi}"]`).forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      scores[qi] = parseInt(btn.dataset.score);
      document.getElementById(`rq_${qi}`)?.classList.add('answered');

      // Show submit if all answered
      if (Object.keys(scores).length === riskQuestions.length) {
        const calcBtn = document.getElementById('calcRisk');
        if (calcBtn) { calcBtn.style.display = 'block'; calcBtn.style.animation = 'fadeInUp 0.3s ease'; }
      }
    });
  });

  document.getElementById('calcRisk')?.addEventListener('click', () => {
    const total = Object.values(scores).reduce((a, b) => a + b, 0);
    const result = getRiskLevel(total);
    const resultEl = document.getElementById('riskResult');
    if (!resultEl) return;

    resultEl.innerHTML = `
      <div class="risk-score" style="color:${result.color}">${total}</div>
      <div style="font-size:14px;opacity:0.8;margin-top:4px">من ${riskQuestions.length * 3} نقطة</div>
      <div class="risk-level" style="color:${result.color}">مستوى الخطر: ${result.level}</div>
      <div style="margin-top:12px;font-size:14px;opacity:0.9;max-width:400px;margin-right:auto;margin-left:auto">${result.desc}</div>
      ${total > 7 ? '<div style="margin-top:16px"><a href="diabetes.html" class="btn btn-primary">اعرف المزيد عن السكري</a></div>' : ''}
    `;

    resultEl.style.background = `linear-gradient(135deg, var(--primary-dark), var(--primary))`;
    resultEl.classList.add('show');
    resultEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
}
