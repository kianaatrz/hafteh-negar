const STORAGE_KEY = 'hafteh-negar-habits';
const DAY_LABELS = ['ش','ی','د','س','چ','پ','ج'];
const DAY_NAMES  = ['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه'];

let habits = loadHabits();

function doneCount(checks) { return checks.filter(Boolean).length; }
function completion(checks) { return Math.round((doneCount(checks) / 7) * 100); }
function todayIndex() { const d = new Date().getDay(); return (d + 1) % 7; }
function bestStreak(list) {
  let best = 0;
  for (const h of list) {
    let cur = 0;
    for (const c of h.checks) { if (c) { cur++; best = Math.max(best, cur); } else cur = 0; }
  }
  return best;
}
function weekStats() {
  const totalPossible = habits.length * 7;
  const totalDone = habits.reduce((s, h) => s + doneCount(h.checks), 0);
  const percent = totalPossible === 0 ? 0 : Math.round((totalDone / totalPossible) * 100);
  const tIdx = todayIndex();
  const todayDone = habits.filter(h => h.checks[tIdx]).length;
  return { percent, totalDone, totalPossible, todayDone, todayTotal: habits.length, streak: bestStreak(habits) };
}

function loadHabits() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(h => h && typeof h.id === 'string' && typeof h.title === 'string' && Array.isArray(h.checks) && h.checks.length === 7);
  } catch { return []; }
}
function saveHabits() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(habits)); } catch {} }

function addHabit(title) {
  const clean = title.trim();
  if (!clean) return false;
  habits.push({
    id: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random()),
    title: clean,
    checks: [false,false,false,false,false,false,false]
  });
  saveHabits();
  return true;
}
function toggleDay(id, idx) {
  const h = habits.find(x => x.id === id);
  if (!h) return;
  h.checks[idx] = !h.checks[idx];
  saveHabits();
}
function deleteHabit(id) { habits = habits.filter(h => h.id !== id); saveHabits(); }
function resetWeek() { for (const h of habits) h.checks = [false,false,false,false,false,false,false]; saveHabits(); }

function render() {
  const s = weekStats();
  document.getElementById('weekPercent').textContent = s.percent + '٪';
  document.getElementById('weekBreakdown').textContent = s.totalDone + ' از ' + s.totalPossible + ' تیک';
  document.getElementById('weekBar').style.width = s.percent + '%';
  document.getElementById('bestStreak').textContent = String(s.streak);
  document.getElementById('todayCount').textContent = s.todayDone + ' / ' + s.todayTotal;

  const list = document.getElementById('habitList');
  const tIdx = todayIndex();
  list.innerHTML = '';
  habits.forEach(habit => {
    const li = document.createElement('li');
    li.className = 'habit-row';

    const head = document.createElement('div');
    head.className = 'habit-head';
    const info = document.createElement('div');
    const title = document.createElement('h3');
    title.className = 'habit-title';
    title.textContent = habit.title;
    const meta = document.createElement('p');
    meta.className = 'habit-meta';
    meta.textContent = doneCount(habit.checks) + ' از ۷ روز این هفته';
    info.append(title, meta);

    const right = document.createElement('div');
    right.style.cssText = 'display:flex;align-items:center;gap:8px';
    const percent = document.createElement('span');
    percent.className = 'habit-percent';
    percent.textContent = completion(habit.checks) + '٪';
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'delete-btn';
    del.textContent = '✕';
    del.setAttribute('aria-label', 'حذف ' + habit.title);
    del.addEventListener('click', () => { deleteHabit(habit.id); render(); });
    right.append(percent, del);
    head.append(info, right);

    const days = document.createElement('div');
    days.className = 'days';
    for (let i = 0; i < 7; i++) {
      const col = document.createElement('div');
      col.className = 'day-col';
      const label = document.createElement('span');
      label.className = 'day-label' + (i === tIdx ? ' today' : '');
      label.textContent = DAY_LABELS[i];
      const stamp = document.createElement('button');
      stamp.type = 'button';
      stamp.className = 'stamp';
      if (habit.checks[i]) stamp.classList.add('done');
      if (i === tIdx) stamp.classList.add('today');
      stamp.setAttribute('aria-pressed', habit.checks[i] ? 'true' : 'false');
      stamp.setAttribute('aria-label', DAY_NAMES[i] + ' — ' + habit.title);
      stamp.addEventListener('click', () => { toggleDay(habit.id, i); render(); });
      col.append(label, stamp);
      days.append(col);
    }
    li.append(head, days);
    list.append(li);
  });

  const empty = document.getElementById('emptyState');
  empty.classList.toggle('visible', habits.length === 0);
  list.style.display = habits.length === 0 ? 'none' : 'flex';

  const now = new Date();
  const tIdx2 = todayIndex();
  const sat = new Date(now); sat.setDate(now.getDate() - tIdx2);
  const fri = new Date(sat); fri.setDate(sat.getDate() + 6);
  const fmt = d => d.toLocaleDateString('fa-IR', { day: 'numeric', month: 'long' });
  document.getElementById('weekChip').textContent = fmt(sat) + ' – ' + fmt(fri);
}

document.getElementById('addForm').addEventListener('submit', e => {
  e.preventDefault();
  const input = document.getElementById('habitInput');
  const err = document.getElementById('formError');
  if (!addHabit(input.value)) {
    err.textContent = 'لطفاً نام عادت را وارد کن.';
    input.focus();
    return;
  }
  err.textContent = '';
  input.value = '';
  input.focus();
  render();
});

document.getElementById('resetBtn').addEventListener('click', () => {
  if (habits.length === 0) return;
  if (!confirm('همه تیک‌ها پاک شود؟ عنوان‌ها می‌مانند.')) return;
  resetWeek();
  render();
});

render();